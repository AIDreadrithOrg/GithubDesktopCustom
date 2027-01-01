# Personal Windows releases

The [Windows workflow](../.github/workflows/windows-release.yml) runs on pushes
to `development` and through **Actions > Windows build and release > Run workflow**.
It installs locked dependencies, builds with webpack's optimized production
configuration, and packages Windows x64. No signing certificate or custom secret
is needed. GitHub's built-in workflow token uploads the release.

Each successful run publishes a release tagged `windows-<run>-<attempt>` with
`GitHubDesktopCustom-windows-x64.zip` and its `.sha256` checksum. The source commit
is recorded in the release notes. The workflow also keeps downloadable Actions
artifacts for 30 days; release assets remain until deleted.

## Run alongside an existing installation

This is an unsigned app bundle, without an installer. Download the ZIP from this
repository's **Releases**, extract the entire archive to a separate folder such
as `%LOCALAPPDATA%\GitHubDesktopCustom`, and run `GitHubDesktop.exe` from that folder.
Keep all extracted files together. Do not copy it over the original installation.
Windows may show a warning for the unsigned executable.

The executable, product name, bundle identifier, and production credential prefix
retain the original GitHub Desktop identity. It reads the same
`%APPDATA%\GitHub Desktop` profile, so it should reuse existing repositories,
preferences, and sign-in information rather than starting from zero. It also uses
the original production authentication protocol. Login/browser callbacks and
shortcuts can depend on which executable Windows has registered most recently.

Close the original app and back up the profile before the first custom run.
Use one app at a time; the shared profile is not isolated, and a newer app can
migrate its data. Extract later custom releases into a clean folder and update
your shortcut after closing the running app. Repository working folders remain
where they are.

The original installation still has its own updater. The custom app reads the
upstream changelog to show notifications and release notes. It never downloads
or installs updates.

Click **×** on an update notice and choose **Dismiss for now** to hide it until
the next check. Choose **Don’t show again for [version]** to hide that release
across restarts. You’ll still get a notice for the next stable release.
**Check for upstream updates** in About reports available updates even if
you’ve dismissed the notice.

## Bring in upstream changes when wanted

Configure the official source once:

```sh
git remote add upstream https://github.com/desktop/desktop.git
```

Then, from a clean working tree:

```sh
git switch development
git fetch upstream
git merge upstream/development
```

`upstream/development` can include work newer than the latest stable release.
To base a build on a specific release instead, merge its upstream tag in place
of `upstream/development`.

Resolve conflicts while preserving the repository tabs, personal workflow, and
metadata-only update behavior. Install with `npm ci`, run the relevant checks,
and build locally if desired. Commit the merged result and push `development`
when ready; that push creates the next Windows release. Nothing in the workflow
fetches or merges upstream automatically.
