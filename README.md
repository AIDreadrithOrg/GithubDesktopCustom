# GitHub Desktop Custom

A personal fork of [GitHub Desktop](https://github.com/desktop/desktop) for local
customizations. The app uses Electron, TypeScript, React, and SCSS. There are no
hosted CI workflows, bots, release pipelines, or community contribution rules.

## Local workflow

Use the Node version in `.node-version` / `.nvmrc` and npm 11.17.0 or newer.
Platform prerequisites are described in [setup](docs/contributing/setup.md).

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

Repository tabs open below the toolbar. Selecting a repository opens or focuses
its tab, each tab shows its uncommitted-file count, and the x closes the tab
without removing the repository or its files. Open tabs last for the app session.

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

See [AGENTS.md](AGENTS.md) for coding guidance and [docs](docs/README.md) for local
setup, debugging, and architecture references.

## License

[MIT](LICENSE). Upstream copyright and third-party license notices are retained.
GitHub's names and logos remain GitHub's trademarks; the MIT license does not
license those trademarks.
