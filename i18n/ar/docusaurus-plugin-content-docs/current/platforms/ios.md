---
sidebar_position: 2
title: دليل منصة iOS
description: إعداد Native Update في تطبيق Capacitor على iOS، بما يشمل Info.plist والمهام الخلفية وATS وبيان الخصوصية ومراجعات المتجر والتحقق على الجهاز.
keywords: [Native Update iOS, Capacitor OTA, BGTaskScheduler, SKStoreReviewController, تحديثات iOS الخلفية]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# دليل منصة iOS

تعمل `native-update` على iOS إضافةً لـ Capacitor مكتوبة بلغة Swift. تصل SDK إلى iOS عبر جسر Capacitor. تحتاج المهام الخلفية إلى قدرات يعلنها التطبيق المضيف، وتستخدم روابط App Store وطلبات التقييم واجهات النظام. يشرح هذا الدليل إعداد التطبيق والفحوص اللازمة على الجهاز.

اتبع الترتيب الآتي عند إعداد مشروع جديد: هدف النشر والاعتماديات، إضافات `Info.plist`، بيان الخصوصية، اعتبارات مراجعة App Store، ثم التحقق باستخدام TestFlight وXcode.

## هدف النشر والاعتماديات

تطلب `NativeUpdate.podspec` القيمة `ios.deployment_target = '16.0'`. ينبغي أن يطابقها ملف `ios/App/Podfile` في التطبيق المضيف أو يتجاوزها. اختُبر الإصدار 5.2.0 على محاكي iOS؛ جرّب تطبيقك المحدَّث على جهاز فعلي قبل إصداره.

تعتمد الإضافة على حزمة واحدة هي [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9 لفك ضغط الحزم، ويجلبها SPM أو CocoaPods تلقائيًا. يعمل مسارا Swift Package Manager (`File → Add Package Dependencies` في Xcode 15 أو أحدث) وCocoaPods القديم. يفضّل Capacitor 9 مسار SPM، وتدعم الإضافة كليهما. مع SPM:

```
File → Add Package Dependencies → choose the `native-update` package
```

ومع CocoaPods:

```bash
cd ios/App
pod install
```

يشغّل `npx cap sync ios` المسار الذي أعددته. قد ينجح الجمع بين SPM وCocoaPods لحزم Capacitor الأساسية، لكنه يسبب تعارضات في مسارات الترويسات مع `native-update`؛ اختر مسارًا واحدًا لهذه الإضافة.

## إضافات Info.plist

إذا فعّلت الفحص الخلفي، فأضف معرّف المهمة ووضع تحديث التطبيق في الخلفية إلى `ios/App/App/Info.plist` الخاص بالتطبيق المضيف. يقرأ iOS هذا الملف لتحديد قدرات وقت التشغيل.

### BGTaskSchedulerPermittedIdentifiers

تستخدم ميزة التحديث الخلفي `BGTaskScheduler` على iOS 13 أو أحدث. لا يشغّل iOS مهمة خلفية إلا إذا ظهر معرّفها في قائمة السماح هذه. ومن دونها، يعيد كل استدعاء `BGTaskScheduler.shared.submit()` القيمة `.notPermitted`، فلا تحدث فحوص الخلفية.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

يتيح المعرّف تسجيل المهمة الخلفية. يفحص تدفق `BGAppRefreshTask` الحالي توفر التحديث فقط؛ ولا ينزّل حزمة Live Update أو يطبّقها. يقرر iOS موعد تشغيل المهمة.

إذا غيّرت معرّفات الإضافة في نسخة متفرعة منها، فحدّث هذا المفتاح وثوابت `BackgroundUpdatePlugin.swift` معًا؛ يجب أن تتطابق القيم حرفيًا وإلا يرفض iOS التسجيل. ويؤدي تغييرها أيضًا إلى ترك المهام المجدولة سابقًا من دون معرّف صالح حتى تعيد الأجهزة جدولتها عند التشغيل التالي.

### UIBackgroundModes

تستخدم ميزة التحديث الخلفي الحالية `BGAppRefreshTask` وتتطلب وضع `fetch`. لا تسجّل `BGProcessingTask`.

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

فعّل قدرة جلب المحتوى أو تحديث التطبيق في الخلفية من لوحة Signing & Capabilities في Xcode، وتحقق من قيمة `UIBackgroundModes` في التطبيق المبني.

لا تحتاج هذه الواجهة إلى قدرة «Remote notifications». إن فعّلت إشعار توفر تحديث على iOS، فهو إشعار محلي يُنشَر بعد فحص الخلفية، ولا يستخدم APNs. اطلب إذن الإشعارات المحلية قبل الاعتماد عليه.

يجب تسجيل المهمة الخلفية عند بدء تشغيل التطبيق، حتى يتمكن iOS من إجراء الفحص حتى عندما يفتح التطبيق من دون شاشة:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

تستخدم الإضافة URLSession عبر HTTPS لتنزيل الحزم. تفعّل Apple App Transport Security (ATS) افتراضيًا، فتمنع HTTP العادي. يضبط ملف `Info.plist` الخاص بإطار الإضافة، لا التطبيق المضيف، كل خيارات `NSAllowsArbitraryLoads*` على `false` صراحةً كطبقة حماية إضافية.

يشغّل أمر CLI `server start` خادمًا محليًا للمعاينة، وليس خادم تحديث أجهزة متوافقًا مع v5. لن يجعله استثناء ATS متوافقًا مع SDK الأصلية. استخدم الخدمة المستضافة أو خادم HTTPS ينفذ [عقد API](/backend/api-contract) لاختبارات الأجهزة.

### نص طلب التحديث (اختياري)

تستخدم الإضافة `SKStoreReviewController` لطلب تقييم التطبيق، ويعرض النظام نصوصه. لا تعرض الإضافة نافذة تحديث يتحكم فيها iOS؛ فلا توفر Apple واجهة «تحديث داخل التطبيق» مماثلة لواجهة Android. إذا أردت عرض رسالة مخصصة قبل فتح App Store، فأظهرها في واجهة React أو Vue الخاصة بتطبيقك، ثم استدعِ `NativeUpdate.openAppStore()` بعد موافقة المستخدم.

## بيان الخصوصية (iOS 17.4 أو أحدث)

تطلب Apple بيان خصوصية يعلن استخدام واجهات API التي تتطلب سببًا محددًا. بدءًا من 5.2.0 تحمل الإضافة ملف `PrivacyInfo.xcprivacy` الخاص بها مع البندين أدناه، ويضيفه Xcode إلى تقرير خصوصية التطبيق. أما التطبيق الذي يستخدم إصدارًا أقدم فيعلنهما في بيانه الخاص. راجع [توثيق Apple لبيانات الخصوصية](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).

تستخدم شيفرة iOS فئتين تنطبقان على هذا المثال:

`NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`): تخزّن الإضافة حالة غير حساسة، مثل وقت آخر مزامنة. رمز السبب `CA92.1` للوصول إلى معلومات التطبيق نفسه.

`NSPrivacyAccessedAPICategoryFileTimestamp` (واجهات وقت الملفات): تتحقق الإضافة من وقت تعديل ملفات الحزمة أثناء التثبيت. رمز السبب `C617.1` للاستخدام داخل حاوية التطبيق أو مجموعته.

ضع ملف `PrivacyInfo.xcprivacy` الخاص بالتطبيق المضيف داخل `ios/App/App/`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

راجع التطبيق وكل SDK مضمنة بحثًا عن واجهات أخرى تتطلب سببًا. استخدم تقرير الخصوصية الذي يولده Xcode ونتيجة رفع الأرشيف في App Store Connect للتحقق من التصريح النهائي؛ إذ تعتمد متطلبات التطبيق الكاملة على اعتمادياته الأخرى أيضًا.

## حدود عرض SKStoreReviewController

تستدعي `requestReview()` في الإضافة الدالة `AppStore.requestReview(in:)`. الحد الموثق من Apple هو 3 مرات عرض للمستخدم خلال 365 يومًا لكل تطبيق. يطبّق iOS هذا الحد بنفسه؛ وقد لا يعرض الطلب الرابع أو ما بعده شيئًا.

تضيف الإضافة شروطًا قابلة للضبط عبر `AppReviewConfig`:

- `minimumLaunchCount` (الافتراضي 3): عدد مرات تشغيل التطبيق قبل طلب التقييم.
- `minimumDaysSinceInstall` (الافتراضي 7): الأيام منذ أول تشغيل.
- `minimumDaysSinceLastPrompt` (الافتراضي 90): أدنى مدة بين طلبين ترسلهما الإضافة. لا تضمن هذه القيمة ظهور نافذة النظام.

لا يقدم iOS نتيجة برمجية تؤكد ظهور النافذة. يعيد الاستدعاء الأصلي الناجح `shown: true` والاسم التوافقي `displayed: true`، لكنهما لا يثبتان أن المستخدم رأى النافذة. تعامل مع الطلب بوصفه محاولة قد يقرر النظام عدم عرضها.

راجع [مرجع SDK ← تقييم التطبيق ← نظرة عامة](/reference/sdk/app-review/overview) لإعدادات العرض وموضع الاستدعاء المقترح.

## الامتثال لإرشادات مراجعة App Store

تقيّد [الفقرة 2.5.2 من إرشادات مراجعة App Store](https://developer.apple.com/app-store/review/guidelines/) الشيفرة المنزّلة التي تضيف ميزات التطبيق أو تغيّر وظائفه. استخدام `WKWebView` لا يعني الموافقة العامة على كل حمولة OTA. أبقِ النسخة الأصلية المقدمة للمتجر صالحة للعمل، واحصر حمولات OTA في التغييرات المسموح بها بموجب الإرشادات الحالية، وراجع كل إصدار مخطط قبل نشره.

هناك حدّان ينبغي مراعاتهما:

تستبدل الإضافة ملفات الويب فقط: HTML وCSS وJS والخطوط والصور. لا تستبدل ثنائيات Swift الأصلية؛ فبيئة iOS المعزولة تمنع التطبيق من تنفيذ ثنائيات عشوائية من تخزينه. قد يقبل أمر إنشاء الحزمة ملف `.dylib` أو شيفرة أصلية مترجمة لأنه يضغط الملفات المحددة، لكن تحميل الثنائي سيفشل وقت التشغيل عند رفض iOS له.

حقل `min_native_version` هو الوسيلة المعتمدة لتنسيق شيفرة JavaScript التي تعتمد على قدرات أصلية جديدة. انشر نسخة المتجر الأصلية أولًا، وبعد انتشارها المناسب انشر حزمة OTA بقيمة `min_native_version` الموافقة لإصدارها. تتجاوز النسخ الأقدم الحزمة تلقائيًا.

تحقق من خطرين في التطبيق المضيف: ألا تغيّر الشيفرة المنزّلة وظائف التطبيق بما يخالف الإرشادات، وألا تكون النسخة المقدمة للمتجر غير مكتملة أو عاجزة عن العمل قبل أول تحديث. اختبر التشغيل الأول حين يتعذر فحص التحديثات.

## استخدام Keychain

يُقدَّم مفتاح التوقيع **العام** في إعدادات تهيئة التطبيق. لا توجد دالة `setSigningKey()`، ولا تجلب SDK مفتاح ثقة بديلًا من خادم التحديث. عند تثبيت التطبيق على جهاز بديل، يتلقى المفتاح العام المضبوط في ثنائي التطبيق. احتفظ بالمفتاح **الخاص** خارج التطبيق. يتطلب تغيير المفتاح العام الموثوق إصدارًا أصليًا جديدًا؛ راجع [تدوير مفاتيح التوقيع](/how-to/rotate-signing-keys).

## التحقق عبر TestFlight وXcode

يفيد التحقق على iOS خصوصًا في طلب التقييم ومسار التحقق من توقيع الحزمة:

اختبر طلب التقييم في نسخة تطوير. يوضح [توثيق StoreKit من Apple](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) أن نافذة التقييم تظهر في وضع التطوير، بينما لا تظهر في النسخ الموزعة عبر TestFlight. وقد يكبتها النظام في الإنتاج؛ ولا تثبت نتيجة `shown` ظهور الواجهة.

تحقق من توقيع الحزمة بالأمر `npx native-update bundle verify` مع المفتاح العام المضبوط في التطبيق المضيف. يفشل التحقق إذا لم يطابق مفتاح التوقيع الخاص، بصرف النظر عن طريقة توزيع ثنائي التطبيق. لا تقرأ SDK ملف `native-update.config.js` باسمه؛ بل يجب أن يمرر التطبيق المضيف مفتاح الثقة عند التهيئة.

مرشحات مفيدة لسجلات Console.app أثناء التصحيح، مع اختيار عملية التطبيق:

- `native-update`: تبدأ به رسائل سجل الإضافة.
- `BGTaskScheduler`: يعرض تسجيل المهام الخلفية وأخطاء جدولتها؛ افحص المعرف ووضع الخلفية في `Info.plist` المبني إذا لم تحدث الفحوص.
- `SKStoreReviewController`: يفيد في تتبع الطلبات، لكنه لا يثبت أن مستخدمًا بعينه رأى النافذة.

## ما الذي لا تفعله الإضافة على iOS؟

**بدء التحديث بإشعار دفع:** يمكن للإضافة عرض إشعار محلي بتوفر تحديث بعد فحص خلفي على Android أو iOS. لكنها لا تستقبل دفعات APNs ولا تستخدم إشعار دفع لبدء تنزيل OTA. أضف هذا الربط في التطبيق المضيف إذا احتجته.

**فرض تحديث نسخة المتجر:** لا يوفر iOS مسار تثبيت داخل التطبيق مماثلًا لـ Play. تقارن `getAppUpdateInfo()` إصدار الثنائي المثبت بنتيجة البحث في App Store، وتفتح `performImmediateUpdate()` المتجر على iOS. يقرر التطبيق المضيف ما إذا كان سيمنع الوصول عند تثبيت نسخة أصلية قديمة.

**دعم watchOS أو tvOS أو visionOS:** تُبنى الإضافة لـ iOS فقط. لم تُختبر على امتدادات watchOS في Capacitor؛ افتح مشكلة إذا احتجت هذا الدعم.

## اختبار أولي على iOS

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

شغّل التطبيق على محاكي أو جهاز وتحقق مما يلي:

تعيد `NativeUpdate.sync()` عند بدء التشغيل نتيجة `SyncResult` مع حالة مثل `UP_TO_DATE` أو `UPDATE_AVAILABLE`. تفحص `sync()` الأصلية التوفر من دون تنزيل أو تطبيق. راجع النتيجة وسجلات الجهاز بحثًا عن أخطاء.

يكتمل `NativeUpdate.notifyAppReady()` من مسار التشغيل نفسه بلا خطأ. كما في Android، يؤدي إغفالها إلى بقاء SDK في حالة انتظار تأكيد السلامة.

للتحقق النهائي من جدولة المهام الخلفية، استخدم جهازًا حقيقيًا. فعّل التحديثات الخلفية، وغادر التطبيق، وافحص تسجيل المهمة ونتائج فحص التوفر. يقرر iOS موعد تشغيل المهمة المجدولة. وفي نسخة تطوير متصلة بـ Xcode، يمكن محاكاة تشغيل المعرف عبر LLDB:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

استخدم محدد التصحيح الخاص هذا في نسخة تطوير متصلة بـ Xcode فقط.

## الخطوة التالية

- [دليل منصة Android](./android.md).
- [مرجع SDK ← التحديث الخلفي ← نظرة عامة](/reference/sdk/background-update/overview) لنموذج الجدولة على المنصتين.
- [مرجع SDK ← تقييم التطبيق ← نظرة عامة](/reference/sdk/app-review/overview) لاختيار موضع استدعاء طلب التقييم.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
