---
sidebar_position: 1
title: "Android پلیٹ فارم رہنما"
description: "Android Capacitor ایپ میں native-update جوڑیں: permissions، background manifest، WorkManager، Play Core، ProGuard، دستخط اور Play Console کی جانچ۔"
keywords: [native-update android, capacitor android ota, workmanager background update, play core in-app update, proguard rules native update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Android پلیٹ فارم رہنما

`native-update`، Android پر Kotlin میں لکھا Capacitor پلگ اِن ہے۔ Runtime SDK عام Capacitor bridge استعمال کرتا ہے، مگر background updates، اسٹور کے اندر update اور review کے لیے ایپ میں کچھ ترتیب آپ کو دینی ہوتی ہے۔ نئے Capacitor پروجیکٹ میں پہلی بار تقریباً 30 منٹ رکھیں۔

چار حصے ہیں: SDK اور permissions، background service کا manifest، Play Core dependencies، اور release build کی ProGuard/R8 و signing ضرورتیں۔

## Capacitor اور Android Gradle versions

پلگ اِن کا `android/build.gradle` کم از کم SDK 26، compile SDK 37 اور AGP 9.4.1 رکھتا ہے۔ Kotlin، AGP سے ملتا ہے۔ In-app updates کے لیے Play Core 2.1.0 اور reviews کے لیے Play Review 2.0.2 ہیں۔ Target SDK ایپ طے کرتی ہے؛ موجودہ Play تقاضے پورے کریں۔

v5 صرف Capacitor 9 معاونت کرتا ہے۔ Host app اور دوسرے plugins کے Capacitor majors مختلف ہوں تو build میں `Duplicate class` آ سکتا ہے۔ `@capacitor/core`، `@capacitor/android` اور `@capacitor/cli` ایک major پر رکھیں۔

## Permissions

پلگ اِن کا `android/src/main/AndroidManifest.xml` چھ permissions دیتا ہے، جو build پر ایپ کے manifest میں ملتی ہیں۔ Play Console میں ان کے متعلق پوچھا جا سکتا ہے۔ پہلی دو ہمیشہ ضروری، اگلی چار صرف background updates پر درکار ہیں۔

`INTERNET` سے HTTPS checks اور downloads ہوتے ہیں؛ `ACCESS_NETWORK_STATE` سے worker رابطے کی حالت دیکھتا ہے۔ دونوں عام permissions ہیں اور Android تنصیب پر بغیر prompt دیتا ہے۔

`WAKE_LOCK`، WorkManager jobs کے لیے ہے۔ `FOREGROUND_SERVICE` اختیاری foreground service mode کی مدد کرتی ہے۔ Android 13+ پر update-available notification کے لیے `POST_NOTIFICATIONS` چاہیے؛ worker صرف دستیابی دیکھتا ہے، بنڈل نہیں لیتا۔ `RECEIVE_BOOT_COMPLETED` reboot کے بعد WorkManager jobs بحال کرتا ہے۔

Background updates استعمال نہ کریں اور صرف foreground سے `sync()` کال کریں تو آخری چار permissions ایپ کے manifest میں `tools:node="remove"` سے ہٹا سکتے ہیں۔ Foreground sync جاری رہے گا۔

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

`<manifest>` میں `xmlns:tools="http://schemas.android.com/tools"` نہ ہو تو شامل کریں۔

## Background updates کے لیے manifest

Background updates چلائیں تو ایپ کے `<application>` میں دو XML اندراجات درکار ہیں؛ WorkManager foreground-service contract کی وجہ سے یہ پلگ اِن سے خود نہیں ملتے۔ نمونے `android/manifest-additions.xml` میں ہیں۔ ان کے بغیر background کال پر `ServiceNotFoundException` آ سکتی ہے اور notification action buttons جواب نہیں دیں گے۔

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

Service پر `tools:node="merge"`، اسی service کی پہلے سے موجود attributes کو ملا دیتا ہے۔ Receiver پر `android:exported="false"` Android 12+ کا تقاضا ہے؛ اسے صرف پلگ اِن کے اپنے intents سننے ہیں۔

## WorkManager کی شرطیں

`enableBackgroundUpdates()`، `PeriodicWorkRequest` بناتا ہے۔ Runtime `BackgroundUpdateConfig` سے تین شرطیں آتی ہیں:

`requireWifi` پہلے سے `false` ہے۔ `true` پر `NetworkType.UNMETERED`، ورنہ `NetworkType.CONNECTED` استعمال ہوتا ہے، جس میں metered mobile data بھی ہو سکتا ہے۔ موجودہ worker صرف دستیابی دیکھتا ہے؛ بنڈل ڈاؤن لوڈ نہیں کرتا۔ صرف unmetered check کے لیے `true` دیں۔

`respectBatteryOptimization` پہلے سے `true` ہے اور WorkManager کی `setRequiresBatteryNotLow(true)` شرط لگاتا ہے۔ بیٹری کب کم سمجھی جائے، نظام طے کرتا ہے؛ پلگ اِن کوئی مقررہ فیصد نافذ نہیں کرتا۔

`minimumBatteryLevel` اور charging کی شرط موجودہ worker نافذ نہیں کرتا۔ انہیں delivery gate نہ سمجھیں۔

WorkManager کا اپنا نظام Doze Mode اور App Standby Buckets کے تحت کام گھنٹوں یا دنوں تک مؤخر کر سکتا ہے۔ `PeriodicWorkRequest` کا کم از کم وقفہ 15 منٹ ہے؛ پلگ اِن اس سے کم `checkInterval` بھی قبول کرکے مؤثر حد یہی رکھتا ہے۔ تفصیل [Background Update تعارف](/reference/sdk/background-update/overview) میں ہے۔

## Play Core: ایپ updates اور reviews

`android/build.gradle` میں Google Play App Update 2.1.0 اور پہلے سے Play Review 2.0.2 ہیں؛ host build version بدل سکتا ہے۔ دونوں dependencies پلگ اِن سے ملتی ہیں۔ Play کے اندر update flow کے لیے Play سے نصب ایپ چاہیے؛ sideloaded APK کا update راستہ الگ رکھیں۔

Review sheet کب دکھے گی، Google طے کرتا ہے؛ یہ بھی نہیں بتاتا کہ واقعی دکھائی گئی۔ کامیاب `requestReview()` صرف platform call کے مکمل ہونے کو ظاہر کرتا ہے۔ پلگ اِن کی اپنی پابندیاں [App Review تعارف](/reference/sdk/app-review/overview) میں ہیں۔

Development test کے لیے Play Console کے internal testing track سے ایپ نصب کریں۔ Native update اور review flow کو production سے پہلے اسی تقسیم کے ذریعے حقیقی طور پر آزمائیں۔

## نیٹ ورک سیکیورٹی

پلگ اِن update endpoints اور بنڈل URLs کے لیے HTTPS مانگتا ہے۔ CLI کی `server start` کمانڈ مقامی بنڈل inspection server ہے؛ v5 device update backend نہیں۔ Android میں cleartext exception ڈالنے سے v5 check route نہیں بنتا، نہ HTTP پلگ اِن کے لیے جائز ہوتا ہے۔ Test کے لیے ہوسٹڈ سروس یا [API contract](/backend/api-contract) نافذ کرنے والا HTTPS سرور استعمال کریں۔

[Certificate Pinning](/reference/sdk/security/certificate-pinning) سے HTTPS کے اوپر public-key جانچ بھی شامل کی جا سکتی ہے۔

## ProGuard / R8 قواعد

پلگ اِن کی `android/proguard-rules.pro`، host app کی R8 minification کے ساتھ لگتی ہے۔ یہ public plugin classes (`com.aoneahsan.nativeupdate.**`)، OkHttp کی reflection والی internal classes، Play Core (`com.google.android.play.**`) اور AndroidX Security Crypto (`androidx.security.crypto.**`) محفوظ رکھتی ہے۔

Release build میں class غلطی سے ہٹ جائے تو یہ نشان دیکھیں:

- `NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager` — plugin class ہٹ گئی؛ `getDefaultProguardFile('proguard-android-optimize.txt')` اور merged consumer rules دیکھیں، اور کوئی `-dontkeep` override نہ ہو۔
- OkHttp یا Conscrypt کے ساتھ `UnsatisfiedLinkError` — reflection target ہٹا؛ ضرورت ہو تو `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase` دیں۔
- Play Core میں `NoSuchMethodError` — method ہٹا؛ `-keep class com.google.android.play.** { *; }` کے merge ہونے کی تصدیق کریں۔

Release مثال:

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

## دستخط

In-App Update API کے لیے host ایپ کو Google Play App Signing سے دستخط شدہ ہونا چاہیے۔ پہلی AAB کو internal testing میں ڈالتے وقت Play Console میں **Use Play App Signing** کھولیں۔

OTA بنڈل کے دستخط Android APK سے الگ ہیں۔ `npx native-update bundle sign` بنڈل ZIP پر RSA-SHA256 signature بناتا ہے، جسے ایپ کے `native-update.config.js` میں public key سے چیک کیا جاتا ہے۔ [Security تعارف](/reference/sdk/security/overview) دیکھیں۔

## Play Console میں رد ہونے کی عام وجوہ

**غیر ظاہر sensitive permissions۔** پلگ اِن کی permissions (`INTERNET`، `WAKE_LOCK` وغیرہ) غیر حساس ہیں؛ مگر دوسرے Capacitor plugins `CAMERA`، `RECORD_AUDIO` یا `ACCESS_FINE_LOCATION` شامل کر سکتے ہیں۔ ہر upload سے پہلے `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` دیکھیں۔ Sensitive permission ہو تو privacy policy، Data Safety اور مناسب runtime prompt درکار ہیں۔

**Notification declarations۔** Worker صرف دستیابی دیکھتا ہے؛ بنڈل download یا مستقل “Downloading update” foreground notification شروع نہیں کرتا۔ Update-available notification کھولیں تو Android version کے مطابق permission بتائیں اور مانگیں۔ submission سے پہلے merged manifest اور حقیقی رویہ دیکھیں۔

## Edge-to-edge اور gesture insets

Android 15 (API 35) edge-to-edge layout اور gesture navigation پہلے سے نافذ کرتا ہے۔ پلگ اِن system notification UI استعمال کرتا ہے؛ اس کا اپنا in-app layout نہیں۔ Host ایپ کے UI کو WindowInsets درست سنبھالنے ہیں؛ Capacitor 9 migration guide دیکھیں۔

## Android پر مختصر جانچ

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

ڈیوائس یا emulator پر `NativeUpdate.sync()` کا نتیجہ دیکھیں؛ `available: false` بھی bridge تک پہنچنے کا اشارہ ہے۔ `adb logcat | grep native-update` سے plugin logs دیکھیں؛ کچھ نہ ہو تو JavaScript نے native حصہ نہیں بلایا۔

کامیاب render کے بعد `NativeUpdate.notifyAppReady()` چلتے بنڈل کی تصدیق کرتا ہے۔ اس کے بغیر بار بار ناکام cold starts rollback چلا سکتے ہیں۔

Background test میں plugin initialize کریں، `NativeUpdate.enableBackgroundUpdates(config)` دیں، پھر `NativeUpdate.triggerBackgroundCheck()` سے فوری one-time worker قطار میں ڈالیں۔ Promise صرف قطار میں شامل ہونے کی خبر دیتا ہے؛ نتیجے کے لیے worker log یا notification الگ دیکھیں۔ OS scheduling جانچنے کے لیے ایپ عام طرح بند کرکے ڈیوائس پر periodic worker دیکھیں؛ force-stop معتبر آزمائش نہیں۔

## اگلے مراحل

- [iOS رہنما](./ios) — متوازی iOS ترتیب۔
- [Background Update Config](/reference/sdk/background-update/config) — تمام شرائط۔
- پہلی build کے بعد merged `AndroidManifest.xml` میں دوسرے plugins کی غیر متوقع permissions دیکھیں۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
