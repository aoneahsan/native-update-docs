---
sidebar_position: 1
title: دليل منصة Android
description: إعداد Native Update في تطبيق Capacitor على Android، بما يشمل الأذونات وبيان التطبيق وWorkManager وPlay Core وقواعد R8 والتوقيع والتحقق قبل النشر.
keywords: [Native Update Android, Capacitor OTA, WorkManager, Play Core, ProGuard]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# دليل منصة Android

تعمل `native-update` على Android إضافةً لـ Capacitor مكتوبة بلغة Kotlin. تصل SDK إلى النظام عبر جسر Capacitor المعتاد، لكن التحديثات الخلفية وتحديثات المتجر داخل التطبيق وطلبات التقييم تتطلب بعض الإعدادات في التطبيق المضيف. تجمع هذه الصفحة ما ينبغي إضافته إلى مشروع Android.

تنقسم التهيئة إلى أربع نواحٍ: نسخة SDK والأذونات، وإضافات بيان التطبيق للخلفية، واعتماديات Play Core، واعتبارات نسخة الإصدار مثل R8 والتوقيع. اتبع ترتيب الأقسام عند إعداد تطبيق جديد.

## نسخ Capacitor وAndroid Gradle

يحدد `android/build.gradle` في الإضافة حد SDK الأدنى 26، ويبني باستخدام SDK 37 وAGP 9.4.1. يوفر AGP دعم Kotlin. تستخدم الإضافة Play Core 2.1.0 للتحديث داخل التطبيق وPlay Review 2.0.2 للتقييم. يحدد التطبيق المضيف `targetSdk` الخاص به، وعليه استيفاء متطلبات Play الحالية.

يدعم الإصدار v5 Capacitor 9 فقط. حافظ على الإصدار الرئيسي نفسه لحزم `@capacitor/core` و`@capacitor/android` و`@capacitor/cli` وبقية الإضافات المتوافقة؛ فمزج الإصدارات سبب شائع لأخطاء `Duplicate class` عند البناء.

## الأذونات المطلوبة

يعلن `android/src/main/AndroidManifest.xml` في الإضافة ستة أذونات تُدمج تلقائيًا في بيان التطبيق المضيف. افهم دور كل منها قبل الإجابة عن أسئلة Play Console. الأولان مطلوبان دائمًا، والأربعة التالية تخص التحديثات الخلفية.

`INTERNET` و`ACCESS_NETWORK_STATE` أذونتان عاديتان تُمنحان عند التثبيت من دون نافذة طلب. تتيح الأولى فحوص HTTPS والتنزيلات، وتتيح الثانية للعامل الخلفي فحص الاتصال.

تخدم `WAKE_LOCK` مهام WorkManager، و`FOREGROUND_SERVICE` نمط الخدمة الأمامية عند استخدامه. يلزم `POST_NOTIFICATIONS` ابتداءً من Android 13 (API 33) لإظهار إشعار توفر تحديث؛ يفحص العامل التوفر ولا ينزّل الحزمة. ويسمح `RECEIVE_BOOT_COMPLETED` لـ WorkManager بإعادة إنشاء المهام بعد إعادة التشغيل.

إذا لم يستخدم تطبيقك التحديث الخلفي، واكتفيت باستدعاء `sync()` من الواجهة الأمامية، فيمكن إزالة الأذونات الأربعة الأخيرة من بيان التطبيق المضيف باستخدام `tools:node="remove"`. تبقى المزامنة الأمامية عاملة.

```xml
<!-- android/app/src/main/AndroidManifest.xml — only if NOT using background updates -->
<uses-permission
    android:name="android.permission.WAKE_LOCK"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.POST_NOTIFICATIONS"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.RECEIVE_BOOT_COMPLETED"
    tools:node="remove" />
```

أضف `xmlns:tools="http://schemas.android.com/tools"` إلى جذر `<manifest>` إن لم يكن موجودًا.

## إضافات البيان للتحديثات الخلفية

إذا استخدمت التحديثات الخلفية، فأضف المقطعين التاليين داخل `<application>` في بيان التطبيق المضيف. يتضمنهما أيضًا `android/manifest-additions.xml` في الإضافة. لا يكفي الدمج التلقائي هنا بسبب عقد الخدمة الأمامية في WorkManager. من دونهما قد تنهار استدعاءات الخلفية بخطأ `ServiceNotFoundException`، أو تظهر أزرار الإشعار من دون استجابة.

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->

<!-- WorkManager foreground service for background updates -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Broadcast receiver for notification action buttons -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

توجّه `tools:node="merge"` أداة دمج البيان إلى دمج سمات الخدمة إذا كان التطبيق يعلنها أيضًا. أما `android:exported="false"` فيمنع وصول التطبيقات الخارجية إلى المستقبل، وهو مطلوب للمكوّنات ذات مرشح النية ابتداءً من Android 12 (API 31).

## قيود WorkManager

تجدول `enableBackgroundUpdates()` طلب `PeriodicWorkRequest`. تنطبق عليها قيود `BackgroundUpdateConfig` الحالية:

- `requireWifi` (الافتراضي `false`): يستخدم `NetworkType.UNMETERED` عند تفعيله، وإلا `NetworkType.CONNECTED` الذي قد يشمل اتصالًا خلويًا مدفوعًا. يفحص العامل توفر التحديث فقط ولا ينزّل الحزمة.
- `respectBatteryOptimization` (الافتراضي `true`): يفعّل `setRequiresBatteryNotLow(true)`. يحدد نظام التشغيل معنى «البطارية ليست منخفضة»؛ ولا تستخدم الإضافة نسبة ثابتة.
- لا يفرض العامل `minimumBatteryLevel` أو شرطًا للشحن؛ فلا تعتمد عليهما بوصفهما حاجز تسليم.

قد تؤخر آليات Doze Mode وApp Standby Buckets في Android تشغيل العامل ساعات أو أيامًا عندما يقل استخدام التطبيق. الحد الأدنى لفاصل `PeriodicWorkRequest` هو 15 دقيقة، وتفرضه الإضافة حتى عند ضبط `checkInterval` على قيمة أصغر. راجع [مرجع SDK ← التحديث الخلفي ← نظرة عامة](/reference/sdk/background-update/overview).

## Play Core: التحديث والتقييم داخل التطبيق

تستخدم الإضافة Google Play App Update 2.1.0 وPlay Review 2.0.2 افتراضيًا في `android/build.gradle`، وقد يغير بناء التطبيق المضيف الإصدارات. تأتي الاعتماديتان مع الإضافة. تتطلب تدفقات التحديث التي يديرها Play تثبيتًا موزعًا عبر Play؛ وينبغي لتطبيق APK المثبت مباشرةً استخدام مسار تحديث آخر.

يتحكم Google في ظهور نافذة التقييم، ولا يوفر نتيجة تؤكد ظهورها. تعني نتيجة `requestReview()` الناجحة اكتمال استدعاء المنصة فقط. راجع [مرجع SDK ← تقييم التطبيق ← نظرة عامة](/reference/sdk/app-review/overview) لشروط الإضافة الخاصة بها.

لاختبار تحديث Play داخل التطبيق اختبارًا واقعيًا، ثبّت نسخة اختبار موزعة عبر Play مع إصدار أحدث متاح ثم جرّب التدفق على جهاز. يمكن استدعاء واجهة التقييم في التطوير، لكن نجاح الاستدعاء لا يثبت عرض النافذة. اختبر معالجة النتيجة دون افتراض ظهورها.

## إعداد أمان الشبكة

تطلب الإضافة HTTPS لنقاط التحديث وروابط الحزم. أمر CLI `server start` خادم محلي لفحص الحزم، وليس خادم تحديث أجهزة v5. لا يضيف استثناء HTTP مسار فحص التحديثات المفقود ولا يجعل HTTP مقبولًا لدى الإضافة. استخدم الخدمة المستضافة أو خادم HTTPS يطبق [عقد API](/backend/api-contract).

يمكن إضافة فحص مفتاح عام للشهادة فوق HTTPS باستخدام [تثبيت الشهادة](/reference/sdk/security/certificate-pinning).

## قواعد ProGuard وR8

تأتي الإضافة بملف `android/proguard-rules.pro` وتُطبق قواعده عند تفعيل R8 في التطبيق المضيف. تحفظ القواعد أصناف الإضافة العامة (`com.aoneahsan.nativeupdate.**`) وأصناف OkHttp الداخلية اللازمة للانعكاس في ALPN، وأصناف Play Core (`com.google.android.play.**`) وAndroidX Security Crypto (`androidx.security.crypto.**`).

إذا حذف R8 صنفًا تحتاجه الإضافة، فقد ترى أحد الأخطاء الآتية:

- `NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager`: تأكد من استخدام `getDefaultProguardFile('proguard-android-optimize.txt')`، بما فيه قواعد الاعتماديات، وعدم وجود `-dontkeep` يلغي قاعدة `-keep`.
- `UnsatisfiedLinkError` متعلق بـ OkHttp أو Conscrypt: تأكد من بقاء `okhttp3.internal.publicsuffix.PublicSuffixDatabase` في القواعد المدمجة.
- `NoSuchMethodError` في تدفقات Play Core: تحقق من دمج القاعدة `-keep class com.google.android.play.** { *; }`.

لنسخة الإصدار:

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## إعداد التوقيع

يتطلب عمل واجهة التحديث داخل التطبيق توقيع التطبيق عبر Google Play App Signing. فعّل «Use Play App Signing» عند رفع AAB إلى الاختبار الداخلي لأول مرة؛ ثم يتولى Play توقيع النسخ الموزعة.

يختلف التحقق من توقيع حزمة OTA عن توقيع APK. عند تفعيل `requireSignature`، تتحقق SDK من توقيع RSA-SHA256 الوارد في بيانات التحديث باستخدام المفتاح العام الموثوق المقدم عند التهيئة. تستطيع CLI إنشاء توقيع المرسل بأمر `bundle sign`، أو يستطيع الخادم التوقيع بمفتاح يديره. لا يقرأ الجهاز ملف `.sig` المحلي. راجع [مرجع SDK ← الأمان ← نظرة عامة](/reference/sdk/security/overview).

## أسباب الرفض في Play Console

يتكرر نمطان عند إرسال تطبيق Capacitor يستخدم الإضافة:

**أذونات حساسة غير معلنة:** الأذونات التي تضيفها الإضافة بدمج البيان غير حساسة، لكن إضافات Capacitor أخرى قد تضيف `CAMERA` أو `RECORD_AUDIO` أو `ACCESS_FINE_LOCATION` حتى إن لم تستخدمها شيفرتك. افحص البيان المدمج في `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` قبل كل رفع. تتطلب الأذونات الحساسة المعلنة إفصاحًا في سياسة الخصوصية ونموذج Data Safety، وتجربة طلب إذن مناسبة داخل التطبيق.

**إفصاحات الإشعارات:** يفحص العامل الخلفي التوفر؛ ولا يبدأ تنزيل حزمة أو يعرض إشعار خدمة أمامية دائمًا بعنوان «تنزيل التحديث». إذا فعّلت إشعار توفر تحديث، فأعلن إذن الإشعارات المطلوب لإصدار Android المستهدف واطلبه. افحص البيان المدمج وسلوك الإشعارات الحقيقي قبل الإرسال.

## التخطيط من حافة إلى حافة وإيماءات النظام

يفرض Android 15 (API 35) التخطيط من حافة إلى حافة والتنقل بالإيماءات افتراضيًا. تعرض الإضافة إشعارات النظام، لا واجهة داخل التطبيق، لذلك لا تحتاج هي إلى معالجة خاصة للحواف. على واجهة التطبيق المضيف معالجة `WindowInsets` وفق دليل ترحيل Capacitor 9.

## اختبار أولي على Android

بعد التهيئة:

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

شغّل التطبيق على جهاز أو محاكي، وتحقق من عودة `NativeUpdate.sync()` عند بدء التشغيل بنتيجة `SyncResult` مع حالة مثل `UP_TO_DATE` أو `UPDATE_AVAILABLE`. تفحص الدالة التوفر ولا تنزّل أو تطبّق تحديثًا. افحص النتيجة وسجلات الجهاز عند حدوث خطأ.

تؤكد `NativeUpdate.notifyAppReady()` بعد اكتمال العرض سلامة الحزمة الحالية. من دون التأكيد، قد تؤدي محاولات الإقلاع البارد الفاشلة المتكررة إلى التراجع عنها.

للخلفية، هيئ الإضافة واستدعِ `NativeUpdate.enableBackgroundUpdates(config)`، ثم `NativeUpdate.triggerBackgroundCheck()` لإضافة عامل فوري لمرة واحدة. يؤكد الوعد إدراج المهمة في الطابور؛ تحقق من سجل العامل أو إشعار التوفر منفصلًا. غادر التطبيق بالطريقة المعتادة وراقب العامل الدوري على جهاز لاختبار الجدولة. الإيقاف القسري للتطبيق ليس اختبارًا موثوقًا للمهام الدورية.

## الخطوة التالية

- [دليل منصة iOS](./ios).
- [مرجع SDK ← التحديث الخلفي ← الإعدادات](/reference/sdk/background-update/config) لجميع القيود.
- افحص `AndroidManifest.xml` المدمج بعد أول بناء بحثًا عن أذونات غير متوقعة من الإضافات الأخرى.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
