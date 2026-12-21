---
sidebar_position: 3
title: Web Platform Guide
description: "How Native Update behaves in a browser, what the web build of the plugin can and cannot do, and how a deployed web app picks up a new build of itself."
keywords: [native-update web, capacitor web, service worker updates, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Web Platform Guide

A browser uses the plugin's web implementation instead of the Android or iOS bridge. This keeps shared application code callable during web development and deployment, but the update path differs from native OTA.

## Update checks

On web, `getLatest()` checks the current service-worker registration for a waiting worker. `checkForUpdate()` reports that result in the usual availability shape. `sync()` asks the registration to update and, if a waiting worker exists, sends it `SKIP_WAITING` and returns `UPDATE_AVAILABLE`. It does not fetch or unpack a native bundle ZIP.

A web deployment is the source of new browser assets. A no-cache PWA worker can take over open tabs when the new build is ready; the application should refetch current data without a forced page reload. Register that worker in your web app's own startup flow. Do not poll for updates with `setInterval` or rely on `sync()` to install a native bundle in a browser.

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // The app's service worker handles takeover; refresh data as needed.
}
```

## Other browser methods

`current()`, `list()`, `set()`, and `delete()` maintain a browser-side bundle inventory for SDK compatibility. It is stored locally and does not replace the deployed web files. `notifyAppReady()` marks the current simulated bundle healthy. `reload()` reloads the browser page when the host app explicitly calls it.

`getAppUpdateInfo()` reports no app-store binary update on web. `performImmediateUpdate()`, `startFlexibleUpdate()`, and `completeFlexibleUpdate()` are unavailable there. `requestReview()` cannot show a native store sheet; its result reports `shown: false` and `displayed: false`. Use an app-specific store link if you need a web review route.

`configure({ config })` accepts the plugin's configuration shape. The update server URL, when used, must be HTTPS. Sensitive keys are not persisted across browser sessions; pass them on each initialization. `getSecurityInfo()` reports security settings, not a key fingerprint.

## Testing the right path

For web, build and serve the actual output, then verify the service worker and network response for a new deployment. For Android or iOS bundle download, signature verification, activation, and failed-start rollback, test on a native build. The local CLI `server start` command serves metadata for inspection; it is not a v5 device update backend.

See [Live Update methods](/reference/sdk/live-update/methods) and [Background Update overview](/reference/sdk/background-update/overview) for the platform contracts.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
