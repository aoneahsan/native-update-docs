---
sidebar_position: 3
title: Roll back a bad bundle
description: How to contain a bad OTA release and restore an affected device. Covers automatic rollback after failed starts, pausing delivery, and resetting to the app's original bundle.
keywords: [native-update rollback, ota rollback, capacitor revert bundle, native-update bad release, rollout percentage rollback]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# How-to: Roll back a bad bundle

You shipped 1.4.0 and devices are reporting failed starts. First stop new offers, then choose how to restore affected devices. These actions have different effects: changing the rollout on the server does not replace a bundle already running on a device.

## Layer 1 — Automatic crash rollback (already working)

If the bad bundle prevents your app from booting at all, the SDK rolls back on its own. The mechanism:

`NativeUpdate.notifyAppReady()` is the app's "the new bundle works" signal. Your app calls it after a successful render. If two cold starts with the new bundle end without that call, the SDK treats the bundle as failed and restores the previous verified bundle or the one shipped in the app. There is no timer, so a slow boot is not treated as a failure.

You did not have to do anything to get this — it is on by default. Verify the bundle was rolled back:

```ts
import { NativeUpdate } from 'native-update';

// After the rollback launch, use active.version in your recovery UI.
const active = await NativeUpdate.current();
```

Two unconfirmed cold starts trigger the rollback on the next launch.

If your app calls `notifyAppReady()` and crashes only later in the session, the automatic rollback does not kick in — the bundle is already marked verified. Use Layer 2 or 3 below.

## Layer 2 — Stop serving the bad bundle

Stopping delivery prevents any new device from picking up the bad bundle, while devices already on it stay on it until you ship a fixed version. Use this when the bad bundle works at boot but breaks something later (broken feature, regression, performance cliff).

### Option A — Set rollout to 0%

Open the dashboard → **Builds** → the affected release → **Stop delivery**. This sets its rollout to `0%`. You can also set the rollout slider to zero.

The backend no longer offers that build to devices checking for updates. Devices that already downloaded or installed it are unaffected. They need an explicit local reset, an automatic failed-start rollback, or a newer fixed release.

Use this when you need to stop additional devices receiving the release while you investigate.

### Option B — Pause the release

On the same release page, choose **Pause**. The build stays in the history with status `paused`.

The backend stops offering the paused release on subsequent update checks. Pausing cannot cancel a download already in progress or remove a bundle already on a device.

Do not try to publish 1.3.9 as an update for a device already on 1.4.0. The update endpoint refuses downgrades. Publish the corrected code as a newer version instead.

## Layer 3 — Restore an affected device

Use `reset()` to return one affected device to the bundle shipped in its App Store or Play Store binary. This is useful when a release renders successfully but breaks a particular workflow or device group:

```ts
import { NativeUpdate } from 'native-update';

async function restoreBundledVersion() {
  await NativeUpdate.reset();
  await NativeUpdate.reload();
}
```

Offer this in a recovery screen or a controlled support flow, with a clear message that the app will reload. If you need an earlier verified OTA bundle instead of the binary's bundle, select one already on the device with `list()` and `set()`.

## What gets recorded

Automatic failed-start rollbacks are reported to the hosted backend and counted on the release. A rollout change or a local `reset()` is a separate action; do not assume either increments that counter.

The hosted service records a rollback through `/api/v1/analytics/install` when the SDK reports `status: rollback`. Custom backends can implement the same contract; see [API Contract](/backend/api-contract).

## After the rollback

Once you have stopped the bleeding, fix the bug in code, bump the version, and ship the fix as a normal release:

```bash
# Assume 1.4.0 was bad and you rolled back to 1.3.9.
# Fix the bug, then:
yarn build
npx native-update bundle create ./dist --version 1.4.1 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.1-*.zip --key ./keys/private-*.pem
# Upload 1.4.1 via the dashboard. Devices on 1.3.9 update to 1.4.1.
```

Keep the bad 1.4.0 build paused or at 0% rollout so the release history remains available for investigation.

## What rollback does NOT do

**Roll back native code.** OTA rollback only swaps the JS / CSS / asset bundle. If 1.4.0 included a `min_native_version` bump to a new app-store binary, rolling back to 1.3.9 does not revert the device's app-store binary. For native-code regressions, you ship a new app-store release; OTA cannot help.

**Reach offline devices.** A device that is offline cannot receive a newer fixed release. Changing a server rollout also does not remove a bundle already running on a device.

**Undo damage already done.** If 1.4.0 wrote bad data to the backend before crashing, rolling back the bundle does not undo the writes. Pair OTA rollback with whatever data-cleanup your specific incident requires.

## Verification

After setting the rollout to 0% or pausing the release:

```bash
curl https://your-backend.example.com/api/v1/updates/check \
  -H "X-API-Key: <test-key>" \
  -H "X-Device-ID: rollback-test-device" \
  -H "X-Current-Version: 1.3.9" \
  -H "X-Platform: android"
# → {"available":false,"message":"..."} -- the bad build is no longer served
```

If a device on 1.3.9 still sees 1.4.0 offered, inspect the release's current status and rollout percentage in the dashboard, then check the backend response again.

## Related

- [SDK Reference → Live Update → Methods → reset](/reference/sdk/live-update/methods#reset) — restore the bundle shipped in the app.
- [Set an update floor](./set-an-update-floor.md)
- [Manage release channels](./manage-channels.md) — channels let you stop delivery to one cohort without affecting others.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
