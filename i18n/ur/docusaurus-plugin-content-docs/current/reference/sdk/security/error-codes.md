---
sidebar_position: 2
title: "سیکیورٹی — Error Codes"
description: "native-update کے UpdateErrorCode کی فہرست: SDK کے جاری کردہ codes اور 5.x میں مطابقت کے لیے محفوظ قدریں۔"
keywords: [UpdateErrorCode, native-update error codes, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, capacitor update errors]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# سیکیورٹی — Error Codes

`UpdateErrorCode`، SDK کی نام زد خرابیوں کی اقسام ہے۔ چھ قدریں مطابقت کے لیے موجود ہیں، مگر 5.x SDK انہیں جاری نہیں کرتا؛ نیچے ان کی نشان دہی ہے۔ بعض methods اپنے نتیجے کے اندر `UpdateError` دیتے ہیں، بعض promise reject کرتے ہیں۔ مقامی پل کے رد اور ویب خرابی کی JavaScript شکل ہمیشہ یکساں نہیں؛ نامعلوم رد کا `code` پڑھنے سے پہلے اس کی ساخت دیکھیں۔

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

Promise rejection عام طرح پکڑیں:

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## نیٹ ورک کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS، انٹرنیٹ، captive portal یا TLS handshake ناکام | وقفہ بڑھا کر دوبارہ کوشش کریں؛ صارف کی ایپ نہ روکیں۔ |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Update server نے 5xx دیا | دوبارہ کوشش؛ مسلسل 5xx پر monitoring alert۔ |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | درخواست یا download اپنے وقت سے بڑھ گیا | سرور اور نیٹ ورک دیکھیں؛ بڑا بنڈل ہو تو `downloadTimeout` مناسب بڑھائیں۔ |

---

## ڈاؤن لوڈ کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | عمومی download خرابی، مثلاً TLS ٹوٹنا، کنکشن جلد بند ہونا یا content-length فرق | دوبارہ کوشش؛ بار بار ہو تو سرور logs دیکھیں۔ |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | ایپ storage میں لکھ نہیں سکتے، مثلاً disk بھر گئی | `delete()` سے پرانے بنڈلز صاف کریں؛ صارف کو کم storage کا پیغام دیں۔ |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | بنڈل مقررہ یا native حد سے بڑا | حجم گھٹائیں؛ حقیقی حجم اور ڈیوائس حدود دیکھ کر ہی `maxBundleSize` بڑھائیں۔ |

---

## سیکیورٹی کی خرابیاں

یہ codes غلط ترتیب یا مداخلت کی کوشش بتا سکتے ہیں؛ ان پر alert رکھیں۔

| Code | Wire value | کب | حل |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | تصدیق ناکام مگر خاص مرحلہ معلوم نہیں | `error.details` دیکھیں۔ |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | مقامی checksum متوقع قدر سے مختلف | دستخط کے بعد bytes بدل گئیں؛ دوبارہ sign اور upload کریں، caches/proxies دیکھیں۔ |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | public key، بنڈل bytes کے دستخط نہیں مانتی | initialize کی public key کو `bundle sign` کی private key سے ملائیں۔ |
| `INSECURE_URL` | `'INSECURE_URL'` | download method کو HTTPS کے بجائے HTTP URL | HTTPS دیں؛ iOS App Transport Security بھی HTTP روکے گی۔ |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS pin یا certificate chain کی جانچ ناکام | certificate بدلیں اور pin درست کریں؛ [Certificate Pinning](./certificate-pinning.md) دیکھیں۔ |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP میں install ڈائریکٹری سے باہر جانے والا راستہ، مثلاً `../../etc/passwd` | حملہ سمجھ کر alert کریں؛ بنڈل لکھنے سے پہلے مسترد ہوتا ہے۔ |

---

## تنصیب کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Download کے بعد بنڈل جگہ پر نہیں لکھا جا سکا | دوبارہ کوشش؛ مسلسل ہو تو `error.details` کے ساتھ issue دیں۔ |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | پچھلے بنڈل پر واپسی ناکام | نادر؛ اسٹور سے binary دوبارہ نصب کرنا پڑ سکتی ہے، صارف کو واضح پیغام دیں۔ |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | بنڈل کا version، سرور کے بتائے version سے مختلف | سرور اور CI signing flow چیک کریں۔ |

---

## اجازت کی خرابی

| Code | Wire value | کب | حل |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | پلیٹ فارم کی اصل خرابی دیکھیں۔ |

---

## App Update کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | Play میں مکمل download سے پہلے `completeFlexibleUpdate()`، یا نیا OTA bundle موجود نہ ہونے کے باوجود اس کی درخواست | `appUpdateReady` کا انتظار کریں، یا پہلے نیا OTA bundle چیک کریں۔ |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | اس کے بجائے `info.installStatus` دیکھیں۔ |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | Play کی منسوخی کا نتیجہ براہ راست سنبھالیں۔ |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | iOS/web پر Android-only method یا GMS کے بغیر Android | `Capacitor.getPlatform()` اور `getAppUpdateInfo()` flags دیکھیں۔ |

---

## App Review کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | `canRequestReview()` اور اس کی وجہ دیکھیں۔ |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | review کا نتیجہ دیکھیں؛ Play کوٹے کی گنتی نہیں بتاتا۔ |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | محفوظ قدر؛ 5.x SDK اسے جاری نہیں کرتا | `canRequestReview()` اور اس کی وجہ دیکھیں۔ |

---

## ترتیب کی خرابیاں

| Code | Wire value | کب | حل |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | ضروری field غائب یا قدر حد سے باہر | `error.message` میں field دیکھیں۔ |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` مکمل ہونے سے پہلے method | پہلے `initialize()` await کریں؛ دفاعی جانچ میں `isInitialized()` دیکھیں۔ |

---

## دوسری خرابی

| Code | Wire value | کب | حل |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | SDK خرابی کو اوپر کی اقسام میں نہ رکھ سکا | bug سمجھیں؛ `error.details` درج کرکے issue دیں۔ |

---

## Error classes سے تعلق

پلگ اِن `instanceof` جانچ کے لیے classes بھی export کرتا ہے:

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

Web طرف یہ classes مفید ہیں۔ Native bridge rejection مختلف JavaScript object ہو سکتا ہے؛ code پر فیصلہ کرنے سے پہلے ساخت چیک اور اصل خرابی درج کریں۔

---

<div className="nu-author-card">
Error codes کا حوالہ <strong>3 دسمبر 2026</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
