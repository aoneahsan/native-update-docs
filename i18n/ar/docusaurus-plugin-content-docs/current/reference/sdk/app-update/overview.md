---
sidebar_position: 1
title: تحديث التطبيق — نظرة عامة
description: تجمع واجهة تحديث التطبيق تدفقات Google Play داخل التطبيق وفحص إصدار App Store على iOS في واجهة واحدة لتحديث ثنائي تطبيق Capacitor.
keywords: [Native Update, تحديث التطبيق, Play In-App Updates, App Store, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تحديث التطبيق — نظرة عامة

**تجمع واجهة تحديث التطبيق في `native-update` تحديثات Google Play داخل التطبيق وفحص إصدار App Store على iOS.** يستطيع Android بدء تحديث يديره Play من داخل التطبيق، بينما يفتح iOS صفحة App Store للتثبيت. تتطلب الإصلاحات التي تغير الشيفرة الأصلية ثنائيًا جديدًا عبر المتجر؛ ولا تستطيع Live Update تسليمها.

تقدم هذه الصفحة النموذج العام. للتفاصيل:

- [الدوال](./methods.md): خمس دوال مع توقيعات TypeScript.
- [الأنواع](./types.md): `AppUpdateInfo` و`OpenAppStoreOptions`.
- [الأحداث](./events.md): سبعة أحداث لدورة التحديث.
- [الإعدادات](./config.md): حقول `AppUpdateConfig`.

## متى تستخدم تحديث التطبيق؟

| المطلوب | هل يناسبه هذا المسار؟ | ملاحظات |
|---|---|---|
| طلب تثبيت إصلاح خطير في الشيفرة الأصلية | ✅ نعم | استخدم `performImmediateUpdate()` إذا أعاد Android `immediateUpdateAllowed`، ووجّه مستخدمي iOS إلى App Store. |
| تنزيل تحديث غير عاجل في الخلفية | ✅ نعم، على Android فقط | استخدم `startFlexibleUpdate()`. |
| فتح صفحة التطبيق في المتجر | ✅ نعم، على المنصات المختلفة | تعمل `openAppStore()` على جميعها. |
| تحديث JavaScript أو ملفات الويب فقط | ❌ لا | استخدم [تحديث الويب](../live-update/overview.md). |
| دفع ملف التحديث بنفسك | ❌ لا | تبدأ هذه الواجهة تدفقات تديرها المتاجر فقط. |

## سلوك المنصات

توفر المتاجر واجهات مختلفة، وتجمعها الإضافة في واجهة واحدة:

| الدالة | Android (Play Core) | iOS (App Store) | الويب |
|---|---|---|---|
| `getAppUpdateInfo()` | تعيد الإصدار المتاح والأولوية وتدفقات Play المسموحة. | تفحص إصدار App Store بمعرّف حزمة التطبيق. | تفيد بعدم وجود تحديث ثنائي عبر المتجر. |
| `performImmediateUpdate()` | تطلب مسار Play الفوري. | تفتح App Store؛ فلا يوجد تثبيت مماثل داخل تطبيق iOS. | لا يحدث تثبيت أصلي من المتجر. |
| `startFlexibleUpdate()` | تبدأ تدفق Play المرن: تنزيل خلفي ثم طلب أمامي. | **غير مدعومة** وتعيد `PLATFORM_NOT_SUPPORTED`. | **غير مدعومة.** |
| `completeFlexibleUpdate()` | تطلب من Play إكمال تثبيت تحديث مرن منزّل. | **غير مدعومة.** | **غير مدعومة.** |
| `openAppStore()` | تفتح رابط Play لاسم `packageName` المضبوط. | تفتح رابط App Store لمعرّف `appStoreId` المضبوط. | تفتح صفحة المتجر على الويب في تبويب جديد. |

مثال عند توفر إصلاح خطير في الشيفرة الأصلية:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## أولويات التحديث على Android

تحدد Play In-App Updates أولوية من 0 إلى 5 لكل إصدار؛ والقيمة الأعلى أشد إلحاحًا. يعيد Android قيمة Play في `AppUpdateInfo.updatePriority`. وقد يعيد iOS القيمة 5 إذا تجاوز `minimumVersion` المضبوط إصدار التطبيق المثبت. يقرر تطبيقك ما يعرضه وما إذا كان يمنع الوصول:

| الأولوية | الاستخدام المعتاد | الواجهة المقترحة |
|---|---|---|
| 0 | لا إلحاح | تجاوز الطلب حتى الإصدار التالي. |
| 1–2 | تحسينات وإصلاحات طفيفة | شريط هادئ يمكن إغلاقه. |
| 3 | إصلاحات مهمة | رسالة يمكن للمستخدم تأجيلها مرة. |
| 4 | إصلاحات خطيرة | اطلب التحديث واختر تدفق Play مسموحًا. |
| 5 | سلامة البيانات أو الأمان | اطلب تدفق Play الفوري عند السماح، وطبّق الحد الأدنى للإصدار في تطبيقك. |

اضبط أولوية Android في إصدار Play. لا يتلقى iOS أولوية Play؛ وقد يعيد بحث App Store عدد `clientVersionStalenessDays`، ويمكن لـ `minimumVersion` المضبوط في الإضافة جعل الأولوية المعادة 5. لا يفرض أي من الحقلين حاجز وصول في التطبيق وحده.

## تسلسل القرار

```mermaid
sequenceDiagram
    participant App as تطبيق Capacitor الخاص بك
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: بحث في Play Core / iTunes
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android، التحديث الفوري متاح
        App->>SDK: performImmediateUpdate()
        SDK->>Store: يفتح تحديثًا يغطي الشاشة
        Store-->>App: يتولى Play التثبيت
    else غير عاجل (Android، مرن)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: تنزيل في الخلفية
        SDK-->>App: أحداث appUpdateProgress
        Store-->>SDK: حدث appUpdateReady
        App->>SDK: completeFlexibleUpdate()
    else iOS أو المسار البديل
        App->>SDK: openAppStore()
        SDK->>Store: رابط مباشر إلى المتجر
    end
```

## ما يحتاجه كل تدفق

1. **وجهة متجر صحيحة:** يمكن لـ Android استخدام اسم الحزمة المثبتة. يحتاج iOS معرّف App Store من الاستدعاء أو `storeUrl.ios` أو إعداد `AppStoreId` في التطبيق؛ راجع [الإعدادات](./config.md).
2. **سياسة حد أدنى للإصدار إن لزمت:** تقدم أولوية Play و`minimumVersion` على iOS إشارات، لكن على التطبيق المضيف تنفيذ أي منع وصول بنفسه.
3. **مسار احتياطي إلى `openAppStore()`:** التحديثات الفورية والمرنة خاصة بـ Android. على iOS يُفتح App Store؛ صمم الواجهة مع مراعاة هذا المسار.

## أسئلة شائعة

### لماذا لا يدعم iOS التحديث الفوري أو المرن؟

يفحص تدفق iOS إصدار App Store ويفتح صفحة المتجر للتثبيت. لا يستطيع بدء تثبيت ثنائي فوري أو مرن على طريقة Play.

### ما الفرق بين التحديث الفوري والمرن على Android؟

**الفوري** يطلب من Play عرض تدفق تحديث أمامي. ويسمح **المرن** بالتنزيل بينما يواصل المستخدم العمل، ثم تستدعي `completeFlexibleUpdate()` لطلب التثبيت. يقرر التطبيق المضيف معالجة الإلغاء أو الفشل.

### هل يمكن اكتشاف توفر Play Store؟

تعيد `getAppUpdateInfo()` قيم `updateAvailable: false` و`flexibleUpdateAllowed: false` و`immediateUpdateAllowed: false` على جهاز بلا Play، مثل Huawei بلا GMS أو تثبيت F-Droid. افحص هذه العلامات قبل بدء التدفق.

### هل تعمل الواجهة على tvOS أو watchOS أو wearOS؟

لا؛ تستهدف الإضافة الهواتف والأجهزة اللوحية بنظام iOS أو iPadOS أو Android.

### كيف أختبر التحديث داخل التطبيق قبل النشر للإنتاج؟

استخدم نسخة اختبار موزعة عبر Play مع إصدار أعلى متاح، وجرب التدفق على جهاز حقيقي. اختبر فتح رابط المتجر على iOS بصورة منفصلة. لا تعتبر استجابة بيانات وصفية وهمية دليلًا على نجاح التحديث الأصلي.

### هل تدخل هذه التدفقات ضمن حد طلب تقييم Apple؟

لا. طلبات تحديث التطبيق مستقلة عن طلبات تقييمه. راجع [نظرة عامة على التقييم](../app-review/overview.md) لحدود التقييم.

---

<div className="nu-author-card">
صفحات المرجع من فريق Native Update. مصدر التعريفات: <code>src/definitions.ts</code> في مستودع الإضافة. هل وجدت اختلافًا؟ <a href="https://nativeupdate.aoneahsan.com/contact">أخبرنا</a>.
</div>
