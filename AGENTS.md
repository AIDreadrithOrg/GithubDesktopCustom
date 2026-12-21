# Working on this personal fork

This repository is for the owner's personal GitHub Desktop customizations.
Work directly in the existing checkout and preserve unrelated edits. Cloud tasks
already have isolated workspaces; do not create a worktree unless requested.

There is no community contribution or team review process. One personal Windows
workflow builds optimized production ZIPs and publishes GitHub Releases on pushes
to `development` or manual runs. Commit when requested. Pushes and workflow
dispatches require an explicit request.

Production builds intentionally retain the original app identity and profile.
Upstream update checks must remain metadata-only; never restore automatic
downloads, installation IPC, or update/restart buttons.

## Development

- Use an installed Node version compatible with `package.json` and npm 11.17.0
  or newer. Prefer the version in `.node-version` / `.nvmrc` when available.
  Do not download Node or request approval to install it just to match the pin.
- Reuse installed dependencies. For a fresh checkout, install locked dependencies
  with `npm ci`. Update manifests and locks together only for intentional changes.
- Build with `npm run build:dev`, then run `npm start`. Rebuild and restart after
  main-process changes; renderer changes use the development server.
- See [README.md](README.md) for the short workflow and [docs](docs/README.md) for
  technical details.

## Making changes

- Keep changes focused. Retain the existing TypeScript, React, and SCSS style.
- Use strict types, named exports, and immutable state. Route app state changes
  through the Dispatcher and AppStore; keep per-repository state separate.
- Import typed IPC helpers from `ipc-main` / `ipc-renderer`, rather than Electron
  directly. Follow [Git argument conventions](docs/contributing/styleguide.md#git-command-arguments).
- Format and lint changed files instead of automatically fixing the whole repo.
- Run tests that exercise the change: `npm test -- <file-or-directory>` for app
  tests, `npm run test:script` for build scripts, and `npm run test:eslint` for
  custom lint rules. Add meaningful regression tests for new behavior.
- Use `npm exec -- tsc --noEmit` for app type checking and
  `npm run compile:script` for build-script changes. Run a development build when
  changing bundling, native dependencies, styles, or main-process code.
- Preserve package checksums, TLS verification, licenses, and third-party notices.
  Never commit secrets, generated output, or local environment files.
