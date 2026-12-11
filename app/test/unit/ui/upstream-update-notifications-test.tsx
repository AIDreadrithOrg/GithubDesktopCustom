import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import * as React from 'react'
import { ipcRenderer } from 'electron'
import { About } from '../../../src/ui/about/about'
import { UpdateAvailable } from '../../../src/ui/banners/update-available'
import { ReleaseNotes } from '../../../src/ui/release-notes/release-notes-dialog'
import { UpdateStatus, IUpdateState } from '../../../src/ui/lib/update-store'
import type { Dispatcher } from '../../../src/ui/dispatcher'
import { PopupType } from '../../../src/models/popup'
import { ReleaseSummary } from '../../../src/models/release-notes'
import { fireEvent, render, screen } from '../../helpers/ui/render'

const release: ReleaseSummary = {
  latestVersion: '99.0.0',
  datePublished: 'January 1, 2026',
  pretext: [],
  enhancements: [],
  bugfixes: [{ kind: 'fixed', message: 'A new upstream fix' }],
  other: [],
  thankYous: [],
}

const updateState: IUpdateState = {
  status: UpdateStatus.UpdateAvailable,
  lastSuccessfulCheck: new Date('2026-01-01T00:00:00Z'),
  newReleases: [release],
  isX64ToARM64ImmediateAutoUpdate: true,
  prioritizeUpdate: true,
  prioritizeUpdateInfoUrl: undefined,
}

function renderAbout(state = updateState, onCheck = () => {}) {
  return render(
    <About
      applicationName="GitHub Desktop"
      applicationVersion="4.0.0"
      applicationArchitecture="x64"
      onDismissed={() => {}}
      onCheckForNonStaggeredUpdates={onCheck}
      onShowAcknowledgements={() => {}}
      onShowTermsAndConditions={() => {}}
      updateState={state}
    />
  )
}

function assertNoInstallationButtons() {
  assert.equal(
    screen.queryByRole('button', {
      name: /install|restart|download|update now/i,
      hidden: true,
    }),
    null
  )
}

describe('upstream notification controls', () => {
  const previous = { __LINUX__, __RELEASE_CHANNEL__ }
  const previousSend = ipcRenderer.send
  beforeEach(() => {
    ipcRenderer.send = () => {}
    Object.assign(globalThis, {
      __LINUX__: false,
      __RELEASE_CHANNEL__: 'production',
    })
  })
  afterEach(() => {
    ipcRenderer.send = previousSend
    Object.assign(globalThis, previous)
  })

  for (const status of [
    UpdateStatus.UpdateAvailable,
    UpdateStatus.UpdateReady,
  ]) {
    it(`shows manual rebuild instructions and only checks metadata for status ${status}`, () => {
      let checks = 0
      renderAbout({ ...updateState, status }, () => checks++)
      assert.ok(
        screen.getAllByText(/Merge upstream and rebuild this custom app/)
          .length > 0
      )
      assertNoInstallationButtons()
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Check for upstream updates',
          hidden: true,
        })
      )
      assert.equal(checks, 1)
    })
  }

  it('disables the check button while fetching metadata', () => {
    renderAbout({ ...updateState, status: UpdateStatus.CheckingForUpdates })
    assert.equal(
      screen
        .getByRole('button', {
          name: 'Check for upstream updates',
          hidden: true,
        })
        .getAttribute('aria-disabled'),
      'true'
    )
    assertNoInstallationButtons()
  })

  it('opens release notes from priority notices without an update action', () => {
    const popups: PopupType[] = []
    const dispatcher = {
      showPopup: (popup: { type: PopupType }) => popups.push(popup.type),
      setUpdateShowCaseVisibility: () => {},
    } as unknown as Dispatcher
    render(
      <UpdateAvailable
        dispatcher={dispatcher}
        newReleases={[release]}
        isUpdateShowcaseVisible={false}
        emoji={new Map()}
        onDismissed={() => {}}
        prioritizeUpdate={true}
      />
    )
    assert.ok(screen.getByText(/Upstream GitHub Desktop 99.0.0 is available/))
    assertNoInstallationButtons()
    fireEvent.click(screen.getByRole('button', { name: "See what's new" }))
    assert.deepEqual(popups, [PopupType.ReleaseNotes])
  })

  it('closes newer release notes on submission without offering installation', () => {
    let dismissed = 0
    const view = render(
      <ReleaseNotes
        onDismissed={() => dismissed++}
        emoji={new Map()}
        newReleases={[release]}
        underlineLinks={false}
      />
    )
    assert.ok(screen.getByText('A new upstream fix'))
    assertNoInstallationButtons()
    const form = view.container.querySelector('form')
    assert.ok(form)
    fireEvent.submit(form)
    assert.equal(dismissed, 1)
  })
})
