---
sidebar_position: 2
title: init — Scaffold native-update config
description: native-update init scaffolds a native-update.config.js file by prompting for app ID, server URL, app API key, and default channel. Optional --example flag writes a working integration snippet.
keywords: [native-update init, capacitor ota config, native-update.config.js, native-update setup]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `init` — Scaffold native-update config

**`native-update init` is an interactive bootstrap command. It asks four questions, writes a `native-update.config.js` file, and (with `--example`) drops a ready-to-import integration snippet next to it.** Run it once per project, right after installing the plugin.

## Synopsis

```bash
npx native-update init [options]
```

## Flags

| Flag | Default | Description |
|---|---|---|
| `--example` | `false` | Also create `native-update-example.js` with a working check, download and stage sequence. |
| `--backend <type>` | `custom` | Hint for the "Next steps" prompt at the end. Use `custom`, `express`, `firebase` or `vercel`. When not `custom`, the CLI suggests running `backend create <type>` next. |
| `-h, --help` | — | Print help and exit. |

## Interactive prompts

The command always prompts for these four values — there is no non-interactive mode today. Use `--example` to also write a starter integration file.

| Prompt | Type | Validation / default | Notes |
|---|---|---|---|
| **App ID** | text | Required, non-empty | Use the hosted app's `app_id` UUID from the dashboard, such as `550e8400-e29b-41d4-a716-446655440000`. Lands in `config.appId`. The CLI checks only that it is non-empty; an incorrect ID fails when the app checks for updates. |
| **Update server URL** | text | Defaults to `https://nativeupdatebe.aoneahsan.com/api` | Lands in `config.serverUrl`. Use your own HTTPS backend if self-hosting. |
| **App API key** | text | Required, non-empty | Lands in `config.apiKey`. Copy the app's key from the dashboard and restrict it to your client. |
| **Default update channel** | select | `production` / `staging` / `development` | Lands in `config.channel`. The channel the device will sync against by default. |

## Examples

### Basic initialisation

```bash
npx native-update init
```

You will be prompted for the four values above, and the command will write `./native-update.config.js`. If a config file already exists, the CLI prompts before overwriting — pass `--example` here too if you want the integration snippet alongside the rewritten config.

### Initialise with the example integration

```bash
npx native-update init --example
```

Writes both `native-update.config.js` and `native-update-example.js`. The example file shows the canonical sequence: initialize → confirm the current boot → check → download → stage for the next cold start.

### Initialise targeting an Express backend

```bash
npx native-update init --backend express --example
```

Identical to `init --example` except the "Next steps" hint at the end suggests running `npx native-update backend create express`. `--backend` only changes the hint; it does not generate the backend itself.

## What the config file looks like

A successful `init` run writes `native-update.config.js` like this (values substituted from your prompt answers):

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

The `publicKey` field is intentionally left as a placeholder — you fill it in after running `keys generate`.

## Common errors

| Error | Cause | Fix |
|---|---|---|
| `Initialization cancelled.` | You answered `No` when prompted to overwrite an existing `native-update.config.js`. | Re-run `init` and answer `Yes`, or delete the existing file first. |
| `Initialization failed: <message>` | Filesystem write failed (permission denied, read-only mount, disk full). | Run from a writable directory. Check `ls -l` on the current working directory. |

## What to do next

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

If you passed `--backend express` (or `firebase` / `vercel`), the CLI will also suggest running `npx native-update backend create <type>` — see the [backend create](./backend-create) page first, since the scaffolds are starting points, not production-ready services.

## Notes and limitations

- `init` is **interactive only** today. There is no `--app-id` / `--server-url` / `--channel` flag — automation pipelines should write `native-update.config.js` directly rather than scripting around the prompts.
- The generated config uses ESM (`export default { … }`). If your project is CommonJS, convert the export accordingly or move the file under a `"type": "module"` package.
- `init` does **not** edit `AndroidManifest.xml`, `Info.plist`, or `capacitor.config.ts`. Platform setup is documented in the Platform Guides.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
