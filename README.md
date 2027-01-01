# GitHub Desktop Custom

A personal fork of [GitHub Desktop](https://github.com/desktop/desktop) for local
customizations. The app uses Electron, TypeScript, React, and SCSS. One Windows
workflow builds and releases the personal app; upstream team automation is removed.

## Windows builds and updates

Pushing to `development` or manually running **Windows build and release** in
GitHub Actions creates an optimized production Windows x64 build and publishes
a GitHub Release with a ZIP and SHA-256 checksum. Extract the complete ZIP to its
own folder, close the original app, and run `GitHubDesktop.exe`.

Production builds keep the original GitHub Desktop identity and share its
existing profile. Back up `%APPDATA%\GitHub Desktop` before the first custom run.
The custom app checks for newer upstream releases and shows notifications and
release notes. It never downloads or installs an upstream update. Merge upstream
and rebuild when you choose to update.

See [Windows releases](docs/windows-release.md) for downloads, profile reuse,
and the manual upstream update steps.

## Local workflow

Use an installed Node version compatible with `package.json` and npm 11.17.0
or newer. The release workflow uses the version pinned in `.node-version`.
Platform prerequisites are described in [setup](docs/contributing/setup.md).
Skip `npm ci` if the locked dependencies are already installed.

```sh
npm ci
npm run build:dev
npm start
```

`npm ci` installs the locked build and app dependencies, builds native modules,
downloads Electron, initializes submodules, and checks build scripts. It does not
install optional video-test tooling.

`npm start` starts the app and renderer development server. Rebuild and restart
for main-process changes. The executable is under `dist/` after a build.
`npm run build:prod` produces an optimized local app bundle; `npm run start:prod`
launches it. Distribution installers, release PRs, and notarization are removed.
Local macOS bundles use ad-hoc signing.

On Windows, builds package the replacement before closing and reopening the
running copy from that build folder. Other installations and build variants
stay open.

To clone from another account, open **File > Clone repository > GitHub** and
choose **Add account**. Pick GitHub.com or GitHub Enterprise and sign in through
your browser. Use the account picker to switch repository lists. Desktop remembers
the selected account for that clone and subsequent HTTPS operations.

Repository tabs appear below the toolbar and wrap onto new rows as needed.
Selecting a repository opens or focuses its tab. Each tab shows the number of
files with uncommitted changes. The × closes the tab without removing the
repository or its files. Drag tabs within or between rows to reorder them, or
focus a tab and press Ctrl+Shift+Left or Ctrl+Shift+Right. Desktop restores
open tabs, their order, and the active repository at startup. Closing all tabs
leaves them closed on the next launch.

In the repository picker, **Recents** starts expanded and lists up to 30
previously used repositories, most recent first. Other groups start collapsed.
Click a group heading to toggle it. Searching expands matching groups, and
clearing the search restores your previous view.

The **Ignored** tab appears next to **History** when a repository has either
of these kinds of entries.

- **Tracked files** lists files marked `assume-unchanged` in the local Git
  index. Right-click an unstaged edit in **Changes** and choose **Ignore
  changes** to set the flag. Choose **Resume tracking** in **Ignored** to clear it.
- **.gitignore rules** lists patterns from the repository's root `.gitignore`
  in file order. Select a rule to edit or remove it, or choose **Add .gitignore
  rule**. These edits appear in **Changes** and can be committed. To create
  the first rule when the tab is hidden, use the file or folder ignore actions
  in **Changes**, or open **Repository settings** and select **Ignored files**.

## Checks

```sh
npm test -- app/test/unit/ui/repository-tabs-test.tsx
npm run test:script
npm exec -- tsc --noEmit
```

Run the relevant existing tests for each change. Format and lint only the files
being edited; the full `npm run lint` check remains available.
For optional Electron smoke tests, run `npm run test:e2e:setup` once, then follow
[the E2E guide](docs/technical/e2e-smoke-tests.md).

React Developer Tools and axe extensions are optional. To install them at app
startup, set `DESKTOP_INSTALL_DEVTOOLS=1` before `npm start`. The built-in Electron
developer tools remain available from the View menu.

[Project info](docs/project-info.md) covers fork-specific conventions and checks.
The [development reference](docs/README.md) covers setup, debugging and app internals.

## License

[MIT](LICENSE). Upstream copyright and third-party license notices are retained.
GitHub's names and logos remain GitHub's trademarks; the MIT license does not
license those trademarks.
