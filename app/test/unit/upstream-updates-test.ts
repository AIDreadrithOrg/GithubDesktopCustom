import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getNewUpstreamReleases } from '../../src/lib/upstream-updates'
import { ReleaseMetadata } from '../../src/models/release-notes'

const release = (version: string): ReleaseMetadata => ({
  name: version,
  version,
  notes: ['[Fixed] A change'],
  pub_date: '2020-01-01T00:00:00Z',
})

describe('upstream update metadata', () => {
  it('only includes newer versions and orders them newest first', () => {
    const releases = [
      release('4.0.1'),
      release('3.9.9'),
      release('4.1.0'),
      release('4.0.0'),
    ]
    const original = [...releases]
    assert.deepEqual(
      getNewUpstreamReleases(releases, '4.0.0', 'production').map(
        r => r.version
      ),
      ['4.1.0', '4.0.1']
    )
    assert.deepEqual(releases, original)
  })

  it('does not advertise beta/test releases to production builds', () => {
    assert.deepEqual(
      getNewUpstreamReleases(
        [release('5.0.0-beta1'), release('4.0.1-test1')],
        '4.0.0',
        'production'
      ),
      []
    )
    assert.equal(
      getNewUpstreamReleases([release('5.0.0-beta1')], '4.0.0', 'beta').length,
      1
    )
  })

  it('still finds releases older than 90 days for infrequently rebuilt forks', () => {
    assert.equal(
      getNewUpstreamReleases([release('4.0.1')], '4.0.0', 'production').length,
      1
    )
  })

  it('ignores malformed metadata rather than treating it as an update', () => {
    assert.deepEqual(
      getNewUpstreamReleases(
        [
          release('not-a-version'),
          { ...release('4.0.1'), pub_date: 'invalid' },
          ...JSON.parse('[null, {"version":"4.0.2","notes":null}]'),
        ],
        '4.0.0',
        'production'
      ),
      []
    )
  })

  it('returns no updates for equal, older, or empty upstream releases', () => {
    assert.deepEqual(
      getNewUpstreamReleases(
        [release('4.0.0'), release('3.0.0')],
        '4.0.0',
        'production'
      ),
      []
    )
    assert.deepEqual(getNewUpstreamReleases([], '4.0.0', 'production'), [])
  })

  it('reports an invalid local version instead of claiming the app is up to date', () => {
    assert.throws(
      () => getNewUpstreamReleases([release('4.0.1')], 'invalid', 'production'),
      /current app version/
    )
  })
})
