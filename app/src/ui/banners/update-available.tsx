import * as React from 'react'
import { Dispatcher } from '../dispatcher/index'
import { LinkButton } from '../lib/link-button'
import { lastShowCaseVersionSeen } from '../lib/update-store'
import { Octicon } from '../octicons'
import * as octicons from '../octicons/octicons.generated'
import { PopupType } from '../../models/popup'
import { shell } from '../../lib/app-shell'
import { showContextualMenu } from '../../lib/menu-item'

import { ReleaseSummary } from '../../models/release-notes'
import { Banner } from './banner'
import { ReleaseNotesUri } from '../lib/releases'
import { RichText } from '../lib/rich-text'
import { Emoji } from '../../lib/emoji'

interface IUpdateAvailableProps {
  readonly dispatcher: Dispatcher
  readonly newReleases: ReadonlyArray<ReleaseSummary> | null
  readonly isUpdateShowcaseVisible: boolean
  readonly emoji: Map<string, Emoji>
  readonly onDismissed: (versionToDismiss?: string) => void
  readonly prioritizeUpdate: boolean
}

/**
 * A component which tells the user an update is available and gives them the
 * instructions for updating the personal build manually.
 */
export class UpdateAvailable extends React.Component<IUpdateAvailableProps> {
  public render() {
    return (
      <Banner
        id="update-available"
        className={this.props.prioritizeUpdate ? 'priority' : undefined}
        dismissable={!this.props.prioritizeUpdate}
        hasDismissalMenu={
          !this.props.isUpdateShowcaseVisible &&
          this.props.newReleases?.[0] !== undefined
        }
        onDismissed={this.onDismissed}
      >
        {this.renderIcon()}
        {this.renderMessage()}
      </Banner>
    )
  }

  private onDismissed = () => {
    if (this.props.isUpdateShowcaseVisible) {
      return this.dismissUpdateShowCaseVisibility()
    }

    const version = this.props.newReleases?.[0]?.latestVersion
    if (version === undefined) {
      return this.props.onDismissed()
    }

    showContextualMenu([
      { label: 'Dismiss for now', action: () => this.props.onDismissed() },
      {
        label: `Don’t show again for ${version}`,
        action: () => this.props.onDismissed(version),
      },
    ])
  }

  private renderIcon() {
    if (this.props.isUpdateShowcaseVisible) {
      return null
    }

    if (this.props.prioritizeUpdate) {
      return <Octicon className="warning-icon" symbol={octicons.alert} />
    }

    return (
      <Octicon className="download-icon" symbol={octicons.desktopDownload} />
    )
  }

  private renderMessage = () => {
    if (this.props.isUpdateShowcaseVisible) {
      const version =
        this.props.newReleases !== null && this.props.newReleases.length > 0
          ? ` with GitHub Desktop ${this.props.newReleases[0].latestVersion}`
          : ''

      return (
        <span>
          <span aria-hidden="true">
            <RichText
              className="banner-emoji"
              text={':tada:'}
              emoji={this.props.emoji}
            />
          </span>
          Exciting new features have been added{version}. See{' '}
          <LinkButton onClick={this.showReleaseNotes}>what's new</LinkButton> or{' '}
          <LinkButton onClick={this.dismissUpdateShowCaseVisibility}>
            dismiss
          </LinkButton>
          .
        </span>
      )
    }

    const version = this.props.newReleases?.[0]?.latestVersion
    return (
      <span>
        Upstream GitHub Desktop{version === undefined ? '' : ` ${version}`} is
        available.{' '}
        <LinkButton onClick={this.showReleaseNotes}>See what's new</LinkButton>.{' '}
        Merge upstream and rebuild this custom app to update.
      </span>
    )
  }

  private dismissUpdateShowCaseVisibility = () => {
    // Note: under that scenario that this is being dismissed due to clicking
    // what's new on a pending release and for some reason we don't have the
    // releases. We will end up showing the showcase banner after restart. This
    // shouldn't happen but even if it did it would just be a minor annoyance as
    // user would need to dismiss it again.
    const versionSeen =
      this.props.newReleases === null || this.props.newReleases.length === 0
        ? __APP_VERSION__
        : this.props.newReleases[0].latestVersion

    localStorage.setItem(lastShowCaseVersionSeen, versionSeen)
    this.props.dispatcher.setUpdateShowCaseVisibility(false)
  }

  private showReleaseNotes = () => {
    if (
      this.props.newReleases === null ||
      this.props.newReleases.length === 0
    ) {
      // if, for some reason we're not able to render the release notes we
      // should redirect the user to the website so we do _something_
      shell.openExternal(ReleaseNotesUri)
    } else {
      this.props.dispatcher.showPopup({
        type: PopupType.ReleaseNotes,
        newReleases: this.props.newReleases,
      })
    }

    this.dismissUpdateShowCaseVisibility()
  }
}
