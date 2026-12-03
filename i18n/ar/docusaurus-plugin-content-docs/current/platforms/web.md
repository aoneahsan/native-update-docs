---
sidebar_position: 3
title: دليل منصة الويب
description: كيف يتصرف Native Update في المتصفح، وكيف يتلقى تطبيق ويب منشور بناءً جديدًا.
keywords: [native-update web, capacitor web, تحديثات service worker, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# دليل منصة الويب

يستخدم المتصفح تنفيذ الويب للإضافة بدل الجسر الخاص بـAndroid أو iOS. يسمح ذلك باستدعاء شيفرة التطبيق المشتركة أثناء تطوير الويب ونشره، لكن مسار التحديث يختلف عن OTA الأصلي.

## فحوص التحديث

على الويب، يفحص `getLatest()` تسجيل عامل الخدمة الحالي بحثًا عن عامل منتظر. يعرض `checkForUpdate()` النتيجة ببنية التوفر المعتادة. يطلب `sync()` تحديث التسجيل، وإذا وجد عاملًا منتظرًا يرسل إليه `SKIP_WAITING` ويعيد `UPDATE_AVAILABLE`. لا يجلب ZIP لحزمة أصلية ولا يفكّه.

نشر الويب هو مصدر ملفات المتصفح الجديدة. يستطيع عامل PWA بلا تخزين مؤقت تولي علامات التبويب المفتوحة عند جهوز البناء الجديد؛ وعلى التطبيق إعادة جلب البيانات الحالية دون فرض إعادة تحميل الصفحة. سجّل ذلك العامل في مسار بدء تطبيق الويب. لا تفحص التحديثات دوريًا بـ`setInterval`، ولا تعتمد على `sync()` لتثبيت حزمة أصلية داخل المتصفح.

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // The app's service worker handles takeover; refresh data as needed.
}
```

## استدعاءات المتصفح الأخرى

تحتفظ `current()` و`list()` و`set()` و`delete()` بقائمة محلية لحزم المتصفح من أجل توافق SDK، لكنها لا تستبدل ملفات الويب المنشورة. يعلّم `notifyAppReady()` الحزمة المحاكاة الحالية بأنها سليمة. يعيد `reload()` تحميل صفحة المتصفح إذا استدعاه التطبيق المضيف صراحةً.

يعيد `getAppUpdateInfo()` عدم توفر تحديث للملف الأصلي من المتجر على الويب. ولا تتوفر فيه `performImmediateUpdate()` و`startFlexibleUpdate()` و`completeFlexibleUpdate()`. لا يستطيع `requestReview()` عرض صفحة تقييم متجر أصلية؛ تعيد نتيجته `shown: false` و`displayed: false`. استخدم رابط متجر خاصًا بتطبيقك إذا احتجت إلى مسار تقييم من الويب.

يقبل `configure({ config })` بنية تهيئة الإضافة. يجب أن يستخدم عنوان خادم التحديثات HTTPS عند الحاجة إليه. لا تُحفظ المفاتيح الحساسة بين جلسات المتصفح؛ مرّرها عند كل تهيئة. يعرض `getSecurityInfo()` إعدادات الأمان، لا بصمة مفتاح.

## اختبار المسار الصحيح

للوِب، ابنِ الخرج الفعلي وقدّمه، ثم تحقق من عامل الخدمة واستجابة الشبكة بعد نشر جديد. ولتنزيل حزمة على Android أو iOS والتحقق من توقيعها وتفعيلها والتراجع بعد فشل البدء، اختبر على بناء أصلي. يخدم أمر CLI `server start` البيانات الوصفية للفحص، وليس خادم تحديث أجهزة v5.

راجع [استدعاءات Live Update](/reference/sdk/live-update/methods) و[نظرة عامة على فحوص الخلفية](/reference/sdk/background-update/overview) لعقود المنصات.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
