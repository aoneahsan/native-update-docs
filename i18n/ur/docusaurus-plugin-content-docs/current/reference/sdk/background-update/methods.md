---
sidebar_position: 2
title: "Background Update — Methods"
description: "native-update Background Update API کے آٹھ methods: enable، disable، status، schedule، trigger، notification ترتیب اور اجازت۔"
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update background methods]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Methods

Background Update interface کے تمام public methods۔ Signatures، پلگ اِن ریپوزٹری کے `src/definitions.ts` سے ہیں۔

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

تمام methods `Promise<T>` دیتے ہیں۔ Rejection سنبھالیں اور error code سے پہلے اس کی شکل دیکھیں؛ native bridge اور web کی خرابیاں مختلف ہو سکتی ہیں۔ [Security Error Codes](../security/error-codes.md) دیکھیں۔

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

OS scheduler میں background task رجسٹر کرتا ہے۔ `config` محفوظ ہوتی ہے تاکہ ہر اگلے آغاز پر دوبارہ enable نہ کرنا پڑے۔ ایک ہی ترتیب دوسری بار دیں تو کچھ نہیں بدلتا؛ مختلف ترتیب دیں تو پرانا schedule بدل جاتا ہے۔

**Parameters:** تمام fields [`BackgroundUpdateConfig`](./config.md) میں ہیں۔

غلط config کو native platform مسترد کر سکتا ہے۔ WorkManager کی periodic work کا وقت قطعی نہیں اور کم از کم وقفہ ہے؛ چھوٹا وقفہ دینے پر بھی اس API کو `SCHEDULE_EXACT_ALARM` permission نہیں چاہیے۔

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip iOS task identifier
موجودہ iOS پلگ اِن `com.aoneahsan.nativeupdate.background` رجسٹر کرتا ہے۔ یہ مقررہ identifier، host app کے `BGTaskSchedulerPermittedIdentifiers` میں دیں؛ `taskIdentifier` config field اسے نہیں بدلتی۔
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

رجسٹر شدہ background task منسوخ کرتا ہے۔ دوبارہ چلانے کے لیے مکمل config کے ساتھ `enableBackgroundUpdates(config)` دیں۔

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

ایپ settings کے “پس منظر کی اپ ڈیٹس روکیں” control یا automated tests میں عارضی وقفے کے لیے استعمال کریں۔

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

رجسٹر شدہ task کے پچھلے اور اگلے وقت، کامیابی/ناکامی کے شمار اور آخری error کی معلومات دیتا ہے۔ Settings کے diagnostics screen میں مفید ہے۔

**نتیجہ:** [`BackgroundUpdateStatus`](#backgroundupdatestatus)۔

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| Field | Type | وضاحت |
|---|---|---|
| `enabled` | `boolean` | Task رجسٹر ہے یا نہیں۔ |
| `lastCheckTime` | `number?` | آخری check کا Unix ms، نتیجہ کچھ بھی ہو۔ |
| `nextCheckTime` | `number?` | اگلے *مقررہ* check کا Unix ms؛ OS پہلے یا بعد میں چلا سکتا ہے۔ |
| `lastUpdateTime` | `number?` | آخری check کا Unix ms جس میں update ملی؛ اس کا مطلب بنڈل لگنا نہیں۔ |
| `currentTaskId` | `string?` | چلتی task کی OS ID؛ صرف دورانِ عمل۔ |
| `isRunning` | `boolean` | check جاری ہو تو `true`۔ |
| `checkCount` | `number` | پہلی enable کے بعد تمام background checks۔ |
| `failureCount` | `number` | ناکام checks کا شمار۔ |
| `lastError` | `UpdateError?` | آخری خرابی، اگر ہو۔ |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

باقی config دوبارہ دیے بغیر background task کا وقفہ بدلتا ہے؛ گویا وہی config نئے `checkInterval` کے ساتھ enable کی گئی۔

| Parameter | Type | وضاحت |
|---|---|---|
| `interval` | `number` | مطلوبہ وقفہ **milliseconds** میں؛ OS بڑھا سکتا ہے۔ |

Native implementation task دوبارہ schedule کرتی ہے؛ پہلے enable کال لازم نہیں۔

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

فوری دستیابی چیک کی درخواست کرتا ہے۔ Android پر one-time WorkManager job قطار میں ڈال کر check ختم ہونے **سے پہلے** promise مکمل ہوتا ہے؛ نتیجے کے لیے worker logs یا بعد کی notification دیکھیں۔ iOS پر check کا انتظار کرکے نتیجہ دیتا ہے۔ Android promise کو مکمل check نہ سمجھیں۔

**نتیجہ:** [`BackgroundCheckResult`](#backgroundcheckresult)۔

**خرابیاں:** `NETWORK_ERROR`، `NOT_CONFIGURED`۔

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

دونوں پلیٹ فارم پر فوری نتیجہ دینے والے foreground “ابھی چیک کریں” بٹن میں واضح `checkForUpdate()` کال کریں۔

### `BackgroundCheckResult` {#backgroundcheckresult}

| Field | Type | وضاحت |
|---|---|---|
| `success` | `boolean` | check بغیر خرابی مکمل ہو تو `true`۔ |
| `updatesFound` | `boolean` | دی گئی `updateTypes` میں سے کسی میں update ملی ہو تو `true`۔ |
| `appUpdate` | `AppUpdateInfo?` | `APP_UPDATE` منتخب ہو تو اسٹور update معلومات۔ |
| `liveUpdate` | `LatestVersion?` | `LIVE_UPDATE` منتخب ہو تو Live Update معلومات۔ |
| `notificationSent` | `boolean` | اس check پر system notification شائع ہو تو `true`۔ |
| `error` | `UpdateError?` | `success`، `false` ہو تو خرابی۔ |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

Background task دوبارہ شروع کیے بغیر notification ترتیب بدلتا ہے۔ صارف settings میں پسند بدلے تو استعمال کریں۔ ہر field کے لیے [`NotificationPreferences`](./config.md#notificationpreferences) دیکھیں۔

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

موجودہ notification permission بتاتا ہے؛ صارف کو prompt نہیں دکھاتا۔

**نتیجہ:** [`NotificationPermissionStatus`](#notificationpermissionstatus)۔

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| Field | Type | وضاحت |
|---|---|---|
| `granted` | `boolean` | صارف نے اجازت دی ہو تو `true`۔ |
| `canRequest` | `boolean` | OS دوبارہ prompt کی اجازت دے تو `true`؛ مستقل انکار یا iOS حد کے بعد `false`۔ |
| `shouldShowRationale` | `boolean?` | صرف Android؛ ایک انکار کے بعد “Don't ask again” نہ ہو تو `true`۔ دوبارہ prompt سے پہلے وجہ سمجھائیں۔ |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

Notification permission مانگتا ہے۔ Android 13+ پر `POST_NOTIFICATIONS` کی system sheet؛ پرانے Android پر تنصیب کے وقت اجازت ملتی ہے، اس لیے prompt کے بغیر `true`۔ iOS پر `UNUserNotificationCenter.requestAuthorization`۔

**نتیجہ:** اجازت ہو تو `true`، ورنہ `false`۔

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Degrade gracefully — disable notifications in the background config:
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning دوبارہ prompt سے پہلے وجہ دکھائیں
دونوں stores فوری دوبارہ درخواست پسند نہیں کرتے۔ `getNotificationPermissions()` سے `shouldShowRationale` دیکھیں اور صارف کو ضرورت بتا کر کال کریں۔
:::

---

<div className="nu-author-card">
Methods کا حوالہ <strong>2026-05-11</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
