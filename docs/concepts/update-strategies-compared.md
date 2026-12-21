---
sidebar_position: 3
title: Choosing when to apply an update
description: "Compare the immediate and next-start installation flows for Native Update bundles, when each one suits a release, and what background checks can do."
keywords: [native-update update timing, capacitor OTA next start, applyUpdate, downloadUpdate, background update checks]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Choosing when to apply an update

Native Update separates checking, downloading, and applying a bundle. On Android and iOS, `sync()` checks for an available release; it does not download or apply it. Your app chooses the moment to install after `checkForUpdate()` returns an available update.

## Two supported installation flows

| Flow | SDK calls after an available update | What the person sees |
|---|---|---|
| Apply now | `downloadUpdate()` then `applyUpdate(bundle.bundleId)` | The WebView reloads with the new bundle. Current in-memory state is lost. |
| Apply on next start | `downloadUpdate()` then `set({ ...bundle, applyOn: 'next-start' })` | The current session continues; the new bundle loads on the next cold start. |

For most apps, next start is the calmer choice. Show progress while downloading and make the restart expectation clear. For a user-initiated “Update now” action or an urgent fix, apply immediately after the download and verification complete. Save any work that would be lost on reload.

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

To apply the downloaded bundle in the current session, replace the `set()` call with `await NativeUpdate.applyUpdate(bundle.bundleId)` after showing the person what will happen.

## What `updateStrategy` does

The configuration type includes `updateStrategy`, and older examples may suggest values such as `on-app-resume` or `manual`. These are not a cross-platform automatic installation policy in the current Android and iOS `sync()` implementations. Do not rely on `updateStrategy` to download, stage, or apply a release. Use the explicit calls above, and test the chosen timing in your app.

## Background checks

`enableBackgroundUpdates()` schedules update checks within OS limits. Current Android and iOS background workers report availability; they do not pre-download a Live Update bundle, even when `autoInstall` is configured. A foreground check at app start or resume is still useful, followed by the app's download and apply decision.

## A practical choice

1. Call `checkForUpdate()` at launch or resume.
2. If a release is available, show the appropriate update prompt or progress state.
3. Download with `downloadUpdate()`.
4. Use `set({ ...bundle, applyOn: 'next-start' })` for a later switch, or `applyUpdate()` for an expected immediate reload.
5. Call `notifyAppReady()` after the updated app renders successfully so failed-start rollback can distinguish a healthy launch from a crash.

See [How OTA updates work](./how-ota-updates-work.md), [Live Update methods](/reference/sdk/live-update/methods), and [Background Update overview](/reference/sdk/background-update/overview) for the full lifecycle.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
