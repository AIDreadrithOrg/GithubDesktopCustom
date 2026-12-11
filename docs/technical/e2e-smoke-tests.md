# Optional Electron smoke tests

The Playwright smoke suite launches the real app with a disposable user profile
and Git repository. It covers startup, opening a repository, viewing changes,
committing, switching branches, and upstream release notices against a local mock
server. Update scenarios assert that changelog metadata is requested, no package
feed is contacted, and no install/restart controls appear.
It is optional for routine work; focused unit/UI tests are faster.

Install video-test support explicitly before using the suite:

```sh
npm run test:e2e:setup
npm run test:e2e:unpackaged
```

`test:e2e:unpackaged` builds and launches the app from `out/` using Electron.
`npm run test:e2e:packaged` tests a local app bundle from `dist/`. To test an
already installed app, set `DESKTOP_E2E_APP_PATH` and use
`npm run test:e2e:run:packaged`.

The suite runs serially with `app/test/e2e/playwright.config.ts`. Artifacts are
written to the ignored `playwright-videos/` directory. FFmpeg downloads require
access to Playwright's download hosts. No browsers or FFmpeg are downloaded by
the normal `npm ci` postinstall.

Main files:

- `app/test/e2e/app-launch.e2e.ts`: smoke scenarios.
- `app/test/e2e/e2e-fixtures.ts`: profile, app launch, tracing, and video fixtures.
- `app/test/e2e/test-helpers.ts`: disposable repository helpers.
- `app/test/e2e/mock-update-server.ts`: local changelog responses and package-feed traps.

The Cloud desktop must be available for visible Electron tests. Reuse its
current display authentication and session bus, and retain Chromium sandboxing.
