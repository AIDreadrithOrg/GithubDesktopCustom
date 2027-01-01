import { Emitter, Disposable } from 'event-kit'
import { ErrorWithMetadata } from '../../lib/error-with-metadata'
import { ReleaseSummary } from '../../models/release-notes'
import { getChangeLog, getReleaseSummary } from '../../lib/release-notes'
import { getNewUpstreamReleases } from '../../lib/upstream-updates'
import { setNumber, getNumber } from '../../lib/local-storage'
import { getVersion } from './app-proxy'

const lastSuccessfulCheckKey = 'last-successful-update-check'
const dismissedVersionKey = 'dismissed-upstream-update-version'
export const lastShowCaseVersionSeen = 'version-of-last-showcase'

export enum UpdateStatus {
  /** Checking upstream release metadata. */
  CheckingForUpdates,

  /** A newer upstream version is available for a manual rebuild. */
  UpdateAvailable,

  /** No update is available. */
  UpdateNotAvailable,

  /** Legacy display state; this fork never downloads update packages. */
  UpdateReady,

  /** We have not checked for an update yet. */
  UpdateNotChecked,
}

export interface IUpdateState {
  status: UpdateStatus
  lastSuccessfulCheck: Date | null
  isX64ToARM64ImmediateAutoUpdate: boolean
  newReleases: ReadonlyArray<ReleaseSummary> | null
  prioritizeUpdate: boolean
  prioritizeUpdateInfoUrl: string | undefined
}

/** Upstream release notifications only; no native updater or installation IPC. */
export class UpdateStore {
  private readonly emitter = new Emitter()
  private status = UpdateStatus.UpdateNotChecked
  private lastSuccessfulCheck: Date | null = null
  private newReleases: ReadonlyArray<ReleaseSummary> | null = null
  private isX64ToARM64ImmediateAutoUpdate = false
  private _prioritizeUpdate = false
  private _prioritizeUpdateInfoUrl: string | undefined = undefined

  public constructor() {
    const lastCheck = getNumber(lastSuccessfulCheckKey, 0)
    if (lastCheck > 0) {
      this.lastSuccessfulCheck = new Date(lastCheck)
    }
  }

  public get prioritizeUpdate() {
    return this._prioritizeUpdate
  }

  public get prioritizeUpdateInfoUrl() {
    return this._prioritizeUpdateInfoUrl
  }

  /** A dismissed release is still available in About and in the release notes. */
  public get shouldShowUpdateBanner() {
    const version = this.newReleases?.[0]?.latestVersion
    return (
      this.status === UpdateStatus.UpdateAvailable &&
      version !== undefined &&
      version !== localStorage.getItem(dismissedVersionKey)
    )
  }

  public dismissVersion(version: string) {
    localStorage.setItem(dismissedVersionKey, version)
  }

  /** Subscribe to notification state changes. */
  public onDidChange(fn: (state: IUpdateState) => void): Disposable {
    return this.emitter.on('did-change', fn)
  }

  private emitDidChange() {
    this.emitter.emit('did-change', this.state)
  }

  /** Subscribe to release metadata check failures. */
  public onError(fn: (error: Error) => void): Disposable {
    return this.emitter.on('error', fn)
  }

  public get state(): IUpdateState {
    return {
      status: this.status,
      lastSuccessfulCheck: this.lastSuccessfulCheck,
      newReleases: this.newReleases,
      isX64ToARM64ImmediateAutoUpdate: this.isX64ToARM64ImmediateAutoUpdate,
      prioritizeUpdate: this._prioritizeUpdate,
      prioritizeUpdateInfoUrl: this._prioritizeUpdateInfoUrl,
    }
  }

  /** Read the upstream changelog. This never contacts an update package feed. */
  public async checkForUpdates(inBackground: boolean, _skipGuidCheck = false) {
    if (this.status === UpdateStatus.CheckingForUpdates) {
      return
    }

    const previousStatus = this.status
    this.status = UpdateStatus.CheckingForUpdates
    this.emitDidChange()
    try {
      const releases = await getChangeLog()
      if (releases === null) {
        throw new Error('Unable to check upstream GitHub Desktop releases')
      }

      this.newReleases = getNewUpstreamReleases(
        releases,
        getVersion(),
        __RELEASE_CHANNEL__
      ).map(getReleaseSummary)
      this.lastSuccessfulCheck = new Date()
      setNumber(lastSuccessfulCheckKey, this.lastSuccessfulCheck.getTime())
      this.status =
        this.newReleases.length > 0
          ? UpdateStatus.UpdateAvailable
          : UpdateStatus.UpdateNotAvailable
      this.emitDidChange()
    } catch (error) {
      this.status = previousStatus
      this.emitDidChange()
      this.emitter.emit(
        'error',
        new ErrorWithMetadata(
          error instanceof Error ? error : new Error(String(error)),
          { backgroundTask: inBackground }
        )
      )
    }
  }

  /** Upstream releases have not been installed, so never show an installed showcase. */
  public isUpdateShowcase(): Promise<boolean> {
    return Promise.resolve(false)
  }

  /** Legacy banner preview controls, restricted to development/test builds. */
  public setIsx64ToARM64ImmediateAutoUpdate(value: boolean) {
    if (
      __RELEASE_CHANNEL__ === 'development' ||
      __RELEASE_CHANNEL__ === 'test'
    ) {
      this.isX64ToARM64ImmediateAutoUpdate = value
    }
  }

  /** Set priority styling for development banner previews. */
  public setPrioritizeUpdate(value: boolean) {
    if (
      __RELEASE_CHANNEL__ === 'development' ||
      __RELEASE_CHANNEL__ === 'test'
    ) {
      this._prioritizeUpdate = value
    }
  }

  /** Set the information link for development banner previews. */
  public setPrioritizeUpdateInfoUrl(value: string | undefined) {
    if (
      __RELEASE_CHANNEL__ === 'development' ||
      __RELEASE_CHANNEL__ === 'test'
    ) {
      this._prioritizeUpdateInfoUrl = value
    }
  }
}

export const updateStore = new UpdateStore()
