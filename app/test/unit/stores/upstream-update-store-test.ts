import assert from 'node:assert/strict'
import { before, beforeEach, describe, it, mock } from 'node:test'
import type {
  UpdateStore,
  UpdateStatus,
} from '../../../src/ui/lib/update-store'
import { ReleaseMetadata } from '../../../src/models/release-notes'
import { ErrorWithMetadata } from '../../../src/lib/error-with-metadata'

describe('notification-only update store', () => {
  let Store: typeof UpdateStore
  let Status: typeof UpdateStatus
  let readReleases: () => Promise<ReadonlyArray<ReleaseMetadata> | null>

  before(async () => {
    mock.module('../../../src/lib/release-notes', {
      namedExports: {
        ...(await import('../../../src/lib/release-notes')),
        getChangeLog: () => readReleases(),
      },
    })
    const module = await import('../../../src/ui/lib/update-store')
    Store = module.UpdateStore
    Status = module.UpdateStatus
  })

  beforeEach(() => {
    localStorage.removeItem('last-successful-update-check')
    localStorage.removeItem('dismissed-upstream-update-version')
    readReleases = async () => [
      {
        name: 'Next upstream version',
        version: '99.0.0',
        notes: ['[Fixed] Something'],
        pub_date: '2026-01-01T00:00:00Z',
      },
    ]
  })

  it('reads metadata and notifies without transitioning to downloaded/ready', async () => {
    const store = new Store()
    const states: UpdateStatus[] = []
    const subscription = store.onDidChange(state => states.push(state.status))
    await store.checkForUpdates(true)
    subscription.dispose()
    assert.deepEqual(states, [
      Status.CheckingForUpdates,
      Status.UpdateAvailable,
    ])
    assert.equal(store.state.newReleases?.[0].latestVersion, '99.0.0')
    assert.ok(store.state.lastSuccessfulCheck)
    assert.equal(store.state.isX64ToARM64ImmediateAutoUpdate, false)
    assert.equal('quitAndInstallUpdate' in store, false)
    assert.equal(await store.isUpdateShowcase(), false)
  })

  it('remembers a dismissed version across launches and announces the next release', async () => {
    const store = new Store()
    await store.checkForUpdates(true)
    assert.equal(store.shouldShowUpdateBanner, true)
    store.dismissVersion('99.0.0')
    assert.equal(store.shouldShowUpdateBanner, false)

    const reopened = new Store()
    await reopened.checkForUpdates(true)
    assert.equal(reopened.shouldShowUpdateBanner, false)
    await reopened.checkForUpdates(false)
    assert.equal(reopened.shouldShowUpdateBanner, false)
    assert.equal(reopened.state.status, Status.UpdateAvailable)
    assert.equal(reopened.state.newReleases?.[0].latestVersion, '99.0.0')

    const releases = await readReleases()
    assert.ok(releases)
    readReleases = async () => [
      ...releases,
      { ...releases[0], version: '99.0.1' },
    ]
    await reopened.checkForUpdates(true)
    assert.equal(reopened.state.newReleases?.[0].latestVersion, '99.0.1')
    assert.equal(reopened.shouldShowUpdateBanner, true)
  })

  it('reports no newer release without an installable package or restart action', async () => {
    readReleases = async () => []
    const store = new Store()
    await store.checkForUpdates(false)
    assert.equal(store.state.status, Status.UpdateNotAvailable)
    assert.deepEqual(store.state.newReleases, [])
    assert.ok(store.state.lastSuccessfulCheck)
  })

  it('does not overlap checks or issue a second request for the old bypass flag', async () => {
    let finish: (value: ReadonlyArray<ReleaseMetadata>) => void = () => {}
    let calls = 0
    readReleases = () => {
      calls++
      return new Promise(resolve => {
        finish = resolve
      })
    }
    const store = new Store()
    const first = store.checkForUpdates(true)
    await store.checkForUpdates(false, true)
    assert.equal(calls, 1)
    finish([])
    await first
    assert.equal(store.state.status, Status.UpdateNotAvailable)
  })

  it('keeps the previous notice and timestamp when a later check fails', async () => {
    const store = new Store()
    const errors: Error[] = []
    store.onError(error => errors.push(error))
    await store.checkForUpdates(true)
    const previousCheck = store.state.lastSuccessfulCheck
    readReleases = async () => null
    await store.checkForUpdates(true)
    assert.equal(store.state.status, Status.UpdateAvailable)
    assert.strictEqual(store.state.lastSuccessfulCheck, previousCheck)
    assert.equal(errors.length, 1)
    assert.ok(errors[0] instanceof ErrorWithMetadata)
    assert.equal(errors[0].metadata.backgroundTask, true)
  })

  it('does not mark an initial failed check as a successful no-update result', async () => {
    readReleases = async () => {
      throw new Error('offline')
    }
    const store = new Store()
    const errors: Error[] = []
    store.onError(error => errors.push(error))
    await store.checkForUpdates(false)
    assert.equal(store.state.status, Status.UpdateNotChecked)
    assert.equal(store.state.lastSuccessfulCheck, null)
    assert.equal(errors.length, 1)
  })
})
