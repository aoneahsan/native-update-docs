---
sidebar_position: 6
title: Error handling philosophy
description: "How native-update handles a failed update: it never applies an unverified bundle and never blocks the app's normal launch, whatever goes wrong."
keywords: [native-update error handling, ota signature failure, capacitor ota resilience]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Error handling philosophy

An update check can fail without making the installed app unusable. Treat OTA as an optional path during ordinary launch: keep the current bundle running, show a useful message if the user requested a check, and record enough detail to investigate.

## Refuse untrusted bundles

The SDK checks downloaded bundle integrity and signature before apply when signature enforcement is configured. A checksum mismatch or a signature that does not verify against the public key supplied at initialization must stop that update. Do not disable signature enforcement to make a release pass. Fix the signed artifact, the configured key, or the backend selection, then retry on a test channel.

The update server URL must be HTTPS. A development CLI inspection server on localhost does not implement the v5 device update contract and is not a substitute for a test backend.

## Handle each asynchronous step

The native `sync()` method checks availability; it does not download, stage, or apply a bundle. A complete foreground flow checks, downloads, applies the selected bundle, then calls `notifyAppReady()` after the new app renders. Handle a failure at each step. A check failure should leave the current app available. A download or signature failure must leave the current bundle active. Confirm the actual installed version before claiming success.

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // Continue showing the installed app.
}
```

`reportUpdateFailure` and `showAvailableUpdate` represent your app's own UI and reporting functions. Keep error details out of public UI when they may contain URLs or identifiers. Use the documented error codes where a method supplies them; native rejections and web errors are not guaranteed to have identical shapes. Do not assume every failure has a `code` property without checking it.

## Background checks are best effort

Android WorkManager and iOS BGTaskScheduler choose when scheduled checks run. The current native workers check availability and may post an update-available notification; they do not download or install a bundle. A closed app may not have a mounted JavaScript bridge, so do not rely on a JS event listener for a durable result. Recheck on launch or resume when your app needs a current answer.

## Confirm the running bundle

Call `notifyAppReady()` only after the app has rendered successfully from a newly applied bundle. If the app fails to launch, the native rollback path may return to a previous verified bundle. Exercise this behavior with a test binary and channel before relying on it in production. A green CLI signature verification alone does not prove device installation or rollback.

## Related

- [Live Update methods](/reference/sdk/live-update/methods)
- [Security error codes](/reference/sdk/security/error-codes)
- [Test bundles before release](/how-to/test-bundles-locally)

## Maintained by

The [Native Update team](/about) maintains this page.
