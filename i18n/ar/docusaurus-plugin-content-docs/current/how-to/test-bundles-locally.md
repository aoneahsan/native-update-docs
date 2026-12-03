---
sidebar_position: 6
title: اختبار حزم OTA قبل الإصدار
description: تحقق من الحزمة الموقّعة محليًا، وافحص بياناتها المحلية، واختبر الفحص والتنزيل والتطبيق على قناة اختبار.
keywords: [اختبار native-update محليًا, bundle verify, قناة اختبار ota, اختبار حزم capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# اختبار حزم OTA قبل الإصدار

استخدم CLI للتحقق من التوقيع محليًا، ثم قناة اختبار مستضافة وتطبيقًا مثبتًا لاختبار سلوك الجهاز. أمر `native-update server start` خادم فحص؛ استجابته على `/api/latest` **ليست** عقد `/v1/updates/check` الخاص بـSDK، لذلك لا يختبر توجيه `serverUrl` إليه تثبيت OTA.

## 1. التحقق من ZIP الموقّع

أنشئ حزمة من بناء الويب ووقّعها، ثم تحقق منها بالمفتاح العام المضبوط في ملف التطبيق الأصلي:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

يثبت نجاح `verify` أن توقيع الأرشيف يطابق ذلك المفتاح العام. ولا يثبت أن JavaScript يعمل، أو أن الخادم سيختار الحزمة الصحيحة، أو أن الجهاز يستطيع تثبيتها.

## 2. فحص مجلد حزم محلي

لفحص قائمة المجلدات ومسارات البيانات الوصفية في CLI، شغّل:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

استخدم `GET /health` و`GET /api/bundles` و`GET /api/latest?channel=test` و`GET /bundles/<filename>` من عميل HTTP محلي. لا ينفّذ هذا الخادم فحص تحديث v5 الموثّق أو مسار التنزيل الموقّع المرتبط بالجهاز. أبقه على localhost ولا تستخدمه خادمًا لتحديث أجهزة المستخدمين.

## 3. اختبار المسار على جهاز فعلي

انشر الحزمة الموقّعة على **قناة اختبار** في الخدمة المستضافة أو خادم آخر يطبّق [عقد API الحالي](/backend/api-contract). ثبّت نسخة اختبار مهيأة بهذه القناة وعنوان الخادم ومعرّف التطبيق ومفتاح API والمفتاح العام للتوقيع. استخدم HTTPS لخادم التحديثات.

على الجهاز، استدعِ استدعاءات الواجهة بالترتيب:

1. `checkForUpdate()`، وافحص ما إذا كانت حزمة الاختبار متاحة.
2. `downloadUpdate()` للحزمة المتاحة، ثم تحقق من نتيجة التنزيل.
3. `applyUpdate()` مع معرّف الحزمة المنزّلة المختارة.
4. بعد عرض التطبيق للحزمة الجديدة، استدعِ `notifyAppReady()` من نقطة تأكيد الجاهزية المعتادة.

لا يفعل `sync()` الأصلي سوى فحص التوفر؛ فلا ينزّل الحزمة أو يجهزها أو يطبقها أو يؤكدها. اختبر تحديثًا ناجحًا وحزمة مرفوضة بتوقيع خاطئ. أبقِ الحزمة المرفوضة بعيدًا عن قنوات الإنتاج.

على Android، افحص `adb logcat` وواجهة التطبيق. وعلى iOS، افحص سجلات الجهاز في Xcode. تأكد من إصدار الحزمة الجارية في التطبيق بعد التطبيق أو إعادة التشغيل، وافحص سجل التثبيت على الخادم عند توفره. اختبار الجهاز لازم للتحقق من تطبيق التحديث والتراجع الأصليين؛ فلا يكفي فحص توقيع CLI أو معاينة الويب.

## صفحات ذات صلة

- [CLI `server start`](/reference/cli/server-start)
- [أول تحديث OTA](/tutorials/first-ota-update)
- [استدعاءات Live Update](/reference/sdk/live-update/methods)

## الصيانة

يصون [فريق Native Update](/about) هذا الدليل.
