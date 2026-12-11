import assert from 'node:assert'
import { after, before, describe, it, mock } from 'node:test'
import type { TestContext } from 'node:test'
import type { AppStore } from '../../../src/lib/stores/app-store'
import type { TestStatsDatabase } from '../../helpers/databases/test-stats-database'
import { CloningRepository } from '../../../src/models/cloning-repository'
import { Repository } from '../../../src/models/repository'
import {
  AppFileStatusKind,
  WorkingDirectoryFileChange,
  WorkingDirectoryStatus,
} from '../../../src/models/status'
import { DiffSelection, DiffSelectionType } from '../../../src/models/diff'
import { createStatus } from '../../helpers/changes-state-helper'
import { RepositorySectionTab } from '../../../src/lib/app-state'
import { writeFile, rm } from 'fs/promises'
import { join } from 'path'
import { setupEmptyRepository } from '../../helpers/repositories'

describe('AppStore repository indicators', () => {
  let appStore: AppStore
  let statsDb: TestStatsDatabase | undefined

  after(() => {
    statsDb?.close()
    mock.restoreAll()
  })

  before(async () => {
    mock.module('../../../src/ui/main-process-proxy', {
      namedExports: {
        ...(await import('../../../src/ui/main-process-proxy')),
        getAppMenu: () => {},
        updateMenuState: () => {},
        updatePreferredAppMenuItemLabels: () => {},
      },
    })
    const { AppStore } = await import('../../../src/lib/stores/app-store')
    const { AliveStore } = await import('../../../src/lib/stores/alive-store')
    const { CopilotStore } = await import(
      '../../../src/lib/stores/copilot-store'
    )
    const { NotificationsStore } = await import(
      '../../../src/lib/stores/notifications-store'
    )
    const { PullRequestCoordinator } = await import(
      '../../../src/lib/stores/pull-request-coordinator'
    )
    const { createTestStores } = await import(
      '../../helpers/app-store-test-harness'
    )
    const { StatsStore } = await import('../../../src/lib/stats')
    const { TestStatsDatabase } = await import(
      '../../helpers/databases/test-stats-database'
    )
    const { TestActivityMonitor } = await import(
      '../../helpers/test-activity-monitor'
    )
    const { fakePost } = await import('../../fake-stats-post')
    mock.method(window, 'setTimeout', () => 0)
    mock.method(window, 'addEventListener', () => {})

    const stores = createTestStores()
    statsDb = new TestStatsDatabase()
    await statsDb.reset()
    const statsStore = new StatsStore(
      statsDb,
      new TestActivityMonitor(),
      fakePost
    )
    const pullRequestCoordinator = new PullRequestCoordinator(
      stores.pullRequestStore,
      stores.repositoriesStore
    )
    const notificationsStore = new NotificationsStore(
      stores.accountsStore,
      new AliveStore(stores.accountsStore),
      pullRequestCoordinator,
      statsStore,
      stores.repositoriesStore
    )
    appStore = new AppStore(
      stores.gitHubUserStore,
      stores.cloningRepositoriesStore,
      stores.issuesStore,
      statsStore,
      stores.signInStore,
      stores.accountsStore,
      stores.repositoriesStore,
      pullRequestCoordinator,
      stores.repositoryStateCache,
      stores.apiRepositoriesStore,
      notificationsStore,
      new CopilotStore(stores.accountsStore)
    )
  })

  it('excludes the selected repository when its instance has changed', () => {
    const repository = new Repository('/repositories/selected', 1, null, false)
    const updatedRepository = new Repository(
      repository.path,
      repository.id,
      null,
      false,
      'Updated alias'
    )
    const otherRepository = new Repository(
      '/repositories/other',
      2,
      null,
      false
    )
    appStore['repositories'] = [updatedRepository, otherRepository]
    appStore['selectedRepository'] = repository

    assert.notStrictEqual(repository, updatedRepository)
    assert.notStrictEqual(repository.hash, updatedRepository.hash)
    assert.deepStrictEqual(
      appStore['repositoryIndicatorUpdater']['getRepositories'](),
      [otherRepository]
    )
  })

  it('excludes the selected repository when its instance is unchanged', () => {
    const repository = new Repository('/repositories/selected', 1, null, false)
    appStore['repositories'] = [repository]
    appStore['selectedRepository'] = repository

    assert.deepStrictEqual(
      appStore['repositoryIndicatorUpdater']['getRepositories'](),
      []
    )
  })

  it('returns a copy of all repositories when none is selected', () => {
    const repositories = [
      new Repository('/repositories/first', 1, null, false),
      new Repository('/repositories/second', 2, null, false),
    ]
    appStore['repositories'] = repositories
    appStore['selectedRepository'] = null

    const result = appStore['repositoryIndicatorUpdater']['getRepositories']()

    assert.deepStrictEqual(result, repositories)
    assert.notStrictEqual(result, repositories)
  })

  it('keeps the changes view and repository indicator in sync when switching to Changes', async t => {
    const { seed } = await import('../../helpers/assisted-commit')
    const repository = await seed(t, { 'changed.txt': 'before\n' })
    await writeFile(join(repository.path, 'changed.txt'), 'after\n')
    const gitStore = appStore['gitStoreCache'].get(repository)
    const cache = appStore['repositoryStateCache']
    appStore['selectedRepository'] = repository
    const file = new WorkingDirectoryFileChange(
      'changed.txt',
      { kind: AppFileStatusKind.Modified },
      DiffSelection.fromInitialSelection(DiffSelectionType.All)
    )
    const status = createStatus({
      branchAheadBehind: { ahead: 2, behind: 1 },
      workingDirectory: WorkingDirectoryStatus.fromFiles([file]),
    })
    const updateDiff = appStore['updateChangesWorkingDirectoryDiff']
    const emitUpdate = appStore['emitUpdate']
    appStore['updateChangesWorkingDirectoryDiff'] = async () => {}
    const emittedCounts: Array<number | undefined> = []
    appStore['emitUpdate'] = () => {
      emittedCounts.push(
        appStore['localRepositoryStateLookup'].get(repository.id)
          ?.changedFilesCount
      )
    }
    t.after(() => {
      appStore['updateChangesWorkingDirectoryDiff'] = updateDiff
      appStore['emitUpdate'] = emitUpdate
    })
    t.mock.method(gitStore, 'loadLocalCommits', async () => {})
    const loadStatus = t.mock.method(gitStore, 'loadStatus', async () => status)

    cache.update(repository, () => ({
      selectedSection: RepositorySectionTab.History,
    }))
    await appStore._changeRepositorySection(
      repository,
      RepositorySectionTab.Changes
    )

    assert.strictEqual(
      cache.get(repository).changesState.workingDirectory.files.length,
      1
    )
    assert.deepStrictEqual(
      appStore['localRepositoryStateLookup'].get(repository.id),
      { changedFilesCount: 1, aheadBehind: { ahead: 2, behind: 1 } }
    )
    assert.strictEqual(emittedCounts.at(-1), 1)

    loadStatus.mock.mockImplementation(async () => createStatus({}))
    await appStore._changeRepositorySection(
      repository,
      RepositorySectionTab.Changes
    )

    assert.strictEqual(
      cache.get(repository).changesState.workingDirectory.files.length,
      0
    )
    assert.deepStrictEqual(
      appStore['localRepositoryStateLookup'].get(repository.id),
      { changedFilesCount: 0, aheadBehind: null }
    )
    assert.strictEqual(emittedCounts.at(-1), 0)
  })

  it('clears and publishes the indicator when loading status fails', async t => {
    const repository = new Repository(
      '/repositories/unavailable',
      4,
      null,
      false
    )
    const gitStore = appStore['gitStoreCache'].get(repository)
    appStore['localRepositoryStateLookup'].set(repository.id, {
      changedFilesCount: 1,
      aheadBehind: { ahead: 1, behind: 0 },
    })
    t.mock.method(gitStore, 'loadStatus', async () => null)
    const emitUpdate = appStore['emitUpdate']
    const emittedPresence: boolean[] = []
    appStore['emitUpdate'] = () => {
      emittedPresence.push(
        appStore['localRepositoryStateLookup'].has(repository.id)
      )
    }
    t.after(() => {
      appStore['emitUpdate'] = emitUpdate
    })

    assert.strictEqual(await appStore._loadStatus(repository), null)
    assert.strictEqual(
      appStore['localRepositoryStateLookup'].has(repository.id),
      false
    )
    assert.deepStrictEqual(emittedPresence, [false])
  })

  it('keeps local repositories when a cloning repository is selected', () => {
    const selectedRepository = new CloningRepository(
      '/repositories/cloning',
      'https://github.com/desktop/cloning.git'
    )
    const repositories = [
      new Repository('/repositories/local', selectedRepository.id, null, false),
    ]
    appStore['repositories'] = repositories
    appStore['selectedRepository'] = selectedRepository

    assert.deepStrictEqual(
      appStore['repositoryIndicatorUpdater']['getRepositories'](),
      repositories
    )
  })

  describe('open repository tabs', () => {
    const first = new Repository('/repositories/first', 101, null, false)
    const second = new Repository('/repositories/second', 102, null, false)
    const third = new Repository('/repositories/third', 103, null, false)

    function setupTabs(t: TestContext, repositories = [first, second, third]) {
      const previous = {
        repositories: appStore['repositories'],
        selectedRepository: appStore['selectedRepository'],
        openRepositoryIDs: appStore['openRepositoryIDs'],
        hasInitializedRepositoryTabs: appStore['hasInitializedRepositoryTabs'],
        refresh: appStore['_selectRepositoryRefreshTasks'],
      }
      appStore['repositories'] = repositories
      appStore['selectedRepository'] = null
      appStore['openRepositoryIDs'] = []
      appStore['hasInitializedRepositoryTabs'] = false
      // Selection behavior is exercised without unrelated API/background tasks.
      appStore['_selectRepositoryRefreshTasks'] = async repository => repository
      t.after(() => {
        appStore['repositories'] = previous.repositories
        appStore['selectedRepository'] = previous.selectedRepository
        appStore['openRepositoryIDs'] = previous.openRepositoryIDs
        appStore['hasInitializedRepositoryTabs'] =
          previous.hasInitializedRepositoryTabs
        appStore['_selectRepositoryRefreshTasks'] = previous.refresh
      })
    }

    it('opens repositories in order and focuses existing tabs without duplication', async t => {
      setupTabs(t)
      await appStore._selectRepository(first)
      await appStore._selectRepository(second)
      await appStore._selectRepository(first)
      assert.deepStrictEqual(appStore.getState().openRepositories, [
        first,
        second,
      ])
      assert.strictEqual(appStore.getState().selectedState?.repository, first)
    })

    it('closes inactive tabs without changing the selection or repository library', async t => {
      setupTabs(t)
      await appStore._selectRepository(first)
      await appStore._selectRepository(second)
      await appStore._closeRepositoryTab(first.id)
      assert.deepStrictEqual(appStore.getState().openRepositories, [second])
      assert.strictEqual(appStore.getState().selectedState?.repository, second)
      assert.deepStrictEqual(appStore.getState().repositories, [
        first,
        second,
        third,
      ])
    })

    it('selects the next tab, then the previous tab, when closing the active tab', async t => {
      setupTabs(t)
      for (const repository of [first, second, third]) {
        await appStore._selectRepository(repository)
      }
      await appStore._selectRepository(second)
      await appStore._closeRepositoryTab(second.id)
      assert.strictEqual(appStore.getState().selectedState?.repository, third)
      await appStore._closeRepositoryTab(third.id)
      assert.strictEqual(appStore.getState().selectedState?.repository, first)
    })

    it('keeps all tabs closed when the repository library later updates', async t => {
      setupTabs(t)
      await appStore._selectRepository(first)
      await appStore._closeRepositoryTab(first.id)
      appStore['updateRepositorySelectionAfterRepositoriesChanged']()
      assert.deepStrictEqual(appStore.getState().openRepositories, [])
      assert.strictEqual(appStore.getState().selectedState, null)
      await appStore._selectRepository(first)
      assert.deepStrictEqual(appStore.getState().openRepositories, [first])
    })

    it('prunes removed repositories and shows current aliases for existing tabs', async t => {
      setupTabs(t)
      await appStore._selectRepository(first)
      await appStore._selectRepository(second)
      const renamed = new Repository(
        first.path,
        first.id,
        null,
        false,
        'Renamed'
      )
      appStore['repositories'] = [renamed, third]
      appStore['updateRepositorySelectionAfterRepositoriesChanged']()
      assert.deepStrictEqual(appStore.getState().openRepositories, [renamed])
      assert.strictEqual(appStore.getState().selectedState?.repository, renamed)
    })

    it('preserves cached working changes when switching, closing, and reopening tabs', async t => {
      setupTabs(t)
      const cache = appStore['repositoryStateCache']
      const change = new WorkingDirectoryFileChange(
        'uncommitted.txt',
        { kind: AppFileStatusKind.New },
        DiffSelection.fromInitialSelection(DiffSelectionType.All)
      )
      cache.updateChangesState(first, () => ({
        workingDirectory: WorkingDirectoryStatus.fromFiles([change]),
      }))
      await appStore._selectRepository(first)
      await appStore._selectRepository(second)
      await appStore._closeRepositoryTab(first.id)
      await appStore._selectRepository(first)
      assert.deepStrictEqual(
        cache.get(first).changesState.workingDirectory.files,
        [change]
      )
      assert.deepStrictEqual(
        cache.get(second).changesState.workingDirectory.files,
        []
      )
    })

    it('refreshes inactive open tabs from real Git status, including untracked files', async t => {
      const active = new Repository(
        (await setupEmptyRepository(t)).path,
        201,
        null,
        false
      )
      const inactive = new Repository(
        (await setupEmptyRepository(t)).path,
        202,
        null,
        false
      )
      setupTabs(t, [active, inactive])
      await appStore._selectRepository(inactive)
      await appStore._selectRepository(active)
      appStore['localRepositoryStateLookup'].set(active.id, {
        changedFilesCount: 99,
        aheadBehind: null,
      })
      const file = join(inactive.path, 'untracked.txt')
      await writeFile(file, 'uncommitted work')
      await appStore._refreshOpenRepositoryTabs()
      assert.strictEqual(
        appStore.getState().localRepositoryStateLookup.get(inactive.id)
          ?.changedFilesCount,
        1
      )
      assert.strictEqual(
        appStore.getState().localRepositoryStateLookup.get(active.id)
          ?.changedFilesCount,
        99
      )
      await rm(file)
      await appStore._refreshOpenRepositoryTabs()
      assert.strictEqual(
        appStore.getState().localRepositoryStateLookup.get(inactive.id)
          ?.changedFilesCount,
        0
      )
      await appStore._closeRepositoryTab(inactive.id)
      await writeFile(file, 'closed tab')
      await appStore._refreshOpenRepositoryTabs()
      assert.strictEqual(
        appStore.getState().localRepositoryStateLookup.get(inactive.id)
          ?.changedFilesCount,
        0
      )
    })
  })
})
