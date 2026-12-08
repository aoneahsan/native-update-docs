---
sidebar_position: 3
title: اختيار وقت تطبيق التحديث
description: قارن تدفقي تثبيت حزم Native Update فورًا أو عند بدء التشغيل التالي، وتعرّف إلى حدود فحوص الخلفية.
keywords: [توقيت تحديث native-update, بدء capacitor ota التالي, applyUpdate, downloadUpdate, فحوص الخلفية]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# اختيار وقت تطبيق التحديث

يفصل Native Update بين فحص الحزمة وتنزيلها وتطبيقها. على Android وiOS، يفحص `sync()` توفر إصدار؛ ولا ينزّله أو يطبّقه. يختار تطبيقك وقت التثبيت بعد أن يعيد `checkForUpdate()` تحديثًا متاحًا.

## تدفقا التثبيت المدعومان

| التدفق | استدعاءات SDK بعد توفر تحديث | ما يراه الشخص |
|---|---|---|
| التطبيق الآن | `downloadUpdate()` ثم `applyUpdate(bundle.bundleId)` | تُعاد تهيئة WebView بالحزمة الجديدة، وتُفقد الحالة المحفوظة في الذاكرة. |
| التطبيق عند البدء التالي | `downloadUpdate()` ثم `set({ ...bundle, applyOn: 'next-start' })` | تستمر الجلسة الحالية، وتُحمّل الحزمة الجديدة عند بدء تشغيل جديد. |

يكون البدء التالي أهدأ لمعظم التطبيقات. اعرض تقدم التنزيل ووضّح متى سيبدأ الإصدار الجديد. أما إجراء «حدّث الآن» الذي يختاره المستخدم أو الإصلاح العاجل، فيمكن تطبيقه بعد اكتمال التنزيل والتحقق. احفظ أي عمل قد يُفقد عند إعادة التحميل.

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

للتطبيق في الجلسة الحالية، استبدل `set()` بـ`await NativeUpdate.applyUpdate(bundle.bundleId)` بعد توضيح ما سيحدث للمستخدم.

## وظيفة `updateStrategy`

يتضمن نوع التهيئة `updateStrategy`، وقد تقترح أمثلة قديمة قيمًا مثل `on-app-resume` أو `manual`. هذه القيم ليست سياسة تثبيت تلقائي مشتركة بين التنفيذ الحالي لـ`sync()` على Android وiOS. لا تعتمد على `updateStrategy` لتنزيل إصدار أو تجهيزه أو تطبيقه. استخدم الاستدعاءات الصريحة أعلاه واختبر التوقيت المختار في تطبيقك.

## فحوص الخلفية

يجدول `enableBackgroundUpdates()` فحوص توفر التحديث ضمن حدود نظام التشغيل. تبلغ عمليات الخلفية الحالية على Android وiOS بتوفر التحديث؛ ولا تنزّل حزمة Live Update مسبقًا حتى عند ضبط `autoInstall`. لذلك يفيد الفحص في الواجهة عند بدء التطبيق أو العودة إليه، ثم يقرر التطبيق التنزيل والتطبيق.

## اختيار عملي

1. استدعِ `checkForUpdate()` عند بدء التطبيق أو العودة إليه.
2. عند توفر إصدار، اعرض طلب التحديث أو حالة التقدم المناسبة.
3. نزّل الحزمة باستخدام `downloadUpdate()`.
4. استخدم `set({ ...bundle, applyOn: 'next-start' })` للانتقال لاحقًا، أو `applyUpdate()` عندما تكون إعادة التحميل الفورية متوقعة.
5. استدعِ `notifyAppReady()` بعد عرض التطبيق المحدّث بنجاح، كي يميّز التراجع بعد فشل البدء بين التشغيل السليم والتعطل.

راجع [كيف تعمل تحديثات OTA](./how-ota-updates-work.md) و[استدعاءات Live Update](/reference/sdk/live-update/methods) و[نظرة عامة على فحوص الخلفية](/reference/sdk/background-update/overview) لدورة الحياة الكاملة.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
