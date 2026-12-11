import * as semver from 'semver'
import { ReleaseMetadata } from '../models/release-notes'

/** Select newer upstream releases from metadata without downloading an app. */
export function getNewUpstreamReleases(
  releases: ReadonlyArray<ReleaseMetadata>,
  currentVersion: string,
  channel: string
): ReadonlyArray<ReleaseMetadata> {
  if (semver.valid(currentVersion) === null) {
    throw new Error('The current app version is not a valid semantic version')
  }

  return releases
    .filter(release => {
      if (
        release === null ||
        typeof release?.version !== 'string' ||
        semver.valid(release.version) === null ||
        !Array.isArray(release.notes) ||
        !release.notes.every(note => typeof note === 'string') ||
        typeof release.pub_date !== 'string' ||
        !Number.isFinite(Date.parse(release.pub_date))
      ) {
        return false
      }

      return (
        semver.gt(release.version, currentVersion) &&
        (channel !== 'production' ||
          semver.prerelease(release.version) === null)
      )
    })
    .sort((a, b) => semver.rcompare(a.version, b.version))
}
