---
sidebar_position: 2
title: "App Update — Methods"
description: "native-update App Update API کے پانچوں methods، ان کی signatures، parameters، errors اور مثالیں۔"
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-12-03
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

یہ واحد read-only کال ہے۔ یہ بتاتی ہے کہ اسٹور اپ ڈیٹ دستیاب ہے یا نہیں، کون سے flows کی اجازت ہے، اور flexible download جاری ہو تو اس کی پیش رفت کیا ہے۔

**نتیجہ:** [`AppUpdateInfo`](./types.md#appupdateinfo) — `updateAvailable`، `currentVersion` اور پلیٹ فارم کے مطابق اختیاری فیلڈز۔ Android میں `availableVersion`، Play کا ورژن **کوڈ** ہے؛ iOS میں یہ Apple کی فہرست سے ملی ورژن اسٹرنگ ہے۔

**خرابی:** Play یا App Store کی تلاش ناکام ہو تو `UPDATE_CHECK_FAILED`۔ Android پر Play اپ ڈیٹ نہ ملے تو `updateAvailable: false` لوٹتا ہے۔

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

cold start یا resume پر ورژن کا فیصلہ درکار ہو تو یہ کال کریں۔ بار بار چلنے والا timer نہ لگائیں۔

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Android پر Google Play کا فوری اپ ڈیٹ flow شروع کرتا ہے، بشرطیکہ Play اس کی اجازت دے۔ iOS پر پلگ اِن App Store کا صفحہ کھولتا ہے۔ یہ flow موجودہ اسکرین میں خلل ڈال سکتا ہے، اس لیے پہلے جاری کام محفوظ کریں۔ ویب پر یہ binary update کا راستہ نہیں ہے۔ Android پر `immediateUpdateAllowed` چیک کریں۔

**موزوں استعمال:** سیکیورٹی patch، server contract کی اہم تبدیلی یا data integrity درستگی (priority 5)۔

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning جاری کام محفوظ کریں
فوری اپ ڈیٹ موجودہ اسکرین روک سکتا ہے۔ پہلے کی گئی تبدیلیاں محفوظ کریں اور صارف کی منسوخی کے بعد واپسی سنبھالیں۔
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Google Play کا **پس منظر میں download** والا flow شروع کرتا ہے۔ صارف چھوٹا Play dialog قبول کرتا ہے، پھر ایپ استعمال کرتے ہوئے download جاری رہتا ہے۔ مکمل ہونے پر SDK [`appUpdateReady`](./events.md#appupdateready) event بھیجتا ہے؛ پھر [`completeFlexibleUpdate()`](#completeflexibleupdate) کال کریں۔ Progress UI کے لیے [`appUpdateProgress`](./events.md#appupdateprogress) سنیں۔

iOS پر مقامی پل یہ method مسترد کرتا ہے، کیونکہ App Store میں Play والا flexible flow نہیں ہوتا۔ ویب deployment کے لیے اسے استعمال نہ کریں۔

**موزوں استعمال:** غیر فوری بہتری اور درستگیاں (priority 1–4)۔

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('اپ ڈیٹ تیار ہے — لاگو کرنے کے لیے ایپ دوبارہ کھولیں', {
    action: { label: 'دوبارہ کھولیں', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

مکمل ڈاؤن لوڈ شدہ APK لگا کر ایپ دوبارہ کھولتا ہے۔ صرف [`appUpdateReady`](./events.md#appupdateready) کے بعد کال کریں۔

**خرابیاں:** iOS/web پر `PLATFORM_NOT_SUPPORTED`، کوئی flexible update ڈاؤن لوڈ نہ ہوئی ہو تو `UPDATE_NOT_AVAILABLE`، اور Play تنصیب مکمل نہ کر سکے تو `UPDATE_FAILED`۔

```typescript
// "اب دوبارہ کھولیں" دبانے کے بعد:
await NativeUpdate.completeFlexibleUpdate();
// ایپ بند ہو کر دوبارہ کھلتی ہے۔
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

مقامی پلیٹ فارم پر ایپ کا اسٹور صفحہ کھولتا ہے۔ Android پہلے نصب شدہ ایپ کا package name لیتا ہے۔ iOS کے لیے `options.appId`، [ترتیب](./config.md) میں `storeUrl.ios`، یا Info.plist میں `AppStoreId` کی قابلِ استعمال قدر درکار ہے۔

| Parameter | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `options.appId` | `string` | نہیں | طے شدہ ID بدلیں؛ iOS کو عددی App Store ID، Android کو Java package name چاہیے۔ |

مناسب App Store ID نہ ملے تو iOS پر کال ناکام ہوتی ہے؛ Android نصب شدہ ایپ کا Play صفحہ بغیر اضافی ID کے کھول سکتا ہے۔

```typescript
// iOS App Store ID یا Android package name واضح کریں:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS پر `itms-apps://` صفحہ کھلتا ہے، اور ضرورت پر HTTPS App Store لنک استعمال ہوتا ہے۔ Android پر `market://details?id=<packageName>` کھلتا ہے؛ ضرورت ہو تو Play کا ویب لنک استعمال ہوتا ہے۔ ویب implementation اپنا ترتیب شدہ update URL یا موجودہ origin استعمال کرتی ہے، اس لیے براؤزر میں ایپ کے لیے مخصوص بیرونی اسٹور لنک دیں۔

---

## عام خرابیاں {#common-errors}

| Code | کب آتا ہے | کیا کریں |
|---|---|---|
| `UPDATE_CHECK_FAILED` | Play یا App Store میں تلاش ناکام ہوئی | اگلی بار ایپ سامنے آنے پر دوبارہ کوشش کریں؛ موجودہ ایپ چلتی رہنے دیں۔ |
| `UPDATE_NOT_ALLOWED` | Play نے فوری یا flexible flow کی اجازت نہیں دی | شروع کرنے سے پہلے `getAppUpdateInfo()` کی متعلقہ flag چیک کریں۔ |
| `UPDATE_NOT_AVAILABLE` | `completeFlexibleUpdate()`، Play کا download مکمل ہونے سے پہلے چلی | `appUpdateReady` کا انتظار کریں۔ |
| `UPDATE_FAILED` | Play اپ ڈیٹ شروع یا مکمل نہ کر سکا | خرابی بتائیں اور `openAppStore()` کا راستہ دیں۔ |
| `PLATFORM_NOT_SUPPORTED` | iOS پر `startFlexibleUpdate()` یا `completeFlexibleUpdate()` چلی | iOS تنصیب کے لیے `openAppStore()` استعمال کریں۔ |
| `APP_ID_REQUIRED` | iOS App Store ID کے بغیر اسٹور کھولنا چاہا | [ترتیب](./config.md) میں `appStoreId` دیں۔ |
| `OPEN_STORE_FAILED` | ڈیوائس اسٹور صفحہ نہ کھول سکی | اسٹور URL بطور متبادل دکھائیں۔ |

[error code حوالہ](../security/error-codes.md) میں SDK کی عوامی enum درج ہے۔ مقامی پل کے رد ہونے والے calls میں اوپر دیے گئے codes بھی آ سکتے ہیں۔

---

<div className="nu-author-card">
Methods کا حوالہ <strong>3 دسمبر 2026</strong> کو مقامی پل اور <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
