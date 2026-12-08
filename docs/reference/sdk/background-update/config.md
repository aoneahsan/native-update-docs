---
sidebar_position: 3
title: Background Update — Config
description: Field-by-field reference for BackgroundUpdateConfig and NotificationPreferences — options for scheduled availability checks and notifications.
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Config

`BackgroundUpdateConfig` is the configuration object passed to [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). `NotificationPreferences` controls notifications when a background check finds an available update.

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### Full type

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### Field reference

#### `enabled`

| | |
|---|---|
| Type | `boolean` |
| Required | **yes** |
| Default | — |

Master switch. Set `false` to register the config but keep the task disabled (useful for staged rollouts of background updates to a subset of users via a feature flag).

---

#### `checkInterval`

| | |
|---|---|
| Type | `number` (milliseconds) |
| Required | **yes** |
| Default | — |

Requested interval between checks. Both platforms treat this as a target — the OS decides actual cadence. Recommended values:

| Use case | Interval |
|---|---|
| More frequent checks | `3_600_000` (1 h) |
| Most apps | `21_600_000` (6 h) |
| Less frequent checks | `86_400_000` (24 h) |

Sub-15-minute intervals are silently coerced upward on Android (WorkManager hard floor); on iOS the OS may extend any interval.

---

#### `updateTypes`

| | |
|---|---|
| Type | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| Required | **yes** |
| Default | — |

Which feature areas to check during the background task. At least one entry required.

---

#### `autoInstall`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

This option is present in the configuration shape, but the current Android and iOS background workers only check for updates. They do not download or stage a Live Update bundle when `autoInstall` is `true`. Your app must download and apply the bundle in its foreground update flow after receiving the result.

App-store updates (Android in-app updates) are **never** auto-installed regardless of this flag, because Play requires a foreground UI prompt before applying.

---

#### `notificationPreferences`

| | |
|---|---|
| Type | [`NotificationPreferences`](#notificationpreferences) |
| Required | no |
| Default | `undefined` (no notifications) |

When set, the SDK can post a system notification when an update is found. A background check does not download or install the update. See the [field reference below](#notificationpreferences).

---

#### `respectBatteryOptimization`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `true` |

Android only. When `true`, the plugin sets WorkManager's `requiresBatteryNotLow` constraint. When `false`, that constraint is removed. WorkManager still controls when the task runs; this API does not request a battery-optimization exemption.

---

#### `allowMeteredConnection`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

This field is present in the config type, but the current Android worker chooses its network constraint from `requireWifi`; `allowMeteredConnection` does not override it. Set `requireWifi: true` for unmetered checks. With `requireWifi: false`, checks may use cellular. The worker does not download bundles.

---

#### `minimumBatteryLevel`

| | |
|---|---|
| Type | `number` (0–100) |
| Required | no |
| Default | `20` in the native config |

This value is accepted by the native configuration, but the current Android and iOS background workers do not compare battery percentage against it. Android uses WorkManager's `requiresBatteryNotLow` constraint when `respectBatteryOptimization` is true.

---

#### `requireWifi`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

Requires an unmetered connection for the check on Android. Maps to `NetworkType.UNMETERED`; `false` maps to `NetworkType.CONNECTED`. The current iOS scheduler does not enforce this setting. It is a constraint for availability checks, not a bundle download.

---

#### `maxRetries`

| | |
|---|---|
| Type | `number` |
| Required | no |
| Default | `3` |

Accepted in the config type, but not used by the current native schedulers. Android WorkManager has its own fixed exponential retry policy; iOS reschedules according to BGTaskScheduler.

---

#### `retryDelay`

| | |
|---|---|
| Type | `number` (milliseconds) |
| Required | no |
| Default | `5_000` (5 s) in the native config |

Accepted in the config type, but not used by the current native schedulers. Changing it does not alter Android WorkManager's fixed retry policy or iOS BGTaskScheduler timing.

---

#### `taskIdentifier`

| | |
|---|---|
| Type | `string` |
| Required | no |
| Default | iOS uses `com.aoneahsan.nativeupdate.background`; Android uses its own fixed work name |

This field is accepted but not used to choose the native task name in the current SDK. On iOS, add the plugin's fixed identifier, `com.aoneahsan.nativeupdate.background`, to `BGTaskSchedulerPermittedIdentifiers` in the host app's `Info.plist`.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| Member | Wire value | Behaviour |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | Background task calls `getAppUpdateInfo()` only. |
| `LIVE_UPDATE` | `'live_update'` | Background task checks whether a Live Update is available. |
| `BOTH` | `'both'` | Both — app update first, then live update. |

Pass as an array. `[BackgroundUpdateType.BOTH]` is shorthand for `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]`.

---

## `NotificationPreferences` {#notificationpreferences}

Configures the system notification posted by background checks. Pass under `BackgroundUpdateConfig.notificationPreferences` or update later via [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

### Full type

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### Field reference

| Field | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | `'Update available'` | Notification title. Localise via your i18n layer. |
| `description` | `string` | `'A new version is ready.'` | Notification body. |
| `iconName` | `string` | platform default | Android only — name of a drawable resource (`'ic_notification'`). iOS uses your app icon. |
| `soundEnabled` | `boolean` | `false` | Whether to play the notification sound. Default off because update notifications interrupting media playback is rude. |
| `vibrationEnabled` | `boolean` | `false` | Android only — whether to vibrate. |
| `showActions` | `boolean` | `true` | Whether to show "Update now / Later / Dismiss" action buttons. |
| `actionLabels` | `object` | English defaults | Per-action label overrides. Provide all three for full localisation. |
| `channelId` | `string` | `'native-update'` | Android notification channel ID. The SDK creates the channel on first notification. |
| `channelName` | `string` | `'App updates'` | Android notification channel name shown in system settings. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Android channel importance. iOS notifications use the system default. |

---

## `NotificationPriority` {#notificationpriority}

| Member | Wire value | Android importance | Behaviour |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | Silent, no badge, hidden from lock screen. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | Silent, badge in shade, no heads-up. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | Standard sound + heads-up briefly. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Heads-up notification, sound, and vibration. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (capped) | Same as HIGH on Android — `IMPORTANCE_MAX` was removed in Android 8+. |

iOS does not expose channel-level priority; iOS notifications always use the system-wide configuration the user picked.

---

## Recommended production config

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
Config reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-11</strong>. Documented by the Native Update team.
</div>
