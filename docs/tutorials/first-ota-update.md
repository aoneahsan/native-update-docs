---
sidebar_position: 1
title: Your first OTA update
description: "Publish a signed web bundle to a test channel, then check for it, download it, apply it and confirm it on a Capacitor 9 device, one step at a time."
keywords: [native-update tutorial, Capacitor 9 OTA, first live update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Your first OTA update

This tutorial publishes one web change over the air to a test build. You need a working Capacitor 9 app, an Android or iOS test device, and an account on the [hosted Native Update service](https://nativeupdate.aoneahsan.com). The update server must use HTTPS. Keep this first run on a test channel so you can verify the entire path before releasing to users.

## 1. Prepare the app and signing key

Install the plugin and sync the native project:

```bash
yarn add native-update
npx cap sync
```

Generate an RSA keypair outside the repository. The private key signs bundles; the app receives only the public key:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Create an app in the hosted dashboard and copy its backend-issued **app ID UUID** and **app API key** for device checks. The native package identifier in `capacitor.config.ts` is separate. Create a **management access token** for CLI deployment; expose it to the CLI as `NATIVE_UPDATE_TOKEN` through your shell or secret store. Do not commit the private key.

## 2. Initialize once at app boot

Pass flat `PluginInitConfig` fields. The hosted server URL includes `/api`; the SDK appends `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // hosted dashboard app_id
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Supply the PEM text for `VITE_NATIVE_UPDATE_PUBLIC_KEY` in your build environment. The app API key is app-bound and should be restricted to your allowed origins or app identities in the dashboard. See [Restrict an API key](/how-to/restrict-api-keys).

Call `notifyAppReady()` after the app has rendered successfully. A newly applied bundle must confirm a healthy boot; repeated unconfirmed cold starts can trigger rollback.

## 3. Build, sign, verify, and deploy

Build your web app, then run the CLI from the app project:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

The management token authorizes `deploy`; the app API key authorizes device checks. A successful local signature check proves the keys match the archive, but a device test is still required.

## 4. Exercise the device path

Install the test binary with the `test` channel. At a safe point in your app's UI, run this explicit foreground flow:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

On the new bundle's first successful render, call `NativeUpdate.notifyAppReady()`. Check the visible app version and the hosted dashboard's install record. On Android, inspect `adb logcat`; on iOS, inspect the Xcode device logs. `sync()` only checks availability on native platforms and does not replace the download and apply calls above.

If no update is offered, verify the app ID, channel, API key restriction, native version gate, and that the bundle version is newer than the installed version. If verification fails, confirm the binary's public key matches the private key used by `bundle sign`. Keep the test channel separate from production while resolving the mismatch.

## Next steps

- [Quick start](/getting-started/quick-start) for event listeners and apply timing.
- [Test bundles before release](/how-to/test-bundles-locally) for negative and rollback checks.
- [Live Update methods](/reference/sdk/live-update/methods) for method signatures.

## Maintained by

The [Native Update team](/about) maintains this tutorial.
