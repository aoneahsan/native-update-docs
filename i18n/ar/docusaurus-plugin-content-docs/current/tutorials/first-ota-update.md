---
sidebar_position: 1
title: أول تحديث OTA
description: انشر حزمة ويب موقّعة على قناة اختبار، ثم افحصها ونزّلها وطبّقها وأكّد تشغيلها على جهاز Capacitor 9.
keywords: [درس native-update, Capacitor 9 OTA, أول تحديث مباشر]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# أول تحديث OTA

ينشر هذا الدرس تغييرًا واحدًا في الويب عبر الهواء إلى بناء اختبار. تحتاج إلى تطبيق Capacitor 9 يعمل، وجهاز اختبار Android أو iOS، وحساب في [خدمة Native Update المستضافة](https://nativeupdate.aoneahsan.com). يجب أن يعمل خادم التحديثات عبر HTTPS. أبقِ التجربة الأولى على قناة اختبار حتى تتحقق من المسار كاملًا قبل نشره للمستخدمين.

## 1. تجهيز التطبيق ومفتاح التوقيع

ثبّت الإضافة وزامن المشروع الأصلي:

```bash
yarn add native-update
npx cap sync
```

أنشئ زوج مفاتيح RSA خارج المستودع. يوقّع المفتاح الخاص الحزم؛ ولا يتلقى التطبيق سوى المفتاح العام:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

أنشئ تطبيقًا في لوحة التحكم المستضافة، وانسخ **معرّف التطبيق UUID** الذي يصدره الخادم و**مفتاح API للتطبيق** المستخدم في فحص الجهاز. معرّف الحزمة الأصلية في `capacitor.config.ts` منفصل عنه. أنشئ **رمز وصول للإدارة** للنشر عبر CLI، وقدّمه في `NATIVE_UPDATE_TOKEN` من الطرفية أو مخزن أسرار. لا تحفظ المفتاح الخاص في المستودع.

## 2. التهيئة مرة عند بدء التطبيق

مرّر حقول `PluginInitConfig` مباشرةً. يتضمن عنوان الخادم المستضاف `/api`؛ ويضيف SDK المسار `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // hosted dashboard app_id
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

قدّم نص PEM الخاص بـ`VITE_NATIVE_UPDATE_PUBLIC_KEY` في بيئة البناء. مفتاح API مرتبط بالتطبيق، وينبغي تقييده بالأصول أو هويات التطبيقات المسموحة من لوحة التحكم؛ راجع [تقييد مفتاح API](/how-to/restrict-api-keys).

استدعِ `notifyAppReady()` بعد عرض التطبيق بنجاح. يجب أن تؤكد الحزمة الجديدة بدءًا سليمًا؛ وقد يؤدي تكرار بدء التشغيل دون تأكيد إلى التراجع.

## 3. البناء والتوقيع والتحقق والنشر

ابنِ تطبيق الويب، ثم شغّل CLI من مشروع التطبيق:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

يصرّح رمز الإدارة لأمر `deploy`، بينما يصرّح مفتاح API للتطبيق بفحوص الجهاز. يثبت نجاح فحص التوقيع المحلي تطابق المفاتيح مع الأرشيف، لكن يظل اختبار الجهاز لازمًا.

## 4. اختبار المسار على الجهاز

ثبّت ملف تطبيق الاختبار المهيأ بقناة `test`. عند لحظة مناسبة في واجهته، نفّذ التدفق الصريح:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

بعد أول عرض ناجح للحزمة الجديدة، استدعِ `NativeUpdate.notifyAppReady()`. تحقق من إصدار التطبيق الظاهر وسجل التثبيت في لوحة التحكم المستضافة. على Android افحص `adb logcat`، وعلى iOS افحص سجلات الجهاز في Xcode. يفحص `sync()` التوفر فقط على المنصات الأصلية ولا يحل محل استدعاءات التنزيل والتطبيق.

إذا لم يُعرض تحديث، فتأكد من معرّف التطبيق والقناة وقيود مفتاح API وحارس الإصدار الأصلي وأن إصدار الحزمة أحدث من المثبّت. وإذا فشل التحقق، فتأكد من أن المفتاح العام في الملف الأصلي يطابق المفتاح الخاص المستخدم في `bundle sign`. أبقِ قناة الاختبار منفصلة عن الإنتاج أثناء حل المشكلة.

## الخطوة التالية

- [البدء السريع](/getting-started/quick-start) لمستمعات الأحداث وتوقيت التطبيق.
- [اختبار الحزم قبل الإصدار](/how-to/test-bundles-locally) لفحوص الرفض والتراجع.
- [استدعاءات Live Update](/reference/sdk/live-update/methods) لتواقيع الاستدعاءات.

## الصيانة

يصون [فريق Native Update](/about) هذا الدرس.
