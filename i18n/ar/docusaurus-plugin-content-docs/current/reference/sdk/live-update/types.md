---
sidebar_position: 3
title: Live Update — الأنواع
description: مرجع أنواع TypeScript لواجهة Live Update وحقول BundleInfo وSyncOptions وSyncResult وخيارات التنزيل والتحقق.
keywords: [native-update types, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — الأنواع

جميع واجهات TypeScript التي تستخدمها دوال Live Update. تبين الجداول كل حقل ونوعه وإلزاميته ومعناه، وتعرض الأمثلة بُنى واقعية.

تُصدّر جميع الأنواع من جذر الحزمة:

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

وسيط اختياري لـ[`sync()`](./methods.md#syncoptions). تختار `channel` قناة هذا الفحص؛ تُقبل `updateMode` للتوافق لكنها لا تجعل `sync()` يثبّت حزمة على Android أوiOS.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `channel` | `string` | لا | يتجاوز القناة المضبوطة لهذا الفحص وحده. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | لا | يتجاوز `updateStrategy` لهذا الفحص وحده. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

نتيجة [`sync()`](./methods.md#syncoptions). الحقل `status` هو المؤشر الرئيسي.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | نعم | إحدى `UP_TO_DATE` أو`UPDATE_AVAILABLE` أو`UPDATE_INSTALLED` أو`ERROR`. |
| `version` | `string` | لا | إصدار الحزمة الجديدة عند انطباقه. |
| `description` | `string` | لا | ملاحظات الإصدار من الخادم. |
| `mandatory` | `boolean` | لا | `true` إذا عدّ الخادم التحديث إلزاميًا. |
| `error` | `UpdateError` | لا | يُملأ عند `status === ERROR` فقط. |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

وسيط مطلوب لـ[`download()`](./methods.md#downloadoptions) عندما تريد التحكم الكامل في الحزمة المختارة، مثل مصدر CDN خارجي.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `url` | `string` | نعم | عنوان HTTPS للحزمة؛ يُرفض HTTP. |
| `version` | `string` | نعم | إصدار SemVer للحزمة. |
| `checksum` | `string` | نعم | تجزئة ست عشرية بخوارزمية `checksumAlgorithm` المضبوطة. |
| `signature` | `string` | عند `requireSignature: true` | توقيع base64 لبايتات الحزمة الموقعة. |
| `maxRetries` | `number` | لا | يتجاوز عدد إعادة المحاولات الافتراضي لهذا الاستدعاء. |
| `timeout` | `number` | لا | يتجاوز مهلة الانتظار الافتراضية بالمللي ثانية. |

---

## `DownloadUpdateOptions`

وسيط اختياري لـ[`downloadUpdate()`](./methods.md#downloadupdateoptions). إذا لم تمرّر شيئًا، تُنزّل أحدث نسخة في القناة المضبوطة.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `version` | `string` | لا | إصدار محدد للتنزيل. |
| `url` | `string` | لا | يتجاوز العنوان المعاد من الخادم. |
| `checksum` | `string` | مشروط | مطلوب إذا تجاوزت `url`. |
| `signature` | `string` | مشروط | مطلوب إذا تجاوزت `url` وكان `requireSignature: true`. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | لا | رد تقدم لهذا الاستدعاء، بحمولة حدث `downloadProgress` نفسها. |

---

## `BundleInfo`

الكائن الأساسي لوصف الحزمة. تعيده `download()` و`downloadUpdate()` و`current()` و`list()`، ويُمرّر إلى `set()`.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `bundleId` | `string` | نعم | معرّف ثابت؛ تحمل الحزمة الأصلية المضمّنة في النسخة الثنائية القيمة `'default'`. |
| `version` | `string` | نعم | إصدار SemVer. |
| `path` | `string` | نعم | مسار مجلد الحزمة المفكوكة على الجهاز. |
| `downloadTime` | `number` | نعم | وقت انتهاء التنزيل بالمللي ثانية منذ Unix epoch. |
| `size` | `number` | نعم | حجم الحزمة بالبايت. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | نعم | `PENDING` أو`DOWNLOADING` أو`READY` أو`ACTIVE` أو`FAILED`. |
| `checksum` | `string` | نعم | مجموع التحقق المثبت للحزمة على القرص. |
| `signature` | `string` | لا | يظهر إذا كانت الحزمة موقعة. |
| `verified` | `boolean` | نعم | `true` عند نجاح فحص المجموع والتوقيع عند طلبه. |
| `metadata` | `Record<string, unknown>` | لا | بيانات إضافية من الخادم مثل ملاحظات الإصدار واسم المنشئ ورقم البناء. |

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

وسيط [`delete()`](./methods.md#deleteoptions). حدّد حقلًا واحدًا على الأقل؛ الكائن الفارغ لا يفعل شيئًا.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `bundleId` | `string` | لا | يحذف الحزمة المحددة. |
| `keepVersions` | `number` | لا | يحتفظ بأحدث N حزم ويحذف الباقي. |
| `olderThan` | `number` | لا | يحذف الحزم التي يسبق `downloadTime` فيها هذا الوقت بالمللي ثانية. |

---

## `LatestVersion`

نتيجة [`getLatest()`](./methods.md#getlatest). لا تُملأ الحقول الأخرى غير `available` إلا عند وجود تحديث.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `available` | `boolean` | نعم | `true` إذا وجد الخادم إصدارًا أحدث على القناة. |
| `version` | `string` | لا | إصدار SemVer الأحدث. |
| `url` | `string` | لا | عنوان تنزيل الحزمة. |
| `mandatory` | `boolean` | لا | `true` إذا وصفه الخادم بالإلزامي. |
| `notes` | `string` | لا | ملاحظات الإصدار من الخادم. |
| `size` | `number` | لا | حجم الحزمة بالبايت. |
| `checksum` | `string` | لا | المجموع المتوقع الذي يستخدمه `downloadUpdate` التالي. |
| `signature` | `string` | لا | توقيع RSA-SHA256 للحزمة. |
| `signatureAlgorithm` | `'RSA-SHA256'` | لا | خوارزمية التوقيع المنقولة. |
| `delta` | `DeltaUpdateInfo` | لا | بيانات ترقيع موثقة إذا توفر للحزمة الحالية. |
| `held` | `boolean` | لا | منذ 4.2.0؛ `true` إذا وجد إصدار أحدث لكن الخدمة المستضافة أوقفت تسليمه لتجاوز الحساب حدود خطته بعد مهلة السماح. تبقى `available` بقيمة `false`. |
| `heldMessage` | `string` | لا | منذ 4.2.0؛ سبب الإيقاف الذي يمكن عرضه للمستخدم. |

---

## `CheckForUpdateResult`

نتيجة [`checkForUpdate()`](./methods.md#checkforupdate). تضيف `currentVersion` لتعرض «X ← Y» دون استدعاء آخر.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `available` | `boolean` | نعم | `true` إذا وجد الخادم إصدارًا أحدث. |
| `latestVersion` | `string` | لا | إصدار SemVer من الخادم. |
| `currentVersion` | `string` | نعم | الإصدار النشط حاليًا على الجهاز. |
| `url` | `string` | لا | عنوان الحزمة. |
| `mandatory` | `boolean` | لا | إلزامية يحددها الخادم. |
| `notes` | `string` | لا | ملاحظات الإصدار. |
| `size` | `number` | لا | الحجم بالبايت. |
| `checksum` | `string` | لا | مجموع التحقق المتوقع. |
| `signature` | `string` | لا | التوقيع المتوقع إذا وُقّعت الحزمة. |
| `signatureAlgorithm` | `'RSA-SHA256'` | لا | خوارزمية التوقيع المنقولة. |
| `delta` | `DeltaUpdateInfo` | لا | بيانات الترقيع من إصدار المصدر إلى الهدف، مع العنوان والحجم والمجاميع. |
| `held` | `boolean` | لا | منذ 4.2.0؛ يوجد إصدار أحدث لكن إيقافًا ماليًا على حساب المطور يمنع تسليمه؛ لا يُنزّل شيء. |
| `heldMessage` | `string` | لا | منذ 4.2.0؛ سبب الإيقاف المرسل. |

### `DeltaUpdateInfo`

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | نعم | معرّف صيغة الترقيع. |
| `fromVersion` | `string` | نعم | إصدار الحزمة النشطة الذي ينطبق عليه الترقيع. |
| `patchUrl` | `string` | نعم | عنوان HTTPS موقّع وقصير العمر للترقيع. |
| `patchSize` | `number` | نعم | حجم الترقيع بالبايت. |
| `patchChecksum` | `string` | نعم | مجموع SHA-256 لمستند الترقيع. |
| `targetChecksum` | `string` | نعم | مجموع SHA-256 الذي يجب أن يطابقه ZIP المعاد بناؤه. |

---

## `ValidateOptions`

وسيط [`validateUpdate()`](./methods.md#validateupdateoptions)، ويفيد في إعادة فحص حزمة مخزنة بين التنزيل والتطبيق.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `bundlePath` | `string` | نعم | مسار الحزمة على الجهاز، عادة `BundleInfo.path`. |
| `checksum` | `string` | نعم | مجموع التحقق المتوقع. |
| `signature` | `string` | لا | التوقيع المتوقع عند `requireSignature: true`. |
| `maxSize` | `number` | لا | يرفض الحزمة إذا تجاوز حجمها هذا الحد بالبايت. |

---

## `ValidationResult`

نتيجة [`validateUpdate()`](./methods.md#validateupdateoptions). تفصّل `details` نجاح كل فحص لتوضيح الإخفاق الجزئي، مثل نجاح المجموع وفشل التوقيع بسبب مفتاح خاطئ.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `isValid` | `boolean` | نعم | `true` فقط عند نجاح جميع الفحوص المطلوبة. |
| `error` | `string` | لا | ملخص الفشل المقروء عندما تكون `isValid` بقيمة `false`. |
| `details.checksumValid` | `boolean` | لا | نتيجة فحص مجموع التحقق. |
| `details.signatureValid` | `boolean` | لا | نتيجة فحص التوقيع. |
| `details.sizeValid` | `boolean` | لا | نتيجة فحص الحجم. |
| `details.versionValid` | `boolean` | لا | نتيجة فحص الإصدار. |

---

<div className="nu-author-card">
تم التحقق من تعريفات الأنواع مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثّقها فريق Native Update.
</div>
