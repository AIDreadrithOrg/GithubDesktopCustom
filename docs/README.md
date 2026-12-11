# Development reference

Use [the root README](../README.md) for the daily workflow. These references cover
local development, personal Windows releases, and app internals.

## Setup and debugging

- [Setup](contributing/setup.md): tools, install, build, and startup.
- [Windows releases](windows-release.md): downloads, shared profile, and upstream updates.
- [Package management](contributing/working-with-packages.md): locked dependencies
  and native modules.
- [Updating dependencies](contributing/upgrading-dependencies.md).
- [Style guide](contributing/styleguide.md), [tooling](contributing/tooling.md),
  and [troubleshooting](contributing/troubleshooting.md).

## App internals

- [Local app builds](technical/packaging.md).
- [UI tests](technical/ui-component-testing.md), [Git tests](technical/crafting-git-tests.md),
  and [optional E2E smoke tests](technical/e2e-smoke-tests.md).
- [Dialogs](technical/dialogs.md) and [Windows menu bar](technical/windows-menu-bar.md).
- [OAuth](technical/oauth.md), [Git proxies](technical/proxies.md),
  [editor integration](technical/editor-integration.md), and
  [shell integration](technical/shell-integration.md).

Other files under `technical/` document specific features. The usage-data example
and schema remain under `process/` because app tests and its generator use those
paths; they are runtime reference data, not a contributor process.
