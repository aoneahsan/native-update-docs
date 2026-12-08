---
sidebar_position: 5
title: تحديث التطبيق — الإعدادات
description: طريقة وصول إعدادات تحديث التطبيق إلى تنفيذ Android وiOS والويب في v5.
keywords: [AppUpdateConfig, Native Update, appStoreId, packageName, إعداد التحديث]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# تحديث التطبيق — الإعدادات

`AppUpdateConfig` هو قسم `appUpdate` ضمن `UpdateConfig`. مرر هذا الشكل إلى `NativeUpdate.configure()` **قبل** استدعاء أي دالة أخرى في SDK. تتلقى جسور Android وiOS الأصلية القسم المتداخل. يحوله تنفيذ الويب إلى كائن تهيئة مسطح ويحتفظ فقط بـ `appStoreId` و`packageName`.

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

تقبل `NativeUpdate.initialize()` نوعًا مختلفًا هو `PluginInitConfig`، حيث يقع `appStoreId` و`packageName` في الجذر. لا تقبل قسم `appUpdate` المحدد نوعيًا. على المنصات الأصلية، لا تُهيأ وحدة تحديث التطبيق إلا من القسم المتداخل الممرر إلى `configure()`؛ فلا تفترض أن المعرّفات المسطحة تغير سلوك المتجر الأصلي. تتطلب إعادة الإعداد بعد التهيئة استدعاء `reset()`.

## وظيفة كل حقل

| الحقل | Android | iOS | الويب |
|---|---|---|---|
| `appStoreId` | لا يؤثر في فحص Play داخل التطبيق. | يقرأ فاتح المتجر الأصلي `AppStoreId` من Info.plist أو من `openAppStore({ appId })` الصريحة؛ ولا يقرأ هذا الحقل المتداخل. يبحث فحص الإصدار باستخدام معرّف حزمة التطبيق المثبت. | تمرره `configure()` إلى التهيئة المسطحة، لكن مدير تحديث التطبيق على الويب لا يستخدمه لفحص الإصدار حاليًا. |
| `packageName` | يختار فاتح المتجر الأصلي حزمة التطبيق المثبت افتراضيًا، ويقبل `openAppStore({ appId })`؛ ويفحص Play التطبيق المثبت. | لا أثر. | يُمرر إلى التهيئة المسطحة، ولا يستخدمه مدير الويب الحالي لفحص الإصدار. |
| `minimumVersion` | لا يستخدمه فحص Play. | إذا كان الإصدار المثبت أدنى منه، تعيد `getAppUpdateInfo()` أولوية 5. لا يجعل إصدارًا غير متاح في App Store متاحًا. | لا تمرره `configure()`. |
| `updatePriority` | يقدم Play الأولوية بنفسه؛ ولا تُستخدم هذه القيمة. | لا تُستخدم؛ وقد تنشأ الأولوية 5 من `minimumVersion`. | لا تمرره `configure()`. |
| `storeUrl.ios` | لا يُستخدم. | يستطيع فاتح المتجر الأصلي استخراج معرّف App Store من هذا الرابط. | لا تمرره `configure()`. |
| `storeUrl.android` | لا يستخدمه فاتح المتجر الأصلي. | لا يُستخدم. | لا تمرره `configure()`. |
| `checkOnAppStart` | لم يُنفذ فحص تلقائي بهذا الخيار. | لم يُنفذ فحص تلقائي بهذا الخيار. | لا تمرره `configure()`. |
| `allowDowngrade` | لا يستخدمه فحص Play. | لا يستخدمه البحث في App Store. | لا تمرره `configure()`. |

يحفظ جسر Android الإعدادات المتداخلة، لكن Google Play يقرر توفر التحديث وتدفقات التحديث المسموحة وأولويتها. ويفحص جسر iOS قائمة Apple باستخدام معرّف حزمة التطبيق المثبت.

## تطبيق سياسة الإصدار في التطبيق المضيف

استدعِ `getAppUpdateInfo()` صراحةً عند بدء التطبيق أو عودته إلى الواجهة. إذا اشترط منتجك ثنائيًا أحدث، فطبّق القاعدة في التطبيق المضيف، واعرض `performImmediateUpdate()` عندما يسمح Play، أو `openAppStore({ appId })` لوجهة المتجر الصحيحة. لا تنشئ الحقول أعلاه حاجز تحديث إلزاميًا وحدها.

راجع [دوال تحديث التطبيق](./methods.md) و[استراتيجيات التحديث](../../../concepts/update-strategies-compared.md).

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
