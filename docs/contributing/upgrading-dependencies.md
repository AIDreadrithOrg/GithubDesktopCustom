# Updating dependencies

Keep updates intentional and limited to the packages needed for a change.
Use the pinned Node version and npm 11.17.0 or newer.

Build dependencies live in the root package; app dependencies live in `app/`:

```sh
npm install <package>@<version>
npm install --prefix app <package>@<version>
```

Commit each changed manifest with its matching lockfile. Preserve integrity
checks, TLS verification, and the repository's `.npmrc` install policy. Use
`npm ci` for normal setup rather than refreshing the dependency graph.

After an update, run the affected tests, type checks, and a local development
build. Native/Electron changes also need a startup check on the target platform.
Keep the Electron version in `package.json` and `app/.npmrc` consistent. There
are no release-channel version gates or dependency-update bots in this fork.

See [package management](working-with-packages.md) for the install layout and
cross-compilation details.
