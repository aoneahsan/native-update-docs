---
sidebar_position: 1
title: CLI — Overview
description: The native-update CLI ships with the npm package and provides project bootstrap, key-pair generation, bundle creation, signing, verification, a local dev server, deployment monitoring, and a self-hosted update server. Read this first.
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — Overview

**The `native-update` CLI is a Node.js command-line tool bundled with the plugin's npm package. It scaffolds configuration, generates signing keys, packages web output, signs and verifies bundles, deploys releases to the hosted backend, serves bundles locally for inspection, reads a backend's deployment stats, and writes a self-hosted update server.** The SDK runs on the device; the CLI runs on your machine and in CI.

You do not need a global install. The CLI ships in the `native-update` package's `bin` entry, so `npx native-update <command>` works as soon as `native-update` is listed in your project's `package.json`.

## When to use the CLI

| You want to… | Command | Notes |
|---|---|---|
| Scaffold a `native-update.config.js` file with prompts | [`init`](./init.md) | Interactive — asks for app ID, server URL, app API key, and channel |
| Generate an RSA keypair for bundle signing | [`keys generate`](./keys-generate.md) | Writes timestamped `private-*.pem` + `public-*.pem` |
| Package `./dist` or `./www` into a signed-ready ZIP + metadata JSON | [`bundle create`](./bundle-create.md) | SHA-256 checksum, version + channel + arbitrary metadata |
| Sign a bundle with a private key | [`bundle sign`](./bundle-sign.md) | RSA-SHA256, emits a `.sig` JSON sidecar |
| Verify a signature with a public key (CI safety net) | [`bundle verify`](./bundle-verify.md) | Exits 1 if signature is invalid |
| Upload and publish a signed bundle to the hosted backend | [`deploy`](./deploy.md) | Supports rollout percentage and waiting for processing |
| Run a small Express server that serves generated bundles locally | [`server start`](./server-start.md) | For inspecting files and metadata; it is not a v5 device update backend |
| Read deployment stats once from a backend that serves `/api/stats` | [`monitor`](./monitor.md) | One read, then exit |
| Write a self-hosted Express update server for your own HTTPS host | [`backend create`](./backend-create.md) | One app, one device key, bundles on disk |

## Installing the CLI

The CLI is part of the `native-update` npm package. You have three options:

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` prints the installed package version.

## Global help

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

The CLI also accepts `-V` / `--version` to print the package version it shipped with.

## Quick-start workflow

The four most common commands you will run in a real project, in order:

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

After step 2, run [`npx native-update deploy`](./deploy.md) for the hosted backend, or upload the signed ZIP and `.sig` sidecar through your own backend's release flow. The device-side SDK takes over after publishing.

## Exit codes

Every CLI command follows the same exit-code contract — safe to wire into shell scripts and CI:

| Exit code | Meaning |
|---|---|
| `0` | Success. |
| `1` | A handled error — invalid argument, missing file, JSON parse failure, signature mismatch, server unreachable, etc. The CLI prints a red error message to `stderr` before exiting. |

The CLI never throws to a stack trace in production paths — every error path catches and emits a human-readable message before `process.exit(1)`. If you see a Node stack trace, that is a bug worth filing.

## Output conventions

- **Status lines** are printed with a coloured emoji prefix: `🔨` create, `🔏` sign, `🔍` verify, `🔑` keys, `🚀` server/init, `📊` monitor.
- **Success** ends with a green `✅` line, often followed by a "Next steps" hint.
- **Failure** ends with a red `❌` line written to `stderr`. Pipe-friendly: `<cmd> 2>error.log` will capture errors only.
- **Long-running:** `server start` prints a header, then keeps running until you stop it with `Ctrl+C`. `monitor` reads once and exits.

## Where bundles, keys, and configs land by default

| Artifact | Default location | Override flag |
|---|---|---|
| Generated config file | `./native-update.config.js` | (not configurable) |
| Example integration file | `./native-update-example.js` (only with `--example`) | (not configurable) |
| Signing keys (`private-<ts>.pem`, `public-<ts>.pem`) | `./keys/` | `keys generate --output <dir>` |
| Bundle ZIP + metadata JSON | `./update-bundles/` | `bundle create --output <dir>` |
| Signed bundle copy + `.sig` sidecar | Alongside the input bundle | `bundle sign --output <path>` |
| Self-hosted update server | `./native-update-backend/` | `backend create express --output <dir>` |

You can rename or move any of these — the device-side SDK does not care where the bundle lived on your build machine, only what URL serves it.

## What the CLI does NOT do

This is the most-asked support question, so it lives in the overview:

- **The `deploy` command uploads to the hosted backend.** It accepts a bundle and optional signature, then creates the release. The separate `bundle create`, `sign`, and `verify` commands work locally.
- **It does not call the device-side SDK.** Methods like `NativeUpdate.checkForUpdate()` only exist on a real device or browser; the CLI runs on Node.
- **It does not edit your `AndroidManifest.xml` or `Info.plist`.** Platform setup is in the [platform guides](/platforms/android) — `init` only writes the JS-side config.
- **`backend create` does not build a multi-app service.** Its server answers the update check for one app with one device key, from one process; accounts, rollout percentages and delta patches belong to the hosted service. See the [`backend create`](./backend-create.md) page.

## FAQ

### Do I need the CLI installed globally?

No. `npx native-update` resolves the CLI from your project's `node_modules` once `native-update` is a dependency. Globally installing it is fine but offers no functional benefit and risks version drift between projects.

### Can I run two of these in parallel?

Yes for the read-only ones (`bundle verify`, `monitor`). No for ones that write to the same output directory at the same time (`bundle create`, `keys generate`) — they share filename-by-timestamp naming, which collides on millisecond ties.

### Will the CLI ever phone home?

The CLI has no telemetry, analytics, or automatic update check. Network calls are made by commands you explicitly run: `deploy` uploads to the configured hosted API and `monitor --server <url>` reads the URL you provide once. `bundle create` does no network I/O.

### What Node version do I need?

Node 24.16 or higher, matching the plugin's `engines.node` field. The CLI uses ESM and `fetch`.

### Where is the source code?

The CLI lives in the `cli/` directory of the [`native-update` repository](https://www.npmjs.com/package/native-update). Each command is a single `cli/commands/*.js` file plus a `commander`-based dispatcher in `cli/index.js`.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
