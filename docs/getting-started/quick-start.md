---
sidebar_position: 2
title: Quick Start
description: "Ship your first OTA update with native-update in five minutes: install the plugin, configure it, sync the native projects and listen for download progress."
keywords: [native-update quick start, capacitor OTA quick start, first OTA update, capacitor live update tutorial]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Quick Start

This walkthrough wires the SDK end-to-end against the hosted service or another HTTPS backend that implements the current update contract. By the end, your Capacitor app will check for updates, download a bundle, verify its signature, and apply it.

:::info Prerequisites
You have completed [Installation](./installation.md). You have a working Capacitor 9 project that runs on at least one device or simulator.
:::

## What we are building

```mermaid
sequenceDiagram
    participant App as Your Capacitor app
    participant SDK as native-update SDK
    participant Server as Update server
    Note over App,SDK: App boot
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: verify checksum + signature
    SDK->>App: emit 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() after the new bundle boots
```

## Step 1 — Configure the plugin (`~30 sec`)

Add this to your app's entry file (`src/main.ts`, `src/main.tsx`, `App.vue`, or wherever you boot your app):

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id issued by the backend
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

Call `initialize()` once at boot. Configuration is locked afterward; call `reset()` before initializing again with different values.

:::tip No server yet?
For the hosted [Native Update service](https://nativeupdate.aoneahsan.com), set `serverUrl` to `https://nativeupdatebe.aoneahsan.com/api`. The SDK appends `/v1/updates/check`. For a self-hosted backend, use its HTTPS API URL. `setUpdateUrl()` is intentionally a deprecated no-op; choose the server during initialization.
:::

## Step 2 — Notify the SDK that boot succeeded (`~30 sec`)

After your app's first meaningful render (router resolved, splash screen dismissed, etc.) tell the SDK that the current bundle is healthy. Without confirmation, repeated failed cold starts can trigger an automatic rollback.

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Step 3 — Check, download and listen (`~1 min`)

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## Step 4 — Apply the update (`~30 sec`)

Choose when to apply a downloaded bundle based on your app's flow:

| Strategy | When the new bundle takes effect | Best for |
|---|---|---|
| **Apply now** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | The app switches to the verified bundle now. | A safe moment when the user has no unsaved work. |
| **Stage for next start** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | The verified bundle loads on the next cold start. | Tasks that must finish without a reload. |

The example in step 3 applies now. To stage instead, replace its `applyUpdate()` call with `set({ ...bundle, applyOn: 'next-start' })`. Call `notifyAppReady()` after the new bundle boots.

## Step 5 — Build a bundle and publish it (`~3 min`)

This step assumes you already have a built web app (`dist/`, `build/`, `www/`, etc.). Before the hosted `deploy` command, create a management access token in the dashboard and provide it as `NATIVE_UPDATE_TOKEN` in your shell or CI secret store. This is separate from the app API key used by devices.

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

The full command list is in the [CLI reference](/reference/cli/overview).

## Verify it worked

1. Bump your bundle's `version` in step 5 above (e.g. from `1.0.0` to `1.0.1`).
2. Re-launch your app.
3. Run `installAvailableUpdate()` and watch for the download progress logs from step 3.
4. After `notifyAppReady()` fires on the new bundle, the new version is permanent.

If something does not work, check **[Common errors](#common-errors)** below before opening an issue.

---

## Common errors

| Error code | What it means | Fix |
|---|---|---|
| `NETWORK_ERROR` | Could not reach `serverUrl`. | Check `serverUrl` is reachable from the device / simulator (App Transport Security on iOS blocks plain HTTP). |
| `VERIFICATION_ERROR` | Checksum mismatch. | The bundle was modified after signing. Re-sign and re-upload. |
| `SIGNATURE_ERROR` | Public key did not verify the signature. | Confirm the public key in `initialize()` matches the private key used by `bundle sign`. |
| `QUOTA_EXCEEDED` | Local cache full. | Call `NativeUpdate.delete()` to clear old bundles. |
| `PERMISSION_DENIED` | Could not write to the app's filesystem. | Capacitor's `@capacitor/filesystem` plugin is required at runtime — it ships as a Capacitor core dep. |

Every error code, with the exception classes that map to it, is in the [error code reference](/reference/sdk/security/error-codes).

---

## What you have now

After the above, your app:

- Checks for an update when `installAvailableUpdate()` runs
- Downloads in the foreground flow shown above without blocking the UI
- Verifies bundles cryptographically before applying them
- Rolls back automatically if a bundle crashes before `notifyAppReady()` fires
- Emits events you can wire to a "Restart now to apply update" UI

What this Quick Start did not cover (but the full docs do):

- **Channel management** — `production` vs `staging` vs `beta` vs custom channels ([how-to](/how-to/manage-channels))
- **Background checks** — OS-scheduled availability checks while the app is closed; the current workers do not download or install a bundle ([reference](/reference/sdk/background-update/overview))
- **In-app store update prompts** — pushing users to the App Store / Play Store ([reference](/reference/sdk/app-update/overview))
- **In-app review prompts** — showing the native rating sheet at the right moment ([reference](/reference/sdk/app-review/overview))
- **Production backend** — the hosted service or your own server ([Backend overview](/backend/overview))

To see it all working, run the [sample projects](https://github.com/aoneahsan/native-update-examples): a Capacitor app and the Express server that serves its updates.

---

<div className="nu-author-card">
Built and maintained by the Native Update team. Questions? <a href="https://nativeupdate.aoneahsan.com/contact">Contact us</a>.
</div>
