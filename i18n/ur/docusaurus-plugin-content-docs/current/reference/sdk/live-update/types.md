---
sidebar_position: 3
title: "Live Update — Types"
description: "native-update Live Update API کی TypeScript اقسام: BundleInfo، SyncOptions، SyncResult، DownloadOptions اور متعلقہ نتائج کی فیلڈز۔"
keywords: [native-update types, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — Types

Live Update methods کی تمام TypeScript interfaces۔ جدول میں ہر فیلڈ، type، ضروری ہونے کی حالت اور مطلب دیا ہے۔ مثالیں حقیقت پسندانہ شکل دکھاتی ہیں۔ تمام types پیکیج root سے export ہیں:

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

[`sync()`](./methods.md#syncoptions) کا اختیاری argument۔ `channel` صرف اس check کا چینل بدلتا ہے؛ `updateMode` مطابقت کے لیے قبول ہے مگر Android یا iOS پر `sync()` کو بنڈل نصب نہیں کراتا۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `channel` | `string` | نہیں | صرف اس sync کے لیے طے شدہ چینل بدلیں۔ |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | نہیں | صرف اس sync کے لیے `updateStrategy` بدلنے کی قدر۔ |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

[`sync()`](./methods.md#syncoptions) کا نتیجہ؛ بنیادی اشارہ `status` ہے۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | ہاں | `UP_TO_DATE`، `UPDATE_AVAILABLE`، `UPDATE_INSTALLED`، `ERROR` میں سے ایک۔ |
| `version` | `string` | نہیں | نیا بنڈل version، جب لاگو ہو۔ |
| `description` | `string` | نہیں | سرور کے release notes۔ |
| `mandatory` | `boolean` | نہیں | سرور نے لازم نشان زد کیا ہو تو `true`۔ |
| `error` | `UpdateError` | نہیں | صرف `status === ERROR` پر۔ |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

[`download()`](./methods.md#downloadoptions) کا ضروری argument۔ مخصوص بنڈل یا بیرونی CDN سے مکمل کنٹرول کے ساتھ download کے لیے۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `url` | `string` | ہاں | بنڈل کا HTTPS URL؛ HTTP مسترد ہوتا ہے۔ |
| `version` | `string` | ہاں | بنڈل کی SemVer شناخت۔ |
| `checksum` | `string` | ہاں | طے شدہ `checksumAlgorithm` کا hex digest۔ |
| `signature` | `string` | `requireSignature: true` پر | دستخط شدہ بنڈل bytes کا base64 signature۔ |
| `maxRetries` | `number` | نہیں | اسی کال کے لیے دوبارہ کوشش کا شمار۔ |
| `timeout` | `number` | نہیں | اسی کال کے لیے وقت کی حد، ms میں۔ |

---

## `DownloadUpdateOptions`

[`downloadUpdate()`](./methods.md#downloadupdateoptions) کا اختیاری argument۔ کچھ نہ دیں تو طے شدہ چینل کا تازہ version لیا جاتا ہے۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `version` | `string` | نہیں | خاص version۔ |
| `url` | `string` | نہیں | سرور کا دیا URL بدلیں۔ |
| `checksum` | `string` | شرط کے ساتھ | `url` بدلیں تو ضروری۔ |
| `signature` | `string` | شرط کے ساتھ | `url` بدلا ہو اور `requireSignature: true` ہو تو ضروری۔ |
| `onProgress` | `(event: DownloadProgressEvent) => void` | نہیں | اسی کال کی progress؛ payload `downloadProgress` event جیسا۔ |

---

## `BundleInfo`

بنڈل کی مرکزی معلومات۔ `download()`، `downloadUpdate()`، `current()`، `list()` سے ملتی اور `set()` کو دی جاتی ہیں۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `bundleId` | `string` | ہاں | بنڈل کی مستقل شناخت؛ binary کے اصل بنڈل کی ID `'default'`۔ |
| `version` | `string` | ہاں | SemVer۔ |
| `path` | `string` | ہاں | ڈیوائس پر کھلی بنڈل ڈائریکٹری کا راستہ۔ |
| `downloadTime` | `number` | ہاں | download مکمل ہونے کا Unix ms۔ |
| `size` | `number` | ہاں | بنڈل bytes۔ |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | ہاں | `PENDING`، `DOWNLOADING`، `READY`، `ACTIVE` یا `FAILED`۔ |
| `checksum` | `string` | ہاں | محفوظ بنڈل کا تصدیق شدہ checksum۔ |
| `signature` | `string` | نہیں | بنڈل پر دستخط ہوں تو موجود۔ |
| `verified` | `boolean` | ہاں | checksum اور لازم دستخط کی جانچ کامیاب ہو تو `true`۔ |
| `metadata` | `Record<string, unknown>` | نہیں | بیک اینڈ کے آزاد tags، مثلاً notes، author یا build number۔ |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

[`delete()`](./methods.md#deleteoptions) کا argument۔ کم از کم ایک فیلڈ دیں؛ خالی object کچھ نہیں کرتا۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `bundleId` | `string` | نہیں | یہی خاص بنڈل حذف کریں۔ |
| `keepVersions` | `number` | نہیں | تازہ N بنڈلز رکھیں، باقی حذف۔ |
| `olderThan` | `number` | نہیں | اس Unix ms سے پہلے download ہوئے بنڈلز حذف۔ |

---

## `LatestVersion`

[`getLatest()`](./methods.md#getlatest) کا نتیجہ۔ `available` کے سوا باقی فیلڈز صرف update موجود ہونے پر بھری ہوتی ہیں۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `available` | `boolean` | ہاں | چینل پر نیا version ہو تو `true`۔ |
| `version` | `string` | نہیں | نئے version کی SemVer۔ |
| `url` | `string` | نہیں | بنڈل download URL۔ |
| `mandatory` | `boolean` | نہیں | سرور کی لازم نشان زدگی۔ |
| `notes` | `string` | نہیں | بیک اینڈ کے release notes۔ |
| `size` | `number` | نہیں | بنڈل bytes۔ |
| `checksum` | `string` | نہیں | متوقع checksum، اگلی `downloadUpdate` میں استعمال۔ |
| `signature` | `string` | نہیں | بنڈل کے RSA-SHA256 دستخط۔ |
| `signatureAlgorithm` | `'RSA-SHA256'` | نہیں | Wire algorithm۔ |
| `delta` | `DeltaUpdateInfo` | نہیں | موجودہ بنڈل کے لیے patch ملے تو اس کی metadata۔ |
| `held` | `boolean` | نہیں | 4.2.0 سے؛ developer plan حد کے grace period کے بعد نئی ریلیز روکی گئی ہو تو `true` اور `available: false`۔ |
| `heldMessage` | `string` | نہیں | 4.2.0 سے؛ hold کی صارف کو بتائی جانے والی وجہ۔ |

---

## `CheckForUpdateResult`

[`checkForUpdate()`](./methods.md#checkforupdate) کا نتیجہ۔ `currentVersion` بھی دیتا ہے تاکہ اضافی کال کے بغیر “X → Y” دکھا سکیں۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `available` | `boolean` | ہاں | سرور پر نیا version ہو تو `true`۔ |
| `latestVersion` | `string` | نہیں | سرور کی SemVer۔ |
| `currentVersion` | `string` | ہاں | ڈیوائس کا فعال version۔ |
| `url` | `string` | نہیں | بنڈل URL۔ |
| `mandatory` | `boolean` | نہیں | سرور کی لازم نشان زدگی۔ |
| `notes` | `string` | نہیں | release notes۔ |
| `size` | `number` | نہیں | bytes۔ |
| `checksum` | `string` | نہیں | متوقع checksum۔ |
| `signature` | `string` | نہیں | متوقع دستخط، اگر ہوں۔ |
| `signatureAlgorithm` | `'RSA-SHA256'` | نہیں | Wire algorithm۔ |
| `delta` | `DeltaUpdateInfo` | نہیں | Source version، URL، size اور checksums والی patch معلومات۔ |
| `held` | `boolean` | نہیں | 4.2.0 سے؛ billing hold کے باعث `latestVersion` نئی ریلیز ہو، مگر ترسیل رکی ہو؛ کچھ download نہیں ہوتا۔ |
| `heldMessage` | `string` | نہیں | 4.2.0 سے؛ hold کی وجہ۔ |

### `DeltaUpdateInfo`

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | ہاں | Patch format کی شناخت۔ |
| `fromVersion` | `string` | ہاں | فعال بنڈل version جس پر patch لگے گی۔ |
| `patchUrl` | `string` | ہاں | مختصر مدت کا signed HTTPS patch URL۔ |
| `patchSize` | `number` | ہاں | Patch bytes۔ |
| `patchChecksum` | `string` | ہاں | Patch document کا SHA-256۔ |
| `targetChecksum` | `string` | ہاں | دوبارہ بنے ZIP کا مطلوبہ SHA-256۔ |

---

## `ValidateOptions`

[`validateUpdate()`](./methods.md#validateupdateoptions) کا argument۔ download اور apply کے درمیان محفوظ بنڈل دوبارہ چیک کرنے کے لیے۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `bundlePath` | `string` | ہاں | بنڈل کا filesystem راستہ، عموماً `BundleInfo.path`۔ |
| `checksum` | `string` | ہاں | متوقع checksum۔ |
| `signature` | `string` | نہیں | `requireSignature: true` ہو تو متوقع signature۔ |
| `maxSize` | `number` | نہیں | ڈیوائس پر بنڈل اس سے بڑا ہو تو مسترد۔ |

---

## `ValidationResult`

[`validateUpdate()`](./methods.md#validateupdateoptions) کا نتیجہ۔ `details` میں ہر جانچ الگ ہے، مثلاً checksum درست مگر signature غلط ہو تو مناسب UI دے سکیں۔

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `isValid` | `boolean` | ہاں | تمام مطلوبہ جانچیں کامیاب ہوں تو `true`۔ |
| `error` | `string` | نہیں | `isValid: false` پر انسان کے پڑھنے والا خلاصہ۔ |
| `details.checksumValid` | `boolean` | نہیں | checksum کا نتیجہ۔ |
| `details.signatureValid` | `boolean` | نہیں | دستخط کا نتیجہ۔ |
| `details.sizeValid` | `boolean` | نہیں | حجم کا نتیجہ۔ |
| `details.versionValid` | `boolean` | نہیں | version کا نتیجہ۔ |

---

<div className="nu-author-card">
Types کو <strong>2026-05-10</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
