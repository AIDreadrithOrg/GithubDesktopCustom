/**
 * E2E tests for GitHub Desktop using Playwright + Electron.
 *
 * These tests launch the real production-built app, interact with it
 * via Playwright, and verify core functionality end-to-end. Video and
 * trace recording behavior is configured in the shared Electron fixtures
 * (see ./e2e-fixtures), not directly in playwright.config.ts.
 */

import {
  test,
  expect,
  controlMockServer,
  getMockRequests,
  dismissMoveToApplicationsDialog,
} from './e2e-fixtures'
import {
  smokeRepoFileContents,
  smokeRepoFileName,
  smokeRepoPath,
  getSmokeRepoCurrentBranch,
  getSmokeRepoHeadMessage,
  getSmokeRepoStatus,
} from './test-helpers'
import { getVersion } from '../../package-info'
import type { Locator, Page } from '@playwright/test'

// All tests run sequentially in the same Electron session.
test.describe.configure({ mode: 'serial' })

async function failIfAppErrorDialogIsVisible(page: Page) {
  const appErrorDialog = page.locator('dialog#app-error')
  const isVisible = await appErrorDialog.isVisible().catch(() => false)

  if (!isVisible) {
    return
  }

  const title =
    (await appErrorDialog.locator('.dialog-header h1').textContent()) ?? ''
  const description =
    (await page
      .locator('#app-error-description')
      .textContent()
      .catch(() => null)) ?? ''

  throw new Error(
    `App error dialog blocked the E2E flow. Title: ${title.trim()} Description: ${description.trim()}`
  )
}

function isMockUpdateRequest(url: string) {
  return (
    url.includes('/update') ||
    url.includes('/RELEASES') ||
    url.endsWith('.nupkg') ||
    url.startsWith('/download/')
  )
}

function getReleaseChannelForE2E() {
  const configuredChannel = process.env.RELEASE_CHANNEL

  if (configuredChannel !== undefined) {
    return configuredChannel
  }

  const version = getVersion()

  if (version.includes('test')) {
    return 'test'
  }

  if (version.includes('beta')) {
    return 'beta'
  }

  return 'production'
}

const releaseChannel = getReleaseChannelForE2E()
const shouldAutoCheckForUpdatesOnLaunch =
  releaseChannel !== 'development' && releaseChannel !== 'test'

async function clickCheckForUpdatesIfAvailable(target: Page | Locator) {
  const checkBtn = target.locator(
    'button.button-component:has-text("Check for upstream updates")'
  )

  if (
    (await checkBtn.isVisible().catch(() => false)) &&
    (await checkBtn.isEnabled().catch(() => false))
  ) {
    await checkBtn.click()
  }
}

// ── Smoke tests ─────────────────────────────────────────────────────

test.describe('GitHub Desktop - App Launch', () => {
  test('should launch, complete welcome flow, commit, and switch branches', async ({
    mainWindow: page,
  }) => {
    // Wait for the React app to mount
    await page.waitForFunction(
      () =>
        (document.getElementById('desktop-app-container')?.innerHTML.length ??
          0) > 100,
      null,
      { timeout: 30000 }
    )

    // ── Welcome flow ────────────────────────────────────────────────
    const skipButton = page.locator('a.skip-button')
    await skipButton.waitFor({ state: 'visible', timeout: 30000 })
    await skipButton.click()

    const nameInput = page.locator('input[placeholder="Your Name"]')
    await nameInput.waitFor({ state: 'visible', timeout: 15000 })
    if ((await nameInput.inputValue()) === '') {
      await nameInput.fill('GitHub Desktop E2E')
    }

    const emailInput = page.locator(
      'input[placeholder="your-email@example.com"]'
    )
    if ((await emailInput.inputValue()) === '') {
      await emailInput.fill('desktop-e2e@example.com')
    }

    await page.locator('button:has-text("Finish")').click()
    await page.waitForSelector('#welcome', { state: 'hidden', timeout: 15000 })

    await dismissMoveToApplicationsDialog(page)

    // ── Repository view ─────────────────────────────────────────────
    const repoFile = page
      .locator(`//*[contains(normalize-space(), "${smokeRepoFileName}")]`)
      .first()
    const addButton = page
      .locator(
        '//*[contains(normalize-space(), "Add an Existing Repository from your Local Drive") or contains(normalize-space(), "Add an Existing Repository from your local drive")]'
      )
      .first()
    const addRepositoryDialog = page.locator('dialog#add-existing-repository')

    await Promise.race([
      repoFile.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}),
      addRepositoryDialog
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {}),
      addButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}),
    ])

    await failIfAppErrorDialogIsVisible(page)

    if (!(await repoFile.isVisible().catch(() => false))) {
      if (!(await addRepositoryDialog.isVisible().catch(() => false))) {
        await addButton.click()
      }

      await addRepositoryDialog.waitFor({ state: 'visible', timeout: 15000 })
      const pathInput = addRepositoryDialog.locator(
        'input[placeholder="repository path"]'
      )
      await pathInput.waitFor({ state: 'visible', timeout: 15000 })
      if ((await pathInput.inputValue()) !== smokeRepoPath) {
        await pathInput.fill(smokeRepoPath)
      }
      await addRepositoryDialog
        .locator(
          'button:has-text("Add Repository"), button:has-text("Add repository")'
        )
        .click()
    }

    await repoFile.waitFor({ state: 'visible', timeout: 15000 })
    await repoFile.click()

    // ── Diff ────────────────────────────────────────────────────────
    const diffContainer = page.locator('.diff-container')
    await diffContainer.waitFor({ state: 'visible', timeout: 15000 })
    await expect(diffContainer).toContainText(smokeRepoFileContents, {
      timeout: 15000,
    })

    // ── Commit ──────────────────────────────────────────────────────
    const commitButton = page.locator(
      '[aria-label="Create commit"] .commit-button'
    )
    await commitButton.waitFor({ state: 'visible', timeout: 15000 })
    await dismissMoveToApplicationsDialog(page)
    await commitButton.click()

    await expect
      .poll(() => getSmokeRepoHeadMessage(), { timeout: 15000 })
      .toBe(`Create ${smokeRepoFileName}`)
    await expect.poll(() => getSmokeRepoStatus(), { timeout: 15000 }).toBe('')

    // ── Create branch ───────────────────────────────────────────────
    const initialBranch = getSmokeRepoCurrentBranch()
    const smokeBranch = 'smoke-branch'

    await dismissMoveToApplicationsDialog(page)
    await page.locator('.branch-button button').click()

    const newBranchBtn = page.locator('.new-branch-button')
    await newBranchBtn.waitFor({ state: 'visible', timeout: 15000 })
    await newBranchBtn.click()

    const createBranchDialog = page.locator('#create-branch')
    await createBranchDialog.waitFor({ state: 'visible', timeout: 15000 })
    const branchNameInput = createBranchDialog.locator('input').first()
    await branchNameInput.evaluate((el, value) => {
      const input = el as HTMLInputElement
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set?.call(input, value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }, smokeBranch)

    await createBranchDialog
      .locator(
        'button:has-text("Create Branch"), button:has-text("Create branch")'
      )
      .click()

    await expect
      .poll(() => getSmokeRepoCurrentBranch(), { timeout: 15000 })
      .toBe(smokeBranch)

    // ── Switch back ─────────────────────────────────────────────────
    await dismissMoveToApplicationsDialog(page)
    await page.locator('.branch-button button').click()

    await page
      .locator(
        `//div[contains(@class, "branches-list-item")]//div[contains(@class, "name") and normalize-space()="${initialBranch}"]`
      )
      .click()

    await expect
      .poll(() => getSmokeRepoCurrentBranch(), { timeout: 15000 })
      .toBe(initialBranch)
    await expect.poll(() => getSmokeRepoStatus(), { timeout: 15000 }).toBe('')
  })
})

// ── Notification-only upstream checks ───────────────────────────────
test.describe('Upstream release notifications', () => {
  test.skip(
    process.platform === 'linux',
    'The app schedules upstream checks on Windows/macOS.'
  )

  test('reads changelog metadata at startup without contacting a native update feed', async ({
    mockServer,
  }) => {
    test.skip(
      !shouldAutoCheckForUpdatesOnLaunch,
      `Startup checks disabled for ${releaseChannel}.`
    )
    await expect
      .poll(
        async () =>
          (
            await getMockRequests()
          ).some(r => r.url.startsWith('/changelog.json')),
        { timeout: 30000 }
      )
      .toBe(true)
    expect(
      (await getMockRequests()).some(r => isMockUpdateRequest(r.url))
    ).toBe(false)
  })

  test('shows a completed no-update check in About', async ({
    mainWindow: page,
  }) => {
    await page.evaluate(() => {
      require('electron').ipcRenderer.emit('menu-event', {}, 'show-about')
    })
    const about = page.locator('#about')
    await about.waitFor({ state: 'visible' })
    await clickCheckForUpdatesIfAvailable(about)
    await expect(about.locator('.update-status')).toContainText(
      'No newer upstream version'
    )
    await expect(
      about.getByRole('button', { name: /install|restart|download/i })
    ).toHaveCount(0)
    await about.locator('button[type="submit"]').click()
  })

  test('notifies about a newer upstream release without downloading or installing it', async ({
    mainWindow: page,
  }) => {
    await controlMockServer('reset-requests')
    await controlMockServer('set-behavior/update-available')
    await page.evaluate(() => {
      require('electron').ipcRenderer.emit('menu-event', {}, 'show-about')
    })
    const about = page.locator('#about')
    await about.waitFor({ state: 'visible' })
    await clickCheckForUpdatesIfAvailable(about)
    await expect(about.locator('.update-status')).toContainText(
      'rebuild this custom app'
    )
    await expect(
      about.getByRole('button', { name: /install|restart|download/i })
    ).toHaveCount(0)
    await about.locator('button[type="submit"]').click()
    await expect(page.locator('#update-available')).toContainText('99.0.0')
    await expect(page.locator('#update-available')).toContainText(
      'Merge upstream and rebuild'
    )
    expect(
      (await getMockRequests()).some(r => isMockUpdateRequest(r.url))
    ).toBe(false)
    await expect(page.locator('#installing-update')).toHaveCount(0)
  })
})
