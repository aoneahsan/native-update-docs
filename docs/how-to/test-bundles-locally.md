---
sidebar_position: 6
title: Test OTA bundles before release
description: "Verify a signed native-update bundle on your machine, inspect its local metadata, then exercise check, download and apply against a test channel."
keywords: [native-update local testing, bundle verify, ota test channel, capacitor bundle testing]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Test OTA bundles before release

Use the CLI for a local signature check, then use a hosted test channel and an installed app to exercise the device flow. `native-update server start` is an inspection server: its `/api/latest` response is **not** the SDK's `/v1/updates/check` contract, so pointing `serverUrl` at it does not test OTA installation.

## 1. Verify the signed ZIP

Create and sign a bundle from the web build, then verify it with the public key configured in the app binary:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

A successful verify checks the archive signature against that public key. It does not prove the JavaScript runs, the server selects the right bundle, or a device can install it.

## 2. Inspect a local bundle directory

If you need to inspect the CLI's directory listing and metadata routes, run:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

Use `GET /health`, `GET /api/bundles`, `GET /api/latest?channel=test`, and `GET /bundles/<filename>` with a local HTTP client. This server does not implement the authenticated v5 update check or the signed, device-bound download flow. Keep it on localhost; do not use it as a device update backend.

## 3. Test the real device flow

Publish the signed bundle to a **test channel** on the hosted service or another backend implementing the current [API contract](/backend/api-contract). Install a test build configured with that channel, server URL, app ID, API key, and signing public key. Use HTTPS for the update server.

On the device, call the foreground methods in order:

1. `checkForUpdate()` and inspect whether the test bundle is available.
2. `downloadUpdate()` for the available bundle, then verify the downloaded result.
3. `applyUpdate()` with the selected downloaded bundle ID.
4. After the app renders the new bundle, call `notifyAppReady()` from the app's normal readiness point.

A native `sync()` call only checks availability. It does not download, stage, apply, or confirm a bundle. Test both a successful update and a rejected bundle with the wrong signature. Keep the rejected bundle off production channels.

For Android, inspect `adb logcat` and the app UI. For iOS, inspect device logs in Xcode. Confirm the running bundle version in the app after the apply/restart and verify the server's install record when available. Device testing is required for native apply and rollback behavior; a CLI signature check or web preview cannot prove it.

## Related

- [CLI `server start`](/reference/cli/server-start)
- [Your first OTA update](/tutorials/first-ota-update)
- [Live Update methods](/reference/sdk/live-update/methods)

## Maintained by

The [Native Update team](/about) maintains this guide.
