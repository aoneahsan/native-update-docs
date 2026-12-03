---
sidebar_position: 2
title: الأمان — رموز الأخطاء
description: قائمة UpdateErrorCode الكاملة عبر واجهات التحديث والمراجعة والأمان، مع أسباب الأخطاء وطرق معالجتها.
keywords: [UpdateErrorCode, native-update error codes, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, capacitor update errors]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# الأمان — رموز الأخطاء

يسرد `UpdateErrorCode` فئات الأخطاء المسماة في SDK. تعيد بعض الدوال `UpdateError` ضمن النتيجة، بينما ترفض دوال أخرى الوعد. لا تتطابق دائمًا بنية أخطاء الجسر الأصلي والويب في JavaScript؛ افحص القيمة المرفوضة غير المعروفة قبل قراءة `code` منها.

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

التقطها كما تفعل مع أي رفض لوعد:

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

## أخطاء الشبكة

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | فشل DNS أو غياب الإنترنت أو بوابة دخول أو فشل مصافحة TLS | أعد المحاولة بتباعد متزايد. لا تمنع المستخدم من العمل بسبب فشل فحص التحديث. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | أعاد خادم التحديث 5xx | أعد المحاولة ونبّه نظام مراقبتك إذا استمر. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | تجاوز الطلب أو التنزيل مهلة الانتظار | افحص استجابة الخادم والشبكة، وعدّل `downloadTimeout` إذا احتاجت حزمة كبيرة وقتًا أطول. |

---

## أخطاء التنزيل

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | فشل عام مثل قطع TLS أو إنهاء مبكر أو عدم تطابق طول المحتوى | أعد المحاولة وافحص سجلات الخادم إذا استمر. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | تعذرت الكتابة في مساحة التطبيق بسبب امتلاء القرص أو الأذونات | احذف حزمًا قديمة عبر `delete()` وأظهر للمستخدم رسالة نقص المساحة. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | تجاوزت الحزمة الحد المضبوط أو حد المنصة | خفف حجم الحزمة، ولا ترفع `maxBundleSize` إلا بعد فحص الحجم الحقيقي وحدود الأجهزة. |

---

## أخطاء الأمان

عامل هذه الرموز كتنبيهات؛ قد تعني خلل إعداد أو محاولة عبث.

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | فشل التحقق دون تحديد الخطوة | افحص `error.details`. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | لم يطابق مجموع التحقق المحسوب المتوقع | تغيرت الحزمة بعد التوقيع؛ أعد توقيعها ورفعها وافحص الوسائط المخبأة والوكلاء. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | لم يتحقق المفتاح العام من توقيع بايتات الحزمة | تأكد من مطابقة مفتاح `initialize()` العام للمفتاح الخاص المستخدم في `bundle sign`. |
| `INSECURE_URL` | `'INSECURE_URL'` | مُرّر HTTP بدل HTTPS إلى دالة تنزيل | استخدم HTTPS؛ يمنع iOS App Transport Security الاتصال غير المشفر أيضًا. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | فشل تثبيت شهادة TLS أو التحقق من سلسلتها | جدّد الشهادة والبصمة؛ راجع [تثبيت الشهادة](./certificate-pinning). |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | احتوى ZIP مسارًا خارج مجلد التثبيت مثل `../../etc/passwd` | اعتبره محاولة عدائية ونبّه المراقبة؛ تُرفض الحزمة قبل كتابة أي بايت. |

---

## أخطاء التثبيت

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | تعذرت كتابة الحزمة بعد التنزيل، بسبب تزاحم الملفات أو فشل إعادة تسمية ذرية | أعد المحاولة، وإذا استمر فأبلغ مع `error.details`. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | فشل الرجوع إلى الحزمة السابقة | حالة نادرة تتطلب عادة إعادة تثبيت نسخة المتجر؛ اعرض رسالة واضحة للمستخدم. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | إصدار الحزمة المعلن لا يطابق ما أعاده الخادم | قد يكون الخادم غير متسق أو خط البناء غير متزامن؛ افحص مسار التوقيع في CI. |

---

## أخطاء الأذونات

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | منع النظام عملية تحتاج إذنًا | افحص الدالة واستجابة المنصة قبل طلب الإذن ثانية. لا تحتاج فحوص WorkManager الدورية إلى إذن المنبه الدقيق. |

---

## أخطاء تحديث التطبيق عبر المتجر

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | استدعاء الإكمال أو التحديث الفوري بلا تنزيل قائم | تحقق أولًا عبر `getAppUpdateInfo()` وحدث `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | بدء مسار ثان قبل اكتمال الأول | افحص `info.installStatus` وانتظر `INSTALLED` أو`FAILED`. |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | رفض المستخدم مطالبة Play | اعرض رسالة غير حاجبة واحترم اختياره خلال الجلسة. |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | دالة خاصة بـAndroid على iOS أو الويب، أو جهاز بلا GMS | فرّع بحسب `Capacitor.getPlatform()` وتحقق من أعلام `getAppUpdateInfo()`. |

---

## أخطاء مراجعة التطبيق

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | غياب Play Services أو StoreKit، أو غياب `webReviewUrl` على الويب | افتح `webReviewUrl` في المتصفح عند توفره. |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | تُظهر بعض المنصات نفاد حدها الداخلي | تجاوز الطلب بصمت؛ يتجدد الحد لاحقًا. |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | منع منظم الطلب داخل الإضافة، مثل `minimumDaysSinceInstall` | تجاوز الطلب بصمت واحترم الضبط. |

---

## أخطاء الإعدادات

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | حقل مطلوب مفقود أو قيمة خارج المجال | افحص `error.message` لتحديد الحقل. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | استدعيت الدالة قبل اكتمال `initialize()` | انتظر `initialize()` قبل الاستدعاءات الأخرى؛ استخدم `isInitialized()` احتياطيًا. |

---

## خطأ غير مصنف

| الرمز | القيمة المنقولة | متى يحدث | المعالجة |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | فشل لم يصنفه SDK ضمن الرموز السابقة | عامله كخلل؛ سجل `error.details` وأبلغ عنه. |

---

## ربط الأخطاء بفئات JavaScript

تصدّر الإضافة فئات أخطاء للفحص عبر `instanceof`:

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

تفيد الفئات المصدّرة في جانب الويب. قد يصل رفض الجسر الأصلي في كائن JavaScript مختلف؛ افحص بنيته وسجل الخطأ الأصلي قبل التفريع على الرمز.

---

<div className="nu-author-card">
تم التحقق من قائمة الأخطاء مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-11</strong>. وثّقها فريق Native Update.
</div>
