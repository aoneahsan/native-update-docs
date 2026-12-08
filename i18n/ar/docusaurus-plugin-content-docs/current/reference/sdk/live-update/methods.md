---
sidebar_position: 2
title: Live Update — الدوال
description: مرجع الدوال العشرين لواجهة Live Update، مع التوقيعات والوسيطات والنتائج والأخطاء وأمثلة التشغيل.
keywords: [native-update methods, live update api, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — الدوال

جميع الدوال العامة لواجهة Live Update مرتبة بحسب الوظيفة. نُقلت التوقيعات حرفيًا من `src/definitions.ts` في مستودع الإضافة، وتطابق حزمة npm المنشورة.

تعيد جميع الدوال `Promise<T>`. افحص القيمة المرفوضة قبل قراءة رمز الخطأ، لأن أخطاء الجسر الأصلي والويب قد تختلف. راجع [الأمان — رموز الأخطاء](../security/error-codes.md). تفترض الأمثلة هذا الاستيراد:

```typescript
import { NativeUpdate } from 'native-update';
```

---

## المزامنة والفحص

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

تفحص القناة المضبوطة بحثًا عن حزمة أحدث. على Android وiOS تعيد `sync()` النتيجة دون تنزيل أو تطبيق. يفحص تنفيذ الويب وجود تحديث منتظر لعامل الخدمة. لمسار OTA متسق عبر المنصات، استخدم `checkForUpdate()` ثم `downloadUpdate()` ثم `applyUpdate()` عندما يتوقع المستخدم إعادة تحميل التطبيق.

| الوسيط | النوع | الافتراضي | الوصف |
|---|---|---|---|
| `options.channel` | `string` | القناة المضبوطة | يتجاوز القناة لهذا الفحص وحده ولا يحفظ التغيير. |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | `updateStrategy` المضبوطة | يُقبل للتوافق؛ لا يطبق `sync()` على Android وiOS الحزمة. |

**النتيجة:** [`SyncResult`](./types.md#syncresult). تعيد المنصتان `UP_TO_DATE` أو`UPDATE_AVAILABLE` أو`ERROR`؛ لا تعتبر `UPDATE_AVAILABLE` إصدارًا مثبتًا.

**الأخطاء المعتادة:** `NETWORK_ERROR` و`SERVER_ERROR` و`TIMEOUT_ERROR`. قد يظهر فشل التحقق في `SyncResult` مع `status: ERROR` بدل رمي استثناء.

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

فحص بلا تنزيل. يسأل الخادم عن أحدث حزمة للقناة ويعيد بياناتها.

**النتيجة:** [`LatestVersion`](./types.md#latestversion) مع `available` و`version` و`url` و`mandatory` و`notes` و`size` و`checksum` و`signature` و`signatureAlgorithm` وبيانات `delta` الاختيارية.

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

---

### `checkForUpdate()` {#checkforupdate}

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

غلاف لـ`getLatest()` يعيد أيضًا الإصدار **الحالي** على الجهاز، لعرض «1.0.3 ← 1.0.5» دون استدعاءين.

**النتيجة:** [`CheckForUpdateResult`](./types.md#checkforupdateresult).

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## التنزيل

### `download(options)` {#downloadoptions}

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

تنزيل منخفض المستوى بتحكم كامل. تمرّر العنوان والإصدار ومجموع التحقق والتوقيع عند الحاجة. تتحقق الإضافة منها عند الاكتمال وتخزن الحزمة بحالة `READY`. استخدمه لمصدر حزم خارجي، مثل CDN أو بروتوكول مخصص، بدل `getLatest()`.

| الوسيط | النوع | مطلوب | الوصف |
|---|---|---|---|
| `options.url` | `string` | نعم | عنوان HTTPS للحزمة. |
| `options.version` | `string` | نعم | إصدار SemVer لتحديد الحزمة. |
| `options.checksum` | `string` | نعم | تجزئة ست عشرية وفق `checksumAlgorithm`. |
| `options.signature` | `string` | عند `requireSignature: true` | توقيع base64 لبايتات الحزمة. |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | لا | معرّف الخوارزمية؛ لا تُقبل قيمة أخرى. |
| `options.delta` | `DeltaUpdateInfo` | لا | بيانات ترقيع موثقة، ويعود الفشل تلقائيًا إلى `options.url`. |
| `options.maxRetries` | `number` | لا | يتجاوز عدد محاولات الإعادة لهذا التنزيل. |
| `options.timeout` | `number` | لا | يتجاوز المهلة بالمللي ثانية. |

**النتيجة:** [`BundleInfo`](./types.md#bundleinfo) للحزمة المنزّلة.

**الأخطاء:** `NETWORK_ERROR` و`DOWNLOAD_ERROR` و`CHECKSUM_ERROR` و`SIGNATURE_ERROR` و`STORAGE_ERROR` و`SIZE_LIMIT_EXCEEDED` و`INSECURE_URL`.

---

### `downloadUpdate(options?)` {#downloadupdateoptions}

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

تنزيل عالي المستوى. دون وسيطات، يسأل الخادم عن أحدث إصدار للقناة المضبوطة وينزّله. مع الوسيطات، ينزّل الإصدار أو العنوان أو المجموع المحدد.

| الوسيط | النوع | الوصف |
|---|---|---|
| `options.version` | `string` | إصدار محدد؛ الافتراضي الأحدث. |
| `options.url` | `string` | يتجاوز العنوان المعاد من الخادم، ونادرًا ما يلزم. |
| `options.checksum` | `string` | مطلوب إذا تجاوزت `url`. |
| `options.signature` | `string` | مطلوب إذا كان `requireSignature: true`. |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | رد تقدم خاص بالاستدعاء، يعادل `addListener('downloadProgress', …)` لكن بنطاق أضيق. |

**النتيجة:** [`BundleInfo`](./types.md#bundleinfo).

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

تلغي تنزيلًا نشطًا بمعرّف `bundleId` الذي يظهر في `BundleInfo.bundleId` أثناء التنزيل. تنتقل الحالة إلى `FAILED` وتُحذف البايتات الجزئية.

---

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

تلغي كل التنزيلات النشطة. تفيد عند استئناف التطبيق إذا لم ترد متابعة التنزيلات على شبكة محدودة البيانات.

---

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

تعيد `true` إذا كانت الحزمة المحددة تُنزّل الآن. استدعاء خفيف لا يتصل بالشبكة.

---

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

تعيد عدد التنزيلات النشطة؛ تفيد في منع بدء تنزيل جديد قبل انتهاء الجاري.

---

## التطبيق والتراجع

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

تجعل حزمة منزّلة ومتحققًا منها حزمة التطبيق.

- `applyOn: 'now'`، القيمة الافتراضية، تبدّل WebView فورًا وتعيد تحميل عمل المستخدم الجاري.
- `applyOn: 'next-start'` منذ 4.4.5 تجهزها دون مساس بالتطبيق الجاري. تُحمّل عند التشغيل البارد التالي وتؤكدها `notifyAppReady()`؛ يعيدها بدءان غير مؤكَّدين إلى السابقة.

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

ثبت السلوك على Android. على iOS لا يغيّر `next-start` التطبيق الجاري، لكن استعادة الحزمة عند التشغيل البارد لا تزال قيد التحقق على جهاز.

---

### `reload()`

```typescript
reload(): Promise<void>
```

تعيد تحميل WebView. ومع `set()`، أو بعد `applyUpdate()`، تعرض الحزمة الجديدة.

---

### `applyUpdate(bundleId?)` {#applyupdatebundleid}

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

دالة التطبيق الفعلي. دون وسيط، تطبق آخر حزمة منزّلة بحالة `READY`؛ ومع `bundleId` تطبق تلك الحزمة تحديدًا. تستدعي داخليًا `set()` ثم `reload()` وفق الاستراتيجية النشطة.

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

---

### `reset()`

```typescript
reset(): Promise<void>
```

تعيد حزمة الويب التي جاءت مع نسخة App Store أوPlay Store الأصلية. استخدمها للتراجع عن حزمة معيبة، وإن كان الإنتاج يعتمد عادة على التراجع التلقائي عند غياب `notifyAppReady()` بعد التحديث.

---

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**الدالة الأهم في المسار.** استدعِها بعد أول عرض فعلي للتطبيق، مثل اكتمال توجيه الصفحة واختفاء شاشة البداية. تخبر الإضافة أن هذه الحزمة أقلعت بنجاح؛ وقد يعيد تشغيلان باردان بلا تأكيد الحزمة إلى النسخة السابقة الموثقة.

الاستدعاء المتكرر بلا أثر ضار؛ يمكن استدعاؤها عند كل تشغيل.

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## فحص الحزم

### `current()`

```typescript
current(): Promise<BundleInfo>
```

تعيد [`BundleInfo`](./types.md#bundleinfo) للحزمة النشطة. تحمل الحزمة الأصلية المضمّنة في النسخة الثنائية `bundleId: 'default'` وإصدار الويب المضمّن معها.

---

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

تعيد جميع الحزم المخزنة على الجهاز، سواء النشطة أو الجاهزة أو الجاري تنزيلها أو الفاشلة. تفيد في التنظيف أو شاشة تشخيص الإصدارات المنزّلة.

---

## الضبط

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

تغيّر القناة التي تستخدمها `sync()` و`getLatest()` وتحفظ الاختيار. القيم الشائعة `production` و`staging` و`beta`. يجلب `sync()` التالي من القناة الجديدة.

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

---

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

دالة مهملة بلا أثر، بقيت لتوافق الشيفرة المصدرية. يُقفل مصدر التحديث بعد التهيئة حتى لا يستطيع WebView مخترق تحويل التنزيلات إلى مضيف آخر. استدعِ `reset()` ثم `initialize()` بعنوان HTTPS جديد في `serverUrl`.

---

## الصيانة

### `validateUpdate(options)` {#validateupdateoptions}

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

تعيد فحص حزمة مخزنة، مثل التأكد من عدم تغيير الملف على القرص بين التنزيل والتطبيق، خاصة على الأجهزة التي أزيلت حمايتها.

| الوسيط | النوع | الوصف |
|---|---|---|
| `options.bundlePath` | `string` | مسار الحزمة المراد التحقق منها. |
| `options.checksum` | `string` | مجموع التحقق المتوقع. |
| `options.signature` | `string` | توقيع اختياري. |
| `options.maxSize` | `number` | حد حجم اختياري. |

**النتيجة:** [`ValidationResult`](./types.md#validationresult) مع نتائج `checksumValid` و`signatureValid` و`sizeValid` و`versionValid` كل على حدة.

---

### `delete(options)` {#deleteoptions}

```typescript
delete(options: DeleteOptions): Promise<void>
```

تحذف حزمة مخزنة أو أكثر لاستعادة مساحة القرص.

| الوسيط | النوع | الوصف |
|---|---|---|
| `options.bundleId` | `string` | يحذف حزمة محددة. |
| `options.keepVersions` | `number` | يحتفظ بأحدث N حزم ويحذف الباقي. |
| `options.olderThan` | `number` | يحذف ما يسبق هذا الوقت بالمللي ثانية منذ Unix epoch. |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## رموز أخطاء شائعة

هذه أبرز رموز `UpdateErrorCode` في استدعاءات Live Update؛ القائمة الكاملة في [التعدادات](./enums.md#updateerrorcode).

| الرمز | متى يظهر | الإجراء |
|---|---|---|
| `NETWORK_ERROR` | تعذّر الوصول إلى `serverUrl` أو غاب الإنترنت أو ظهرت بوابة شبكة | أعد المحاولة بتباعد متزايد ولا تمنع استخدام التطبيق عند فشل الفحص. |
| `SERVER_ERROR` | أعاد الخادم 5xx | أعد المحاولة ونبّه عند استمرار الفشل. |
| `TIMEOUT_ERROR` | تجاوز التنزيل المهلة | افحص الخادم والشبكة، وزد `DownloadOptions.timeout` إن كانت حزمة كبيرة مشروعة تحتاجه. |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | عدم تطابق المجموع | أعد التوقيع والرفع عبر CLI، وأبلغ نظام مراقبتك. |
| `SIGNATURE_ERROR` | لا يتحقق المفتاح العام من التوقيع | تأكد من مطابقة مفتاح [الإعدادات](./config.md) العام للمفتاح الخاص المستخدم في `bundle sign`. |
| `INSECURE_URL` | عنوان HTTP للحزمة أو الترقيع | استخدم HTTPS؛ سيمنعه iOS أيضًا. |
| `SIZE_LIMIT_EXCEEDED` | تجاوزت الحزمة `maxBundleSize` أو حد المنصة | خفف حجمها؛ يستخدم v5 ترقيعًا تفاضليًا أصغر موثقًا عند توفره. |
| `STORAGE_ERROR` | فشلت الكتابة على القرص | احذف الحزم القديمة عبر `delete()` وأظهر نقص المساحة للمستخدم. |

---

<div className="nu-author-card">
وثّق فريق Native Update مرجع الدوال. تم التحقق من كل توقيع مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>.
</div>
