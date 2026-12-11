#!/usr/bin/env ts-node

import * as Path from 'path'
import { spawnSync, SpawnSyncOptions } from 'child_process'

import { getAppInstallCommands, getNpmCommand } from './npm'

const root = Path.dirname(__dirname)

const options: SpawnSyncOptions = {
  cwd: root,
  stdio: 'inherit',
}

for (const args of getAppInstallCommands()) {
  const appInstall = getNpmCommand(args)
  const result = spawnSync(appInstall.executable, appInstall.args, options)
  if (result.status !== 0) {
    console.error(result.error ?? 'Failed to install application dependencies')
    process.exit(result.status || 1)
  }
}

// Electron >= 42 no longer downloads its prebuilt binary in its own
// postinstall; do it eagerly so scripts that read node_modules/electron/dist
// keep working without first requiring electron.
const electronInstallScript = require.resolve('electron/install.js')
let result = spawnSync(process.execPath, [electronInstallScript], options)

if (result.status !== 0) {
  process.exit(result.status || 1)
}

result = spawnSync(
  'git',
  ['submodule', 'update', '--recursive', '--init'],
  options
)

if (result.status !== 0) {
  process.exit(result.status || 1)
}

const compileScript = getNpmCommand(['run', 'compile:script'])
result = spawnSync(compileScript.executable, compileScript.args, options)

if (result.status !== 0) {
  console.error(result.error ?? 'Failed to compile build scripts')
  process.exit(result.status || 1)
}
