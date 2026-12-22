---
sidebar_position: 2
title: 'Live Update — methods'
description: 'native-update کے 20 Live Update API methods کا مکمل حوالہ، TypeScript signatures، پیرامیٹرز، واپس آنے والی قدریں، غلطیاں اور مثالیں۔'
keywords: [native-update methods, live update api, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — methods

Live Update کے تمام public methods کو کام کے لحاظ سے جمع کیا گیا ہے۔ signatures پلگ اِن ریپو کی `src/definitions.ts` سے بعینہٖ لی گئی ہیں اور شائع شدہ `native-update` npm پیکیج کے مطابق رکھی جاتی ہیں۔

تمام methods، `Promise<T>` واپس کرتے ہیں۔ error code پڑھنے سے پہلے rejection کی ساخت دیکھیں، کیونکہ native bridge اور web کی غلطیاں مختلف ہو سکتی ہیں۔ [Security — Error Codes](../security/error-codes.md) دیکھیں۔ مثالوں میں یہ import فرض ہے:

```typescript
import { NativeUpdate } from 'native-update';
```

---

## جانچ اور ہم آہنگی

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

ترتیب والے چینل میں نیا بنڈل دیکھتا ہے۔ Android اور iOS پر `sync()` بنڈل ڈاؤن لوڈ یا لاگو کیے بغیر نتیجہ دیتا ہے۔ web نفاذ منتظر service-worker اپ ڈیٹ دیکھتا ہے۔ تمام پلیٹ فارمز پر یکساں OTA عمل کے لیے `checkForUpdate()`، پھر `downloadUpdate()` اور جب صارف reload کی توقع رکھتا ہو تو `applyUpdate()` استعمال کریں۔

| پیرامیٹر | قسم | پہلے سے | وضاحت |
|---|---|---|---|
| `options.channel` | `string` | ترتیب والا چینل | صرف اس sync کے لیے چینل بدلتا ہے؛ تبدیلی محفوظ نہیں ہوتی۔ |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | ترتیب کا `updateStrategy` | مطابقت کے لیے قبول ہے؛ Android اور iOS کے `sync()` بنڈل لاگو نہیں کرتے۔ |

**واپس:** [`SyncResult`](./types.md#syncresult)۔ Android اور iOS پر `UP_TO_DATE`، `UPDATE_AVAILABLE` یا `ERROR` آتا ہے؛ `UPDATE_AVAILABLE` کو نصب شدہ ریلیز نہ سمجھیں۔

**غلطیاں:** عموماً `NETWORK_ERROR`، `SERVER_ERROR`، `TIMEOUT_ERROR`۔ تصدیق کی ناکامی throw ہونے کے بجائے `status: ERROR` والے `SyncResult` میں آتی ہے۔

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

---

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

صرف جانچ کرتا ہے۔ سرور سے ترتیب والے چینل کا تازہ ترین بنڈل پوچھ کر metadata دیتا ہے۔ ڈاؤن لوڈ **نہیں** کرتا۔

**واپس:** [`LatestVersion`](./types.md#latestversion)، جس میں `available`، `version`، `url`، `mandatory`، `notes`، `size`، `checksum`، `signature`، `signatureAlgorithm` اور اختیاری `delta` metadata ہوتے ہیں۔

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

---

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

`getLatest()` کو استعمال کرنے والا سہولت method، جو ڈیوائس کا **موجودہ** ورژن بھی دیتا ہے۔ اس سے دو calls کے بغیر ’’1.0.3 → 1.0.5‘‘ جیسا صاف پیغام دکھایا جا سکتا ہے۔

**واپس:** [`CheckForUpdateResult`](./types.md#checkforupdateresult)۔

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## ڈاؤن لوڈ

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

مکمل کنٹرول والا نچلی سطح کا ڈاؤن لوڈ۔ URL، ورژن، checksum اور، ضرورت ہو تو، دستخط آپ کو دینے ہوتے ہیں۔ مکمل ہونے پر پلگ اِن تصدیق کرکے بنڈل `READY` حالت میں محفوظ کرتا ہے۔ بیرونی بنڈل ذریعے، مثلاً CDN یا custom protocol، کے لیے اسے استعمال کریں جب `getLatest()` سے نہ گزرنا ہو۔

| پیرامیٹر | قسم | لازمی | وضاحت |
|---|---|---|---|
| `options.url` | `string` | ہاں | بنڈل کا HTTPS URL۔ |
| `options.version` | `string` | ہاں | بنڈل کی شناخت کے لیے SemVer string۔ |
| `options.checksum` | `string` | ہاں | ترتیب کے `checksumAlgorithm` سے بنا hex digest۔ |
| `options.signature` | `string` | `requireSignature: true` پر | بنڈل bytes کے base64 دستخط۔ |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | نہیں | الگورتھم کی واضح شناخت؛ دوسری قدر قبول نہیں۔ |
| `options.delta` | `DeltaUpdateInfo` | نہیں | تصدیق شدہ patch metadata؛ ناکامی پر خودکار طور پر `options.url` استعمال ہوتا ہے۔ |
| `options.maxRetries` | `number` | نہیں | اس ڈاؤن لوڈ کے لیے retry کی ابتدائی تعداد بدلتا ہے۔ |
| `options.timeout` | `number` | نہیں | ابتدائی timeout (ms) بدلتا ہے۔ |

**واپس:** ڈاؤن لوڈ شدہ بنڈل کا [`BundleInfo`](./types.md#bundleinfo)۔

**غلطیاں:** `NETWORK_ERROR`، `DOWNLOAD_ERROR`، `CHECKSUM_ERROR`، `SIGNATURE_ERROR`، `STORAGE_ERROR`، `SIZE_LIMIT_EXCEEDED`، `INSECURE_URL`۔

---

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

اعلیٰ سطح کا ڈاؤن لوڈ۔ بغیر arguments کے ترتیب والے چینل کا تازہ ترین ورژن سرور سے لے کر ڈاؤن لوڈ کرتا ہے۔ arguments کے ساتھ آپ کا دیا ہوا مخصوص ورژن، URL یا checksum استعمال کرتا ہے۔

| پیرامیٹر | قسم | وضاحت |
|---|---|---|
| `options.version` | `string` | مخصوص ورژن؛ پہلے سے ’’تازہ ترین‘‘۔ |
| `options.url` | `string` | URL بدلنا؛ کم ہی درکار ہوتا ہے۔ |
| `options.checksum` | `string` | `url` بدلا ہو تو لازمی۔ |
| `options.signature` | `string` | `requireSignature: true` پر لازمی۔ |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | صرف اس call کا progress callback؛ `addListener('downloadProgress', …)` جیسا۔ |

**واپس:** [`BundleInfo`](./types.md#bundleinfo)۔

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

---

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

`bundleId` سے جاری ڈاؤن لوڈ منسوخ کرتا ہے؛ ڈاؤن لوڈ کے دوران یہ ID `BundleInfo.bundleId` سے ملتی ہے۔ بنڈل کی حالت `FAILED` ہو جاتی ہے اور جزوی bytes صاف ہوتے ہیں۔

---

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

تمام جاری ڈاؤن لوڈ منسوخ کرتا ہے۔ ایپ resume ہونے پر میٹر والے نیٹ ورک میں پس منظر کا ڈاؤن لوڈ جاری نہ رکھنا ہو تو مفید ہے۔

---

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

مخصوص بنڈل ابھی ڈاؤن لوڈ ہو رہا ہو تو `true` دیتا ہے۔ یہ مختصر call نیٹ ورک استعمال نہیں کرتی۔

---

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

جاری ڈاؤن لوڈ کی تعداد دیتا ہے۔ ’’موجودہ ڈاؤن لوڈ ختم ہونے تک دوسرا شروع نہ کریں‘‘ جیسے UI کے لیے مفید ہے۔

---

## لاگو کرنا اور rollback

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

ڈاؤن لوڈ اور تصدیق شدہ بنڈل کو ایپ کا بنڈل بناتا ہے۔

- `applyOn: 'now'` (ابتدائی قدر) web view فوراً نئے بنڈل پر لے جاتا ہے، اس لیے صارف کا جاری کام reload ہوتا ہے۔
- `applyOn: 'next-start'` (4.4.5+) اسے آئندہ آغاز کے لیے تیار کرتا ہے۔ چلتی ایپ پر اثر نہیں پڑتا؛ اگلے cold start پر بنڈل کھلتا ہے اور اس آغاز کا `notifyAppReady()` اس کی تصدیق کرتا ہے۔ دو غیر مصدقہ آغاز کے بعد rollback ہوتا ہے۔

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

Android پر تصدیق شدہ ہے۔ iOS پر `next-start` چلتی ایپ کو نہیں بدلتا؛ cold start پر بنڈل بحال ہونے کی ڈیوائس پر تصدیق ابھی جاری ہے۔

---

### `reload()`

```typescript
reload(): Promise<void>
```

web view دوبارہ لوڈ کرتا ہے۔ `set()` کے ساتھ، یا `applyUpdate()` کے بعد، اس سے نیا بنڈل فوراً لوڈ ہوتا ہے۔

---

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

بنڈل لاگو کرنے والی call۔ argument نہ دیں تو سب سے حالیہ ڈاؤن لوڈ شدہ `READY` بنڈل لاگو ہوتا ہے؛ `bundleId` دیں تو وہی مخصوص بنڈل۔ اندرونی طور پر فعال strategy کے مطابق `set()`، پھر `reload()` کال کرتا ہے۔

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

---

### `reset()`

```typescript
reset(): Promise<void>
```

ایپ اسٹور یا Play اسٹور کی binary کے ساتھ آئے بنڈل پر واپس لے جاتا ہے۔ خراب بنڈل کے لیے ہنگامی قدم ہے؛ پروڈکشن میں نئے بنڈل پر `notifyAppReady()` ناکام ہونے پر یہ واپسی عموماً خودکار ہوتی ہے۔

---

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**یاد رکھنے والا سب سے اہم method۔** ایپ کی پہلی بامعنی rendering کے بعد کال کریں، جب router طے ہو اور splash screen ہٹ چکی ہو۔ اس سے SDK کو معلوم ہوتا ہے: ’’اس بنڈل پر ایپ کامیابی سے شروع ہوئی‘‘۔ دو غیر مصدقہ cold starts پچھلے تصدیق شدہ بنڈل پر rollback کر سکتے ہیں۔

اسے بار بار کال کرنے کا نتیجہ وہی رہتا ہے؛ ہر آغاز پر محفوظ ہے۔

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## معائنہ

### `current()`

```typescript
current(): Promise<BundleInfo>
```

اس وقت فعال بنڈل کا [`BundleInfo`](./types.md#bundleinfo) دیتا ہے۔ اصل، binary کے ساتھ آئے بنڈل کی `bundleId: 'default'` ہوتی ہے؛ `version` ایپ کے ساتھ شامل web ورژن سے ملتا ہے۔

---

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

ڈیوائس پر محفوظ تمام بنڈلز دیتا ہے: فعال، لاگو ہونے کے لیے تیار، ڈاؤن لوڈ ہوتے ہوئے اور ناکام۔ صفائی کے عمل یا ’’ڈاؤن لوڈ شدہ ورژنز‘‘ کی debug screen کے لیے مفید ہے۔

---

## ترتیب

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

`sync()` اور `getLatest()` کا چینل بدل کر مستقل محفوظ کرتا ہے۔ عام قدریں `production`، `staging`، `beta` ہیں۔ اگلا `sync()` نئے چینل سے دیکھے گا۔

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

---

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

سورس کوڈ کی مطابقت کے لیے رکھا گیا متروک method؛ اب کچھ نہیں کرتا۔ آغاز کے بعد update origin بندھ جاتا ہے تاکہ خراب شدہ WebView ڈاؤن لوڈ کو دوسری جگہ نہ بھیج سکے۔ تبدیلی کے لیے `reset()` کے بعد نئے HTTPS `serverUrl` سے دوبارہ `initialize()` کریں۔

---

## دیکھ بھال

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

محفوظ بنڈل کی دوبارہ تصدیق کرتا ہے۔ ڈاؤن لوڈ اور نفاذ کے درمیان disk پر فائل بدلنے کا شک ہو، خصوصاً jailbroken یا rooted ڈیوائس میں جہاں app sandbox کم سخت ہو، تو مفید ہے۔

| پیرامیٹر | قسم | وضاحت |
|---|---|---|
| `options.bundlePath` | `string` | جانچنے والے بنڈل کا filesystem راستہ۔ |
| `options.checksum` | `string` | متوقع checksum۔ |
| `options.signature` | `string` | اختیاری دستخط۔ |
| `options.maxSize` | `number` | اختیاری حجم کی حد۔ |

**واپس:** [`ValidationResult`](./types.md#validationresult)، ہر پہلو کا الگ نتیجہ (`checksumValid`، `signatureValid`، `sizeValid`، `versionValid`)۔

---

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

جگہ خالی کرنے کے لیے ایک یا کئی محفوظ بنڈل حذف کرتا ہے۔

| پیرامیٹر | قسم | وضاحت |
|---|---|---|
| `options.bundleId` | `string` | مخصوص بنڈل حذف کریں۔ |
| `options.keepVersions` | `number` | حالیہ N بنڈل رکھیں، باقی حذف کریں۔ |
| `options.olderThan` | `number` | اس Unix timestamp (ms) سے پرانے بنڈل حذف کریں۔ |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## عام error codes

یہ `UpdateErrorCode` enum کے وہ codes ہیں جو Live Update methods استعمال کرتے وقت زیادہ سامنے آتے ہیں۔ مکمل فہرست [Enums](./enums.md#updateerrorcode) پر ہے۔

| Code | کب آتا ہے | کیا کریں |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` تک رسائی نہیں، انٹرنیٹ نہیں یا captive portal | وقفہ بڑھاتے ہوئے دوبارہ کوشش کریں؛ اپ ڈیٹ نہ ہونے کی حالت میں ایپ چلنے دیں۔ |
| `SERVER_ERROR` | اپ ڈیٹ سرور سے 5xx | دوبارہ کوشش کریں؛ مسلسل ناکامی کی اطلاع دیں۔ |
| `TIMEOUT_ERROR` | ڈاؤن لوڈ کا وقت ختم | سرور اور نیٹ ورک دیکھیں؛ واقعی بڑا بنڈل ہو تو `DownloadOptions` میں `timeout` بڑھائیں۔ |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | checksum مختلف ہے | CLI سے دوبارہ دستخط اور اپ لوڈ کریں؛ نگرانی کے نظام میں درج کریں۔ |
| `SIGNATURE_ERROR` | public key دستخط کی تصدیق نہیں کر سکتی | دیکھیں کہ [ترتیب](./config.md) کی public key، `bundle sign` کی private key سے ملتی ہو۔ |
| `INSECURE_URL` | بنڈل یا patch URL میں HTTPS کے بجائے HTTP | HTTPS استعمال کریں؛ iOS بھی اسے روکے گا۔ |
| `SIZE_LIMIT_EXCEEDED` | بنڈل `maxBundleSize` یا پلیٹ فارم کی حد سے بڑا | بنڈل چھوٹا کریں؛ v5 دستیاب ہونے پر چھوٹا، تصدیق شدہ delta خود استعمال کرتا ہے۔ |
| `STORAGE_ERROR` | filesystem میں لکھنا ناکام؛ جگہ یا اجازت کا مسئلہ | `delete()` سے جگہ بنائیں؛ صارف کو کم اسٹوریج کا پیغام دکھائیں۔ |

---

<div className="nu-author-card">
Native Update ٹیم کا method حوالہ۔ تمام signatures کی پلگ اِن ریپو میں <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو تصدیق کی گئی تھی۔
</div>
