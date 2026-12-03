---
sidebar_position: 2
title: "App Update — Methods"
description: "native-update App Update API کے پانچوں methods، ان کی signatures، parameters، errors اور مثالیں۔"
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Methods

App Update interface کے تمام عوامی methods۔ Signatures، پلگ اِن ریپوزٹری کے `src/definitions.ts` سے لی گئی ہیں۔

```typescript
import { NativeUpdate } from 'native-update';
```

تمام methods `Promise<T>` دیتے ہیں اور ناکامی پر مقررہ `UpdateError` دیتے ہیں۔ متعلقہ codes نیچے [عام خرابیاں](#common-errors) میں ہیں۔

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

یہ واحد read-only کال ہے۔ نئی ریلیز کی دستیابی، اس کے جائز flows اور جاری flexible update کی store-managed progress بتاتی ہے۔

**نتیجہ:** [`AppUpdateInfo`](./types#appupdateinfo) — `updateAvailable`، `currentVersion`، `availableVersion`، `updatePriority`، `immediateUpdateAllowed`، `flexibleUpdateAllowed`، `clientVersionStalenessDays`، `installStatus`، `bytesDownloaded`، `totalBytesToDownload`۔

**خرابیاں:** `NETWORK_ERROR` (lookup endpoint تک رابطہ نہیں)، `PLATFORM_NOT_SUPPORTED` (مثلاً Play Services کے بغیر Android)۔

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

کال ہلکی اور idempotent ہے؛ cold start، resume یا timer پر کی جا سکتی ہے۔

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Google Play کا **پوری اسکرین پر روکنے والا** update flow شروع کرتا ہے۔ صارف کو Play کا “Update” / “Cancel” dialog ملتا ہے؛ “Cancel” سے ایپ بند ہوتی ہے۔ کامیاب تنصیب پر ایپ نئی binary سے دوبارہ کھلتی ہے۔

**خرابیاں:** iOS/web پر `PLATFORM_NOT_SUPPORTED`، update نہ ہو تو `UPDATE_NOT_AVAILABLE`، اور flexible update پہلے سے چل رہی ہو تو `UPDATE_IN_PROGRESS`۔

**موزوں استعمال:** سیکیورٹی patch، server contract کی اہم تبدیلی یا data integrity درستگی (priority 5)۔

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning منسوخی ایپ بند کرتی ہے
صارف “Cancel” دبائے تو Play ایپ process بند کرتا ہے۔ اس کال سے پہلے جاری state مستقل storage میں محفوظ کریں۔
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Google Play کا **پس منظر میں download** والا flow شروع کرتا ہے۔ صارف چھوٹا Play dialog قبول کرتا ہے، پھر ایپ استعمال کرتے ہوئے download جاری رہتا ہے۔ مکمل ہونے پر SDK [`appUpdateReady`](./events#appupdateready) event بھیجتا ہے؛ پھر [`completeFlexibleUpdate()`](#completeflexibleupdate) کال کریں۔ Progress UI کے لیے [`appUpdateProgress`](./events#appupdateprogress) سنیں۔

**خرابیاں:** iOS/web پر `PLATFORM_NOT_SUPPORTED`، پھر `UPDATE_NOT_AVAILABLE` یا `UPDATE_IN_PROGRESS`۔

**موزوں استعمال:** غیر فوری بہتری اور درستگیاں (priority 1–4)۔

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

مکمل ڈاؤن لوڈ شدہ APK لگا کر ایپ دوبارہ کھولتا ہے۔ صرف [`appUpdateReady`](./events#appupdateready) کے بعد کال کریں۔

**خرابیاں:** iOS/web پر `PLATFORM_NOT_SUPPORTED`، کوئی flexible update تیار نہ ہو تو `UPDATE_NOT_AVAILABLE`، platform تنصیب ناکام ہو تو `INSTALL_ERROR`۔

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

ہر پلیٹ فارم کا متبادل راستہ: ایپ کا اسٹور صفحہ کھولتا ہے۔ پہلے سے [ترتیب](./config) میں iOS کا `appStoreId` یا Android کا `packageName` لیتا ہے؛ `options.appId` دے کر بدل سکتے ہیں۔

| Parameter | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `options.appId` | `string` | نہیں | طے شدہ ID بدلیں؛ iOS کو عددی App Store ID، Android کو Java package name چاہیے۔ |

**خرابی:** ID ترتیب میں یا argument میں نہ ہو تو `INVALID_CONFIG`۔

```typescript
// Use configured IDs:
await NativeUpdate.openAppStore();

// Override (e.g. opening a sister app's store page):
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS پر `itms-apps://itunes.apple.com/app/id<appId>`، Android پر `market://details?id=<packageName>` کھلتا ہے (Play Store ایپ نہ ہو تو ویب Play URL)۔ Web پر platform اندازے سے `https://apps.apple.com/...` یا `https://play.google.com/...` کھلتا ہے؛ عموماً دونوں کو بیرونی links سمجھیں۔

---

## عام خرابیاں {#common-errors}

| Code | کب آتا ہے | کیا کریں |
|---|---|---|
| `NETWORK_ERROR` | lookup رابطہ نہیں | آخری `AppUpdateInfo` محفوظ رکھیں؛ اگلی foreground واپسی پر دوبارہ کوشش کریں۔ |
| `PLATFORM_NOT_SUPPORTED` | iOS/web پر immediate، flexible یا complete کال | `Capacitor.getPlatform()` دیکھیں؛ `openAppStore()` استعمال کریں۔ |
| `UPDATE_NOT_AVAILABLE` | download تیار ہونے سے پہلے complete یا immediate | `getAppUpdateInfo()` اور `appUpdateReady` کے بعد ہی کال کریں۔ |
| `UPDATE_IN_PROGRESS` | پہلے flow کے دوران دوسرا شروع | `info.installStatus` دیکھیں؛ `INSTALLED` یا `FAILED` تک رکیں۔ |
| `UPDATE_CANCELLED` | صارف نے Play prompt مسترد کیا | ہلکا banner دیں؛ اس session میں صارف کا فیصلہ مانیں۔ |
| `INSTALL_ERROR` | Play تنصیب ناکام | monitoring میں درج کریں؛ کچھ دیر بعد دوبارہ کوشش یا `openAppStore()`۔ |
| `INVALID_CONFIG` | ID کے بغیر `openAppStore()` | [ترتیب](./config) میں `appStoreId` اور `packageName` دیں۔ |

مکمل فہرست [error code حوالہ](../security/error-codes) میں ہے۔

---

<div className="nu-author-card">
Methods کا حوالہ <strong>2026-05-10</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
