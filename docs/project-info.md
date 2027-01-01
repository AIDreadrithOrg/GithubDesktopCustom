# GitHub Desktop Custom

Personal fork of GitHub Desktop built with Electron, TypeScript, React and SCSS.
There is no community contribution or team review process.

## Checkout and releases

- Work stays in the existing checkout, preserving unrelated edits. Cloud
  workspaces are already isolated. Extra worktrees require an explicit request.
- Pushes and manual workflow runs require an explicit request. A push to
  `development` or a manual run of the [Windows workflow](../.github/workflows/windows-release.yml)
  publishes an optimized Windows x64 ZIP as a GitHub Release.
- Production retains the original GitHub Desktop identity and shared profile.
  Upstream checks read metadata for notifications and release notes only.
  The fork has no update downloads, installation IPC or update/restart buttons.
  [Windows releases](windows-release.md) covers profile reuse and manual upgrades.

## Local development

- [Setup](contributing/setup.md) uses installed Node and npm versions that
  satisfy [package.json](../package.json) (`engines`). The Node version pinned in
  `.node-version` and `.nvmrc` is preferred only if already installed.
- Existing locked dependencies are reusable. Fresh installs use `npm ci`.
  Intentional [dependency changes](contributing/working-with-packages.md) pair
  each manifest with its lockfile.
- The [local workflow](../README.md#local-workflow) builds with `npm run build:dev`
  and launches with `npm start`. The dev server recompiles renderer changes.
  Main-process changes require a rebuild and restart.
- Package checksums, TLS verification, licenses and third-party notices stay
  intact. Secrets, generated output and local environment files stay out of Git.

## Code conventions

- The app uses strict types, named exports and immutable state. Changes flow
  [through Dispatcher to AppStore](contributing/styleguide.md#visibility-of-appstore-methods).
  [RepositoryStateCache](../app/src/lib/stores/repository-state-cache.ts)
  keeps repository and worktree state separate.
- App code uses the typed [ipc-main](../app/src/main-process/ipc-main.ts) and
  [ipc-renderer](../app/src/lib/ipc-renderer.ts) wrappers. Direct Electron IPC
  imports are confined to the wrappers.
- Shared Git helpers follow the [Git argument conventions](contributing/styleguide.md#git-command-arguments)
  for each command, including the distinction between revisions and paths.

## Checks by change

Formatting and linting cover edited files. New behavior gets regression tests.
The [development reference](README.md#app-internals) links to UI, Git and E2E test guides.

| Change | Checks |
| --- | --- |
| App | `npm test -- <file-or-directory>`, `npm exec -- tsc --noEmit` |
| Build scripts | `npm run test:script`, `npm run compile:script` |
| Custom lint rules | `npm run test:eslint` |
| Bundling, native dependencies, styles or main process | `npm run build:dev` |
