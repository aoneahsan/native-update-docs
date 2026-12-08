---
sidebar_position: 4
title: Live Update — التعدادات
description: مرجع تعداد قيم UpdateStrategy وUpdateMode وChecksumAlgorithm وSyncStatus وBundleStatus ورموز الأخطاء المرتبطة بـLive Update.
keywords: [native-update enums, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — التعدادات

هذه التعدادات التي تستخدمها واجهة Live Update، مع القيمة النصية التي يرسلها SDK ويخزنها لكل عضو. تبقى التعدادات بعد تحويل TypeScript وتُصدّر قيمًا متاحة وقت التشغيل:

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

يحتفظ نوع الإعدادات بقيم الاستراتيجية هذه، لكن `sync()` على Android وiOS يفحص التحديثات فقط؛ لا تنزّل هذه القيم الحزمة الأصلية أو تطبقها تلقائيًا. اختر موعد التثبيت عبر `applyUpdate()` أو`set({ ...bundle, applyOn: 'next-start' })` بعد تنزيل صريح.

| العضو | القيمة المنقولة | السلوك |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | قيمة إعداد مقبولة؛ لا تجعل `sync()` الأصلي يثبّت التحديث. |
| `BACKGROUND` | `'background'` | قيمة مقبولة؛ لا تطبق الحزمة عند الاستئناف وحدها. |
| `MANUAL` | `'manual'` | قيمة مقبولة؛ يظل التنزيل والتطبيق في التطبيق الأصلي صريحين. |

---

## `UpdateMode`

يستخدمه [`SyncOptions.updateMode`](./types.md#syncoptions) للتوافق. لا يطبق `sync()` على Android أوiOS الحزمة لأي من هذه القيم.

| العضو | القيمة المنقولة | السلوك |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | لا يجعل `sync()` الأصلي يطبق الحزمة؛ استدعِ `applyUpdate()` بعد التنزيل. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | لا يجهز الحزمة عبر `sync()`؛ استدعِ `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | لا يجدول التطبيق الأصلي؛ نفّذ معالج استئناف في تطبيقك عند الحاجة. |

---

## `ChecksumAlgorithm`

خوارزمية التجزئة للتحقق من سلامة الحزمة. اضبطها عبر [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) بما يوافق بيانات الحزمة. توقيع الحزمة فحص RSA-SHA256 منفصل على بايتات ZIP الأصلية.

| العضو | القيمة المنقولة | ملاحظات |
|---|---|---|
| `SHA256` | `'SHA-256'` | الافتراضي؛ قيمة نحو 32 بايت وسريع على كل جهاز. يكشف التلف العرضي ومعظم العبث العدائي. |
| `SHA512` | `'SHA-512'` | قيمة نحو 64 بايت، والتحقق أبطأ قليلًا على الأجهزة القديمة؛ اختره إذا فضّلت مراجعة الأمان استخدام SHA-512. |

---

## `SyncStatus`

يظهر في [`SyncResult.status`](./types.md#syncresult). فرّع منطق المزامنة بناء عليه.

| العضو | القيمة المنقولة | المعنى |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | لا توجد حزمة أحدث على القناة بحسب الخادم. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | يوجد تحديث. يعيده `sync()` على Android وiOS دون تنزيل. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | نزّل مسار منصة يدعم ذلك حزمة جديدة وطبقها؛ لا يعيد `sync()` على Android وiOS هذه الحالة. |
| `ERROR` | `'ERROR'` | فشلت المزامنة؛ يحمل `result.error` خطأ `UpdateError` محدد النوع. |

---

## `BundleStatus`

حالة الحزمة على الجهاز. تظهر في [`BundleInfo.status`](./types.md#bundleinfo) وأحداث [`updateStateChanged`](./events.md#updatestatechanged).

| العضو | القيمة المنقولة | المعنى |
|---|---|---|
| `PENDING` | `'PENDING'` | أعلن الخادم عنها ولم يبدأ التنزيل. |
| `DOWNLOADING` | `'DOWNLOADING'` | يجري جلب البيانات. |
| `READY` | `'READY'` | نُزّلت وتحقق النظام منها؛ يقرر التطبيق موعد تطبيقها. |
| `ACTIVE` | `'ACTIVE'` | يشغّل WebView الحزمة حاليًا؛ توجد حزمة `ACTIVE` واحدة فقط. |
| `FAILED` | `'FAILED'` | فشل التحقق أو أُلغي التنزيل أو جرى التراجع عن الحزمة. |

---

## `UpdateErrorCode` (رموز Live Update) {#updateerrorcode}

يتشارك كامل الإضافة تعداد `UpdateErrorCode`. هذه الرموز الأرجح ظهورًا في Live Update؛ تجد القائمة الكاملة في [مرجع رموز الأخطاء](../security/error-codes.md).

### الشبكة

| الرمز | القيمة المنقولة | متى يظهر |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | فشل DNS أو غياب الإنترنت أو بوابة شبكة مقيدة. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | أعاد الخادم 5xx. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | تجاوز مهلة الانتظار؛ عدّل `DownloadOptions.timeout`. |

### التنزيل

| الرمز | القيمة المنقولة | متى يظهر |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | فشل تنزيل عام، مثل TLS أو انقطاع الاتصال. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | تعذرت الكتابة في مساحة التطبيق بسبب القرص أو الأذونات. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | تجاوزت الحزمة `maxBundleSize` أو حد المنصة. |

### الأمان

| الرمز | القيمة المنقولة | متى يظهر |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | فشل تحقق عام يشمل الحالات التالية. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | مجموع التحقق المحسوب لا يطابق المتوقع. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | لم يتحقق المفتاح العام من توقيع RSA-SHA256 لبايتات ZIP. |
| `INSECURE_URL` | `'INSECURE_URL'` | مُرّر عنوان HTTP بدل HTTPS إلى دالة تنزيل. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | فشل تثبيت شهادة TLS أو التحقق من سلسلة الثقة. |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | يحوي ZIP مسارًا يخرج من مجلد التثبيت، مثل `../../etc/passwd`. |

### التثبيت

| الرمز | القيمة المنقولة | متى يظهر |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | تعذرت كتابة الحزمة في مكانها. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | فشل الرجوع إلى الحزمة السابقة؛ حالة نادرة قد تحتاج إعادة تثبيت. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | إصدار الحزمة المعلن لا يطابق الإصدار الوارد من الخادم. |

### الإعدادات

| الرمز | القيمة المنقولة | متى يظهر |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | حقل مطلوب مفقود في [`LiveUpdateConfig`](./config.md). |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | استدعيت الدالة قبل اكتمال `initialize()`. |

---

<div className="nu-author-card">
تم التحقق من قيم التعدادات مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثّقها فريق Native Update.
</div>
