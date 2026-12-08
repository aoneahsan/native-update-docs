---
sidebar_position: 4
title: "App Update — Events"
description: "native-update App Update API کے سات events: payload، آنے کی صورت اور InstallStatus کی قدریں۔"
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update events]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Events

App Update lifecycle میں سات events آتے ہیں، سب Android کے Play Core update flow میں۔ iOS اور web پر `getAppUpdateInfo()` کے بعد `openAppStore()` والا سیدھا flow ہے؛ وہاں یہ events نہیں آتے۔

`addListener()` سے سنیں؛ ملنے والے handle کا `remove()` method ہے۔

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `appUpdateStateChanged`

چلتی flexible update کی تنصیب کا status بدلے تو آتا ہے۔

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | تنصیب کی نئی حالت۔ |
| `installErrorCode` | `number` | `status === FAILED` پر Play Core کا خام error code؛ [Google حوالہ](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode) دیکھیں۔ |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| Member | Wire value | مطلب |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | ابتدائی حالت؛ update flow نہیں چل رہا۔ |
| `PENDING` | `'PENDING'` | صارف نے prompt قبول کیا، download شروع نہیں ہوا۔ |
| `DOWNLOADING` | `'DOWNLOADING'` | Play سے bytes آ رہی ہیں۔ |
| `DOWNLOADED` | `'DOWNLOADED'` | download مکمل، تنصیب ابھی شروع نہیں ہوئی۔ |
| `INSTALLING` | `'INSTALLING'` | Play، APK لگا رہا ہے۔ |
| `INSTALLED` | `'INSTALLED'` | مکمل؛ ایپ دوبارہ کھلے گی۔ |
| `FAILED` | `'FAILED'` | تنصیب یا download ناکام۔ |
| `CANCELED` | `'CANCELED'` | صارف نے درمیان میں منسوخ کیا۔ |

---

## `appUpdateProgress`

Flexible update کے download کے دوران بار بار آتا ہے۔

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `percent` | `number` | 0–100۔ |
| `bytesDownloaded` | `number` | اب تک موصول bytes۔ |
| `totalBytes` | `number` | APK کا کل حجم۔ |

Progress UI سے براہ راست جوڑ سکتے ہیں؛ Play ہر download میں تقریباً 10–20 events دیتا ہے، اس لیے الگ throttling ضروری نہیں۔

---

## `appUpdateAvailable`

`getAppUpdateInfo()` کو نئی ریلیز ملے تو آتا ہے۔ بار بار چیک کرنے کے بجائے ایک subscriber کے ذریعے ردعمل دینا ہو تو مفید ہے۔

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `currentVersion` | `string` | نصب version۔ |
| `availableVersion` | `string` | نیا دستیاب version۔ |
| `updatePriority` | `number` | Play priority، 0–5۔ |
| `updateSize` | `number` | Play metadata میں موجود ہو تو bytes۔ |
| `releaseNotes` | `string[]` | Play listing کے مقامی زبان والے release notes۔ |
| `storeUrl` | `string` | اسٹور صفحے کا براہ راست deep link۔ |

---

## `appUpdateReady`

Flexible update مکمل ڈاؤن لوڈ ہو اور `completeFlexibleUpdate()` کے لیے تیار ہو تو آتا ہے۔

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `message` | `string` | انسان کے پڑھنے والا، SDK کی مقامی زبان میں دیا پیغام؛ snackbar میں دکھا سکتے ہیں۔ |

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed`

Immediate یا flexible update کسی وجہ سے ناکام ہو تو آتا ہے۔

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `error` | `string` | خرابی کا انسان کے پڑھنے والا خلاصہ۔ |
| `code` | `string` | `UpdateErrorCode` کی مستحکم قدر۔ |

---

## `appUpdateNotificationClicked`

صارف SDK کے جاری کردہ system notification پر ٹیپ کرے تو آتا ہے۔ یہ تب متعلق ہے جب [Background Updates](../background-update/overview.md) اور update notifications کھلے ہوں۔ Payload خالی ہے؛ event خود اشارہ ہے۔

---

## `appUpdateInstallClicked`

صارف `appUpdateReady` notification کے “Install” یا “Restart” عمل پر ٹیپ کرے تو آتا ہے۔ Payload خالی ہے۔ عموماً listener، `NativeUpdate.completeFlexibleUpdate()` کال کرتا ہے۔

---

## Listeners ہٹائیں

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
Events کا حوالہ <strong>2026-05-10</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
