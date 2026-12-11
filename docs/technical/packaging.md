# Local app builds

`npm run build:dev` compiles the app with webpack and runs `script/build.ts` to
produce a runnable Electron bundle in `dist/`. `npm run build:prod` uses the
optimized webpack configuration. These commands build locally; neither publishes
an app. The [personal Windows workflow](../windows-release.md) publishes a ZIP
and checksum after a production build on GitHub Actions.

## Build outputs

Webpack writes the main process, renderer, crash view, syntax highlighter, CLI,
styles, and source maps to `out/`. The build script copies the required app
resources, native modules, embedded Git, and Copilot runtime, then merges them
with Electron through `@electron/packager`.

The executable is inside `dist/<app-name>-<platform>-<architecture>/`. Its name is
`desktop` on Linux, `GitHubDesktop-dev.exe` for Windows development builds, and
`GitHub Desktop-dev.app` for macOS development builds. `npm start` locates it and
starts the renderer development server; `npm run start:prod` launches an
optimized bundle.

macOS builds use local ad-hoc signing. There is no distribution signing identity,
notarization service, installer generation, or delta package. Windows release
bundles are unsigned and retain the original production app identity.

## Dependencies and resources

Only the Koffi native package matching the target platform and architecture is
bundled. Architecture selection comes from `getDistArchitecture()`, including
its `npm_config_arch` override. Missing native target packages fail the build.

The build retains license metadata, third-party notices, emoji, Git ignore
patterns, and repository-license templates. These resources support the app
itself and are independent of distribution workflows.

`out/`, `dist/`, and installed dependencies are ignored by Git. Rebuild after
main-process or native-module changes. Use `npm run test:script` when changing
the build tooling.
