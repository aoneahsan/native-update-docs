---
sidebar_position: 1
title: Live Update — نظرة عامة
description: ترسل واجهة Live Update حزم JavaScript إلى تطبيقات Capacitor المثبتة عبر الهواء؛ ابدأ هنا قبل مرجع الدوال والأنواع والأحداث والإعدادات.
keywords: [native-update live update, capacitor OTA api, live update overview, native-update sync, native-update bundle]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — نظرة عامة

**ترسل واجهة Live Update في `native-update` حزم JavaScript إلى تطبيقات Capacitor المثبتة عبر الهواء، وتستبدل ملفات الويب المضمَّنة أثناء التشغيل دون إعادة بناء التطبيق أو تقديمه للمتجر.** وهي إحدى واجهات الإضافة الأربع، إلى جانب App Update وApp Review وBackground Updates. تضم 20 دالة و11 نوعًا و5 تعدادات وحدثين وكائن إعدادات.

ابدأ هنا لفهم المسار، ثم انتقل إلى المراجع المفصلة:

- [الدوال](./methods.md): التوقيع والوسيطات والنتائج والأخطاء والأمثلة لكل دالة عامة.
- [الأنواع](./types.md): `BundleInfo` و`SyncOptions` و`SyncResult` و`DownloadOptions` وغيرها.
- [التعدادات](./enums.md): `UpdateStrategy` و`UpdateMode` و`BundleStatus` و`SyncStatus` و`ChecksumAlgorithm`.
- [الأحداث](./events.md): `downloadProgress` و`updateStateChanged`.
- [الإعدادات](./config.md): حقول `LiveUpdateConfig` بالتفصيل.

## متى تستخدم Live Update

| ما تريد فعله | هل يناسبه؟ | ملاحظات |
|---|---|---|
| نشر إصلاح JS أوCSS أوملفات دون تقديم نسخة متجر | ✅ نعم | الاستخدام الأساسي. |
| تطبيق إصلاح عاجل بعد انتهاء تنزيله | ✅ نعم | استدعِ `applyUpdate()` عندما يتوقع المستخدم إعادة تحميل التطبيق. |
| اختبار ميزات بحسب القناة | ✅ نعم | استخدم `production` أو`staging` أو`beta` وغيرها مع `setChannel()`. |
| نشر تدريجي لنسبة من المستخدمين | ✅ نعم | اربط استجابة إطلاق الخادم بمسار المزامنة. |
| مطالبة المستخدم بتحديث نسخة App Store | ❌ لا | استخدم واجهة App Update. |
| استبدال شيفرة Kotlin أوSwift الأصلية | ❌ لا | تتطلب تغييرات الشيفرة الأصلية نسخة متجر جديدة. |
| التحديث بصمت دون اتصال | ❌ لا | يتطلب التحديث جلبًا عبر HTTP. |

## نموذج عمل الحزمة

```mermaid
stateDiagram-v2
    [*] --> Active: bundle shipped with the binary
    Active --> Downloading: downloadUpdate() after an update check
    Downloading --> Ready: checksum + signature verify
    Downloading --> Failed: verification or network error
    Ready --> Active: applyUpdate() or a staged next cold start
    Active --> Active: notifyAppReady() locks in the new bundle
    Active --> [*]: reset() rolls back to the original
```

تأخذ كل حزمة على الجهاز إحدى خمس حالات موضحة في [مرجع التعدادات](./enums.md#bundlestatus). تفحص الدوال الحالة أو تنقلها إلى الأمام أو ترجع عنها.

## دورة الحياة ببساطة

1. **يبدأ التطبيق** بالحزمة التي جاءت مع النسخة الأصلية أو آخر حزمة OTA نشطة.
2. **تستدعي شيفرتك `checkForUpdate()`** عادة عند البدء أو الاستئناف؛ تسأل الإضافة الخادم عن أحدث إصدار لقناة الجهاز. يفحص `sync()` على Android وiOS أيضًا، لكنه لا يثبّت.
3. عند توفر تحديث، **تستدعي شيفرتك `downloadUpdate()`**. تنزّل الإضافة ترقيعًا تفاضليًا إن أمكن، وإلا ZIP كاملًا، وتتحقق من SHA-256 وتوقيع RSA-SHA256، ثم تخزن الحزمة بحالة `READY`.
4. **تستدعي شيفرتك `applyUpdate()`** عندما يتوقع المستخدم إعادة التحميل. وللتبديل لاحقًا، استخدم `set({ ...bundle, applyOn: 'next-start' })` بعد التنزيل.
5. بعد نجاح عرض الحزمة الجديدة، **تستدعي `notifyAppReady()`**. إذا انتهى تشغيلان باردان بلا هذا الاستدعاء، تتراجع الإضافة إلى الحزمة السابقة.
6. تعيد **`reset()`** الجهاز إلى الحزمة التي جاءت مع نسخة المتجر.

## مجموعات الدوال

تنظم الدوال العشرون في ست مجموعات:

| المجموعة | الدوال | وظيفتها |
|---|---|---|
| **المزامنة والفحص** | `sync`, `getLatest`, `checkForUpdate` | تتصل بالخادم وتحدد الحاجة إلى إجراء. |
| **التنزيل** | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | تجلب الحزمة وتفحص التنزيلات الجارية أو تلغيها. |
| **التطبيق والتراجع** | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | تنشّط حزمة منزّلة، وتؤكد سلامة تشغيلها، أو تتراجع. |
| **الفحص المحلي** | `current`, `list` | تقرأ الحزم على الجهاز. |
| **الضبط** | `setChannel`, `setUpdateUrl` | تغيّر القناة؛ `setUpdateUrl` دالة مهملة بلا أثر لأن إعداد الخادم مقفل. |
| **الصيانة** | `delete`, `validateUpdate` | تحذف الحزم القديمة أو تعيد التحقق من حزمة مخزنة. |

## متطلبات كل مسار إنتاجي

ثلاثة أمور أساسية:

1. **حزمة موقعة.** اضبط `requireSignature: true` و`publicKey` في [الإعدادات](./config.md). الحزم غير الموقعة مناسبة للتطوير فقط.
2. **`notifyAppReady()` بعد أول عرض فعلي.** دونها قد تُعدّ الحزمة الجديدة إقلاعًا فاشلًا ويُتراجع عنها بعد تكرر فشل التشغيل البارد.
3. **HTTPS في `serverUrl`.** يُرفض HTTP عند البدء. يمنعه نظام App Transport Security في iOS أيضًا؛ تعطيك الإضافة خطأ متسقًا على المنصات.

## التكلفة

الحزمة npm مجانية للاستخدام في التطبيقات التي تبنيها وفق [ترخيص Native Update](/about). أما الخادم فيمكنك:

- استخدام [خدمة Native Update المستضافة](https://nativeupdate.aoneahsan.com)، حيث تغطي الخطة المجانية التطبيقات الصغيرة وتفصّل صفحة الأسعار الخطط المدفوعة.
- تشغيل خادمك الخاص الذي يطبق [عقد API](/backend/api-contract).

لا يرسل SDK بيانات قياس استخدام إلى جهة خارجية.

## أسئلة شائعة

### ما الحجم المسموح للحزمة؟

القيمة الافتراضية لـ`maxBundleSize` هي 100 MB، ولـ`maxUncompressedBundleSize` هي 500 MB؛ يمكن ضبطهما في [إعدادات Live Update](./config.md). ضع ظروف اتصال المستخدمين في الحسبان عند تحديد محتويات إصدار OTA.

### هل يمكن نشر شيفرة أصلية عبر Live Update؟

لا. تستبدل الإضافة طبقة الويب فقط: JavaScript وHTML وCSS والخطوط والصور وJSON وغيرها من ملفات البناء. تحتاج تغييرات Kotlin أوSwift المجمّعة إصدار متجر جديدًا.

### كيف يقرر التراجع أن التحديث «معطوب»؟

كل بدء بارد على حزمة جديدة ينتهي دون `notifyAppReady()` يُحسب فشلًا. بعد فشلين متتاليين، يعامل البدء البارد التالي الحزمة باعتبارها فاشلة ويعود إلى السابقة. أوقف إطلاق الإصدار المعيب على الخادم لمنع وصوله إلى أجهزة أخرى؛ تحتاج الأجهزة التي ثبّتته إلى تراجع محلي أو إصدار تصحيحي.

### هل يدعم التحديثات التفاضلية؟

نعم. يستطيع v5 تنزيل ترقيع `NUDELTA/1` موثّق قائم على نسخ المقاطع والقيم الحرفية عندما يوفّره الخادم للحزمة الحالية على الجهاز. يتحقق العميل من مجموع الترقيع ومجموع المصدر وحدود العمليات وحجم الهدف ومجموعه النهائي، ثم من توقيع الحزمة المعتاد. أي فشل في الترقيع يعيد التنزيل إلى ZIP الكامل الموقّع. اضبط `enableDeltaUpdates: false` لفرض التنزيل الكامل.

### ما القنوات الافتراضية؟

لا يفرض SDK قائمة أسماء. الأسماء الشائعة `production` و`staging` و`beta` و`dev`. تسمح الخوادم عادة بأسماء قنوات حرة؛ افحص قائمة تطبيقك في لوحة التحكم لمعرفة ما يسمح به خادمك.

### هل يعمل على المحاكيات؟

اضبط `allowEmulator: true` في [الإعدادات](./config.md) عند الاختبار على محاكي Android أوiOS. قيمته الافتراضية `false`.

---

<div className="nu-author-card">
وثّق فريق Native Update هذه الصفحات اعتمادًا على <code>src/definitions.ts</code> في مستودع الإضافة. هل وجدت اختلافًا؟ <a href="https://nativeupdate.aoneahsan.com/contact">أخبرنا</a>.
</div>
