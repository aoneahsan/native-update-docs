---
sidebar_position: 1
title: Background Update — Overview
description: The Background Update API runs scheduled availability checks while your Capacitor app is closed, with optional notifications when an update is found.
keywords: [native-update background update, capacitor background updates, WorkManager, BGTaskScheduler, silent updates, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Overview

**The Background Update API of `native-update` runs availability checks while your Capacitor app is in the background or closed, using Android `WorkManager` and iOS `BGTaskScheduler`, with optional notifications when an update is found.** It composes [Live Update](../live-update/overview.md) and [App Update](../app-update/overview.md) into a scheduled job subject to network, battery, and OS constraints.

This page is the mental model. Follow the linked pages for the full reference:

- [Methods](./methods.md) — all 8 methods with TypeScript signatures
- [Config](./config.md) — `BackgroundUpdateConfig` and `NotificationPreferences` field-by-field
- [Events](./events.md) — `backgroundUpdateProgress`, `backgroundUpdateNotification`

## When to use Background Update

| You want to… | Background Update fits? | Notes |
|---|---|---|
| Check for updates on a schedule even when the app is closed | ✅ Yes | The textbook use case. WorkManager / BGTaskScheduler handle the OS scheduling. |
| Check for updates over Wi-Fi before the user opens the app | Android only | Set `requireWifi: true` on Android; iOS does not enforce this setting. Download and apply in a foreground flow. |
| Notify the user with a native push-style notification when an update is ready | ✅ Yes | Configure `notificationPreferences`; request `POST_NOTIFICATIONS` on Android 13+. |
| Run a check every 30 seconds | ❌ No | Both OSes coalesce background tasks. Minimum effective interval is ~15 minutes on Android, ~hours on iOS — the OS decides. |
| Guarantee an update lands by a specific time | ❌ No | Background scheduling is best-effort. Use [`checkForUpdate()`](../live-update/methods.md#checkforupdate) on app launch as a backstop. |

## Platform behaviour matrix

| Aspect | Android | iOS | Web |
|---|---|---|---|
| Underlying primitive | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | No scheduler in the exported web plugin; `scheduleBackgroundCheck()` rejects |
| Minimum effective interval | 15 minutes | OS decides; no guaranteed cadence | Scheduled checks unsupported |
| Wi-Fi gating | `NetworkType.UNMETERED` when `requireWifi: true` | Current scheduler does not enforce `requireWifi` | Cannot detect connection metering reliably |
| Battery gating | `requiresBatteryNotLow` constraint | OS only schedules during opportunistic windows | N/A |
| Survives app force-stop | No; Android stops the app's scheduled work until it is opened again | No; iOS pauses background tasks for force-quit apps | No |
| Notification permission | `POST_NOTIFICATIONS` (Android 13+) required | iOS notification permission required | Scheduled notifications unsupported |

The numbers above are intentional ranges, not specs — both stores deliberately leave themselves room to back off background work when the device is constrained. Treat your `checkInterval` as a request, not a guarantee.

## What a background check does

When the OS fires the scheduled task, the SDK runs this sequence:

```mermaid
flowchart TD
    A[OS fires scheduled task] --> B{Network OK?}
    B -- No --> Z[Skip — re-schedule]
    B -- Yes --> C{Battery OK?}
    C -- No --> Z
    C -- Yes --> D[Check available updates<br/>per updateTypes]
    D --> E{Update found?}
    E -- No --> F[Update lastCheckTime, exit]
    E -- Yes --> G[Emit background update result<br/>and notification if configured]
    G --> H[App decides when to download<br/>and apply in the foreground]
```

What the OS gates control:

- **`requireWifi`** maps to `NetworkType.UNMETERED` on Android. The current iOS scheduler does not enforce this setting.
- **`minimumBatteryLevel`** is accepted in the config but not enforced by the current native workers.
- **`respectBatteryOptimization`** currently controls Android WorkManager's `requiresBatteryNotLow` constraint. Setting it to `false` removes that constraint; this API does not request battery-optimization exemption permission.

## What every Background Update flow needs

1. **An entry-point call to `enableBackgroundUpdates()`** at app boot. The SDK persists the config; you only call this once per `appId`.
2. **Realistic interval expectations.** `checkInterval` is in milliseconds. Even with `checkInterval: 900_000` (15 min), Android may run later; iOS may run hours later.
3. **A foreground backstop.** Call [`checkForUpdate()`](../live-update/methods.md#checkforupdate) on app resume or launch, then explicitly download and apply when appropriate. This catches users whose background checks have not run recently.
4. **Notification permission handling.** Call [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) before relying on native notifications, and degrade gracefully if denied.

## Sample wiring

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## Frequently asked questions

### How often does the background task actually run?

Neither platform guarantees a fixed interval. Android may delay WorkManager because of Doze, battery state, network constraints, and app usage. iOS chooses opportunistic BGTaskScheduler windows and may skip runs entirely. Treat `checkInterval` as a scheduling request and check again when the app opens.

### Can I run an immediate background check?

Call [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) to request a check. On Android, it enqueues a one-time WorkManager job and returns before the result is known. On iOS, the call awaits the check. For a foreground "Check for updates" button that needs an immediate result on both platforms, call [`checkForUpdate()`](../live-update/methods.md#checkforupdate) directly.

### Do I need notification permission?

Only if you set `notificationPreferences` and want native notifications. The check itself runs without notification permission. On Android 13+ you must request `POST_NOTIFICATIONS` at runtime; on older Android versions the permission is granted at install time. iOS always requires runtime permission.

### Will background updates drain the battery?

Both OSes throttle background tasks. Android can require an unmetered connection with `requireWifi` and uses a battery-not-low constraint by default. The current native workers check availability and do not download bundles in the background.

### What happens if the user force-quits my app?

On iOS, force-quit pauses background scheduling until the user opens the app again. Android's **Force stop** action also prevents scheduled WorkManager jobs from running until the app is opened. Ordinary removal from the recent-apps list is a different action and does not necessarily stop WorkManager.

### Can I do work other than update checks in this background task?

Not via this API. The plugin's background task is single-purpose: check for updates of the types in `updateTypes`. If you need general background work, use a Capacitor background plugin (`@capacitor/background-task`, `@capacitor-community/background-fetch`, or similar) and trigger update checks from inside that.

---

<div className="nu-author-card">
Reference pages by the Native Update team. Source of truth: <code>src/definitions.ts</code> in the plugin repo. Spot a discrepancy? <a href="https://nativeupdate.aoneahsan.com/contact">Tell us</a>.
</div>
