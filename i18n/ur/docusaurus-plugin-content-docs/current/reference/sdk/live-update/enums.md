---
sidebar_position: 4
title: "Live Update — Enums"
description: "native-update کی Live Update API کے enums کا حوالہ؛ UpdateStrategy، UpdateMode، ChecksumAlgorithm، SyncStatus، BundleStatus اور متعلقہ UpdateErrorCode۔"
keywords: [native-update enums, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Enums

Live Update API کے تمام enums اور ہر member کی wire value، یعنی SDK کی بھیجی اور محفوظ کی گئی اصل string۔ Enums، TypeScript compilation کے بعد بھی runtime values کے طور پر دستیاب ہیں:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

ترتیب کی قسم میں یہ strategy values موجود ہیں، مگر Android اور iOS پر `sync()` صرف اپ ڈیٹس چیک کرتا ہے۔ یہ values خود native بنڈل ڈاؤن لوڈ یا نافذ نہیں کرتیں۔ واضح ڈاؤن لوڈ کے بعد `applyUpdate()` یا `set({ ...bundle, applyOn: 'next-start' })` سے تنصیب کا وقت چنیں۔

| Member | Wire value | رویہ |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | قابلِ قبول config value؛ native `sync()` کو install نہیں کرواتی۔ |
| `BACKGROUND` | `'background'` | قابلِ قبول config value؛ خود resume پر native بنڈل نافذ نہیں کرتی۔ |
| `MANUAL` | `'manual'` | قابلِ قبول config value؛ native ایپ کو پھر بھی واضح download اور apply کالز چاہیے۔ |

---

## `UpdateMode`

مطابقت کے لیے [`SyncOptions.updateMode`](./types.md#syncoptions) میں استعمال ہوتا ہے۔ Android اور iOS کا `sync()` ان میں سے کسی value پر بنڈل نافذ نہیں کرتا۔

| Member | Wire value | رویہ |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | native `sync()` نافذ نہیں کرتا؛ ڈاؤن لوڈ کے بعد `applyUpdate()` کال کریں۔ |
| `ON_NEXT_RESTART` | `'on_next_restart'` | native `sync()` stage نہیں کرتا؛ `set({ ...bundle, applyOn: 'next-start' })` کال کریں۔ |
| `ON_NEXT_RESUME` | `'on_next_resume'` | native نفاذ مقرر نہیں کرتا؛ ضرورت ہو تو ایپ کا اپنا resume handler بنائیں۔ |

---

## `ChecksumAlgorithm`

بنڈل کی سالمیت جانچنے والا hash algorithm۔ [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) سے مقرر کریں اور بنڈل metadata سے یکساں رکھیں۔ بنڈل کے دستخط ایک الگ RSA-SHA256 جانچ ہیں، جو اصل ZIP bytes پر ہوتی ہے۔

| Member | Wire value | وضاحت |
|---|---|---|
| `SHA256` | `'SHA-256'` | ابتدائی قدر؛ تقریباً 32-byte hash، ہر ڈیوائس پر تیز۔ اتفاقی خرابی اور زیادہ تر دانستہ تبدیلیاں پکڑنے کے لیے کافی۔ |
| `SHA512` | `'SHA-512'` | تقریباً 64-byte hash؛ پرانی ڈیوائس پر قدرے سست تصدیق۔ پوری سروس میں SHA-512 پسند ہو تو منتخب کریں۔ |

---

## `SyncStatus`

[`SyncResult.status`](./types.md#syncresult) میں آتا ہے؛ اپنے sync handler میں اسی پر فیصلہ کریں۔

| Member | Wire value | مطلب |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | سرور کے مطابق اس چینل پر نیا بنڈل نہیں۔ |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | اپ ڈیٹ موجود ہے؛ Android اور iOS کا `sync()` اسے ڈاؤن لوڈ کیے بغیر یہ جواب دیتا ہے۔ |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | معاونت یافتہ کسی پلیٹ فارم flow نے نیا بنڈل ڈاؤن لوڈ اور نافذ کیا؛ Android اور iOS `sync()` یہ status نہیں دیتے۔ |
| `ERROR` | `'ERROR'` | sync ناکام؛ `result.error` میں typed `UpdateError` ہے۔ |

---

## `BundleStatus`

ڈیوائس پر بنڈل کی lifecycle حالت۔ [`BundleInfo.status`](./types.md#bundleinfo) میں اور [`updateStateChanged`](./events.md#updatestatechanged) event میں دستیاب ہے۔

| Member | Wire value | مطلب |
|---|---|---|
| `PENDING` | `'PENDING'` | سرور نے بتایا، ڈاؤن لوڈ شروع نہیں ہوا۔ |
| `DOWNLOADING` | `'DOWNLOADING'` | bytes لیے جا رہے ہیں۔ |
| `READY` | `'READY'` | ڈاؤن لوڈ اور تصدیق مکمل؛ کب نافذ کرنا ہے ایپ طے کرے۔ |
| `ACTIVE` | `'ACTIVE'` | WebView اس بنڈل کو چلا رہا ہے؛ ہر وقت صرف ایک بنڈل `ACTIVE` ہے۔ |
| `FAILED` | `'FAILED'` | تصدیق ناکام، ڈاؤن لوڈ منسوخ، یا بنڈل واپس بدلا گیا۔ |

---

## `UpdateErrorCode` (Live Update کے کوڈ) {#updateerrorcode}

`UpdateErrorCode` پورے پلگ اِن میں مشترک ہے۔ Live Update میں عام کوڈ نیچے ہیں؛ مکمل فہرست [خرابیوں کے حوالے](../security/error-codes.md) میں ہے۔

### نیٹ ورک

| کوڈ | Wire value | کب |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS ناکام، انٹرنیٹ نہیں یا captive portal۔ |
| `SERVER_ERROR` | `'SERVER_ERROR'` | سرور نے 5xx دیا۔ |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | ابتدائی timeout گزر گیا؛ `DownloadOptions.timeout` سے بدلیں۔ |

### ڈاؤن لوڈ

| کوڈ | Wire value | کب |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | عام ڈاؤن لوڈ ناکامی، جیسے TLS یا رابطہ وقت سے پہلے بند ہونا۔ |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | ایپ sandbox میں لکھ نہیں سکتے؛ disk بھری یا permission نہیں۔ |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | بنڈل `maxBundleSize` یا پلیٹ فارم کی حد سے بڑا۔ |

### سیکیورٹی

| کوڈ | Wire value | کب |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | عمومی تصدیقی ناکامی؛ اگلے دو کوڈز کی بڑی قسم۔ |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | بنا ہوا checksum متوقع قدر سے مختلف۔ |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | public key اصل ZIP bytes پر RSA-SHA256 دستخط کی تصدیق نہ کر سکی۔ |
| `INSECURE_URL` | `'INSECURE_URL'` | ڈاؤن لوڈ method کو HTTPS کے بجائے HTTP URL دیا گیا۔ |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS certificate، pinning یا chain validation میں ناکام۔ |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | بنڈل ZIP میں install ڈائریکٹری سے باہر نکلنے والی entry، مثلاً `../../etc/passwd`۔ |

### تنصیب

| کوڈ | Wire value | کب |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | بنڈل مطلوبہ جگہ نہیں لکھا جا سکا۔ |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | پچھلا بنڈل بحال نہ ہوا؛ شاذ، عموماً دوبارہ تنصیب درکار۔ |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | بنڈل کا درج ورژن سرور کے جواب کے ورژن سے مختلف۔ |

### ترتیب

| کوڈ | Wire value | کب |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | [`LiveUpdateConfig`](./config.md) میں لازمی فیلڈ غائب۔ |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` مکمل ہونے سے پہلے method کال ہوا۔ |

---

<div className="nu-author-card">
Enum values پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو ملائی گئیں۔ دستاویز: Native Update ٹیم۔
</div>
