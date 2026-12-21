# Local development setup

Use an installed Node version compatible with `package.json` and npm 11.17.0
or newer. Prefer the version in `.node-version` / `.nvmrc` if already installed.
Python 3 and a native compiler toolchain are required for native modules.

Platform prerequisites:

- [Windows](setup-windows.md)
- [macOS](setup-macos.md)
- [Linux](setup-linux.md)
- [ARM64](building-arm64.md)

Run these commands from the repository root. Skip `npm ci` if the locked
dependencies are already installed.

```sh
npm ci
npm run build:dev
npm start
```

The install uses lockfiles and includes app dependencies, Electron, native
modules, and submodules. Builds create a runnable app bundle under `dist/` and
intermediate resources under `out/`; both are ignored by Git. No release account,
signing certificate, or publishing credentials are needed. Local macOS builds
use ad-hoc signing.

The development server recompiles renderer changes. Reload with Ctrl/Command +
Alt + R. For main-process changes, rebuild with `npm run build:dev` and restart
`npm start`.

For an optimized local bundle, use `npm run build:prod` and
`npm run start:prod`. There is no distribution installer step.

## Tests

```sh
npm test -- app/test/unit/repository-test.ts
npm run test:script
npm run test:eslint
npm exec -- tsc --noEmit
```

Pass a file or directory to `npm test` to limit the run to the affected behavior.
Run `npm run test:e2e:setup` explicitly if optional video-enabled Electron smoke
tests are needed; see [E2E tests](../technical/e2e-smoke-tests.md).

React/axe extension downloads are disabled by default. Set
`DESKTOP_INSTALL_DEVTOOLS=1` at startup to opt in. Electron's built-in developer
tools are available through the View menu.

See [troubleshooting](troubleshooting.md) for build problems and
[package management](working-with-packages.md) when changing dependencies.
