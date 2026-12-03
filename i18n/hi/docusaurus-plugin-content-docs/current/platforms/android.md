---
sidebar_position: 1
title: Android प्लेटफ़ॉर्म गाइड
description: Android Capacitor ऐप में native-update जोड़ने के लिए अनुमतियाँ, बैकग्राउंड manifest, WorkManager, Play Core, ProGuard, हस्ताक्षर और Play Console शर्तें समझें।
keywords: [native-update android, capacitor android ota, workmanager background update, play core in-app update, proguard rules native update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Android प्लेटफ़ॉर्म गाइड

Android पर `native-update` Kotlin में लिखा Capacitor प्लगइन है। रनटाइम SDK सामान्य Capacitor ब्रिज से Android तक पहुँचता है। लेकिन बैकग्राउंड अपडेट, ऐप-भीतर स्टोर अपडेट और समीक्षा जैसी सुविधाओं के लिए होस्ट ऐप में एकीकरण चाहिए, जो प्लगइन आपके बदले नहीं कर सकता। यहाँ Android प्रोजेक्ट में जोड़ने वाली सभी चीज़ें हैं। नए Capacitor ऐप में पहली बार लगभग 30 मिनट रखें; मौजूदा ऐप में कम लग सकता है।

चार हिस्से हैं: SDK और अनुमतियाँ, बैकग्राउंड सेवा के manifest अंश, नेटिव अपडेट और समीक्षा के लिए Play Core, और रिलीज़ बिल्ड के ProGuard/R8 तथा हस्ताक्षर। नीचे उसी क्रम में हैं।

## Capacitor और Android Gradle संस्करण

प्लगइन का `android/build.gradle` न्यूनतम SDK 26 रखता है और AGP 9.4.1 के साथ SDK 37 से संकलित होता है। AGP Kotlin उपलब्ध कराता है। ऐप-भीतर अपडेट के लिए Play Core 2.1.0 और समीक्षा के लिए Play Review 2.0.2 हैं। होस्ट ऐप अपना target SDK तय करता है; उसे Play की वर्तमान शर्तें पूरी करनी चाहिए।

v5 केवल Capacitor 9 का समर्थन करता है। होस्ट ऐप और दूसरे प्लगइन में अलग Capacitor प्रमुख संस्करण मिलाने से बिल्ड में `Duplicate class` त्रुटि आ सकती है। `@capacitor/core`, `@capacitor/android` और `@capacitor/cli` एक ही प्रमुख संस्करण पर रखें।

## आवश्यक अनुमतियाँ

प्लगइन का `android/src/main/AndroidManifest.xml` छह अनुमतियाँ घोषित करता है, जो बिल्ड में होस्ट manifest से मिलती हैं। Play Console इनके बारे में पूछ सकता है। पहली दो हमेशा चाहिए; अगली चार केवल बैकग्राउंड अपडेट चालू करने पर।

`INTERNET` और `ACCESS_NETWORK_STATE` सामान्य अनुमतियाँ हैं, जो Android इंस्टॉल पर बिना पूछे देता है। पहली से SDK HTTPS जाँच और डाउनलोड करता है, दूसरी से बैकग्राउंड वर्कर नेटवर्क स्थिति देखता है।

`WAKE_LOCK` WorkManager जॉब के लिए है। `FOREGROUND_SERVICE` इस्तेमाल होने पर foreground service मोड के लिए है। Android 13 (API 33) से अपडेट-उपलब्ध सूचना दिखाने के लिए `POST_NOTIFICATIONS` चाहिए; वर्कर केवल उपलब्धता जाँचता है, बंडल डाउनलोड नहीं करता। `RECEIVE_BOOT_COMPLETED` से रीबूट के बाद WorkManager निर्धारित जॉब फिर बहाल करता है।

ऐप बैकग्राउंड अपडेट नहीं लेता, केवल अग्रभूमि में `sync()` बुलाता है, तो होस्ट manifest में `tools:node="remove"` से पिछली चार अनुमतियाँ हटा सकते हैं। इनके बिना अग्रभूमि जाँच चलती है।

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

`<manifest>` में `xmlns:tools="http://schemas.android.com/tools"` पहले से न हो तो जोड़ें।

## बैकग्राउंड अपडेट के लिए manifest अंश

बैकग्राउंड अपडेट लेते हैं तो होस्ट ऐप के `<application>` में दो XML अंश चाहिए। ये WorkManager foreground-service अनुबंध पर निर्भर हैं, इसलिए प्लगइन से अपने आप नहीं जुड़ सकते। अंश `android/manifest-additions.xml` में हैं। इनके बिना बैकग्राउंड कॉल `ServiceNotFoundException` से क्रैश कर सकती है और सूचना के बटन दिखकर भी काम नहीं करेंगे।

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

सेवा पर `tools:node="merge"` बताता है कि वही सेवा पहले घोषित हो तो manifest-merger गुण मिलाए, डुप्लिकेट त्रुटि न दे। Receiver पर `android:exported="false"` Android 12 (API 31) से बाहरी ऐप के लिए आवश्यक न होने वाले घटक के लिए चाहिए; यह केवल प्लगइन के अपने intent सँभालता है।

## WorkManager की शर्तें

`enableBackgroundUpdates()` WorkManager से `PeriodicWorkRequest` निर्धारित करता है। वर्तमान प्लगइन `BackgroundUpdateConfig` से ये शर्तें लगाता है:

`requireWifi` (डिफ़ॉल्ट `false`) सच होने पर `NetworkType.UNMETERED`, नहीं तो `NetworkType.CONNECTED` बनता है; दूसरे में मीटर वाले मोबाइल डेटा भी हो सकते हैं। वर्कर उपलब्धता जाँचता है, बंडल डाउनलोड नहीं। केवल बिना मीटर कनेक्शन पर जाँच चाहिए तो `requireWifi: true` दें।

`respectBatteryOptimization` (डिफ़ॉल्ट `true`) WorkManager के `setRequiresBatteryNotLow(true)` से जुड़ता है। बैटरी “कम नहीं” कब है, OS तय करता है; प्लगइन कोई निश्चित प्रतिशत लागू नहीं करता।

`minimumBatteryLevel` और चार्जिंग की शर्त यह वर्कर लागू नहीं करता। इन्हें डिलीवरी रोक मानकर न चलें।

WorkManager की अपनी सीमाएँ हैं जिन्हें आप नहीं बदल सकते: Doze Mode और App Standby Buckets, ऐप कम उपयोग में हो तो काम घंटों या दिनों के लिए टाल सकते हैं। `PeriodicWorkRequest` का न्यूनतम अंतराल 15 मिनट है; छोटा `checkInterval` देने पर भी प्लगइन यही न्यूनतम रखता है। पूरा विवरण [Background Update परिचय](/reference/sdk/background-update/overview) में है।

## Play Core: ऐप-भीतर अपडेट और समीक्षा

प्लगइन के `android/build.gradle` में Google Play App Update 2.1.0 और डिफ़ॉल्ट Play Review 2.0.2 हैं; होस्ट बिल्ड संस्करण बदल सकता है। दोनों निर्भरताएँ प्लगइन से आती हैं। Play का ऐप-भीतर अपडेट केवल Play से वितरित इंस्टॉल पर चलता है; साइडलोड APK के लिए अलग अपडेट रास्ता रखें।

समीक्षा शीट कब दिखेगी, Google तय करता है और दिखने की पुष्टि उपलब्ध नहीं कराता। सफल `requestReview()` का अर्थ प्लेटफ़ॉर्म कॉल पूरी हुई, उपयोगकर्ता ने शीट देखी यह नहीं। प्लगइन की अपनी सीमा के लिए [App Review परिचय](/reference/sdk/app-review/overview) देखें।

यथार्थ Play अपडेट टेस्ट के लिए Play से वितरित टेस्ट बिल्ड पर उससे नया संस्करण उपलब्ध कराएँ और डिवाइस पर प्रक्रिया चलाएँ। समीक्षा API विकास में बुला सकते हैं, पर सफल कॉल को शीट दिखने का प्रमाण न मानें। शीट न दिखने की स्थिति भी सँभालें।

## नेटवर्क सुरक्षा

प्लगइन को HTTPS अपडेट एंडपॉइंट और बंडल URL चाहिए। CLI `server start` स्थानीय बंडल निरीक्षण सर्वर है, v5 डिवाइस बैकएंड नहीं। Android में साधारण HTTP की छूट देने से गायब v5 जाँच रूट नहीं बनता और प्लगइन HTTP स्वीकार नहीं करता। डिवाइस टेस्ट के लिए होस्टेड सेवा या [API अनुबंध](/backend/api-contract) वाला HTTPS सर्वर लें।

प्लगइन की [सर्टिफ़िकेट पिनिंग](/reference/sdk/security/certificate-pinning) HTTPS के ऊपर निर्धारित सार्वजनिक कुंजी जाँच जोड़ सकती है।

## ProGuard / R8 नियम

प्लगइन अपनी `android/proguard-rules.pro` देता है; होस्ट ऐप R8 minification चालू करे तो यह अपने आप लागू होती है। नियम प्लगइन की सार्वजनिक कक्षाएँ (`com.aoneahsan.nativeupdate.**`), ALPN reflection के लिए OkHttp की आंतरिक कक्षाएँ, Play Core (`com.google.android.play.**`) और AndroidX Security Crypto (`androidx.security.crypto.**`) सुरक्षित रखते हैं।

होस्ट R8 ज़रूरी कक्षा हटा दे तो ये त्रुटियाँ आ सकती हैं:

`NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager` — प्लगइन कक्षाएँ हट गईं। देखें कि `getDefaultProguardFile('proguard-android-optimize.txt')` लिया गया है; इसमें लाइब्रेरी के consumer नियम हैं। कोई अत्यधिक व्यापक `-dontkeep` प्लगइन के `-keep` को न दबाए।

OkHttp या Conscrypt वाला `UnsatisfiedLinkError` — reflection लक्ष्य हट गया। मिले हुए नियम में न हो तो `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase` जोड़ें।

Play Core प्रक्रिया में `NoSuchMethodError` — Play Core मेथड हट गया। प्लगइन का `-keep class com.google.android.play.** { *; }` इसे बचाता है; देखें नियम मिले हैं।

रिलीज़ बिल्ड के लिए:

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

## हस्ताक्षर सेटअप

ऐप-भीतर अपडेट API चलाने के लिए होस्ट ऐप पर Google Play App Signing होना चाहिए। पहली बार AAB को internal testing में डालते समय Play Console में “Use Play App Signing” चालू करें; आगे हस्ताक्षर Play करेगा।

OTA के बंडल हस्ताक्षर, Android APK हस्ताक्षर से अलग हैं। `requireSignature` चालू हो तो SDK अपडेट मेटाडेटा के RSA-SHA256 हस्ताक्षर को initialization में दी विश्वसनीय सार्वजनिक कुंजी से जाँचता है। CLI `bundle sign` से कॉलर हस्ताक्षर बना सकता है; बैकएंड अपनी कुंजी भी ले सकता है। डिवाइस स्थानीय `.sig` फ़ाइल नहीं पढ़ता। [सुरक्षा परिचय](/reference/sdk/security/overview) देखें।

## Play Console अस्वीकृति के कारण

Capacitor ऐप के साथ प्लगइन भेजते समय दो तरह की समस्याएँ अक्सर आती हैं:

**घोषित न की गई संवेदनशील अनुमतियाँ।** प्लगइन की मिली हुई अनुमतियाँ स्वयं संवेदनशील नहीं (`INTERNET`, `WAKE_LOCK` आदि), लेकिन अन्य Capacitor प्लगइन आपके कोड में उपयोग न होने पर भी `CAMERA`, `RECORD_AUDIO` या `ACCESS_FINE_LOCATION` जोड़ सकते हैं। हर अपलोड से पहले `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` देखें। संवेदनशील अनुमति हो तो Privacy Policy में सूचना, Data Safety फ़ॉर्म प्रविष्टि और ऐप में उचित रनटाइम अनुरोध UI चाहिए।

**सूचना घोषणाएँ।** बैकग्राउंड वर्कर उपलब्धता जाँचता है; बंडल डाउनलोड या स्थायी “Downloading update” foreground-service सूचना नहीं चलाता। अपडेट-उपलब्ध सूचना चालू करते हैं तो लक्ष्य Android संस्करण की सूचना अनुमति घोषित और माँगें। जमा करने से पहले मिला manifest और वास्तविक सूचना व्यवहार देखें।

## स्क्रीन किनारे और जेस्चर स्थान

Android 15 (API 35) डिफ़ॉल्ट रूप से edge-to-edge और gesture navigation लागू करता है। प्लगइन की सूचना सिस्टम UI में आती है, ऐप के भीतर नहीं, इसलिए प्लगइन को यहाँ विशेष काम नहीं। होस्ट ऐप का UI WindowInsets सही सँभाले; Capacitor 9 माइग्रेशन गाइड देखें। यह होस्ट ऐप की ज़िम्मेदारी है।

## Android पर छोटी जाँच

एकीकरण के बाद:

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

डिवाइस या emulator पर चलाकर पुष्टि करें:

शुरुआत में `NativeUpdate.sync()` से `UP_TO_DATE` या `UPDATE_AVAILABLE` जैसी `status` वाली `SyncResult` मिले। यह उपलब्धता जाँचता है, डाउनलोड या लागू नहीं करता। विफल हो तो परिणाम और डिवाइस लॉग देखें।

सफल रेंडर के बाद `NativeUpdate.notifyAppReady()` चल रहे बंडल की पुष्टि करे। बिना पुष्टि लगातार असफल शुरुआतों पर रोलबैक हो सकता है।

बैकग्राउंड जाँच के लिए प्लगइन शुरू करें, `NativeUpdate.enableBackgroundUpdates(config)` बुलाएँ और `NativeUpdate.triggerBackgroundCheck()` से तत्काल एक बार का वर्कर कतार में डालें। Promise कतार में डलने की पुष्टि करती है; परिणाम के लिए वर्कर लॉग या उपलब्धता सूचना अलग देखें। OS शेड्यूल जाँचना हो तो ऐप सामान्य रूप से छोड़कर डिवाइस पर आवधिक वर्कर देखें। ऐप force-stop करना आवधिक काम की विश्वसनीय जाँच नहीं है।

## अगले चरण

- समान iOS सतह के लिए [iOS गाइड](./ios)।
- पूरी शर्तों के लिए [Background Update कॉन्फ़िगरेशन](/reference/sdk/background-update/config)।
- पहले बिल्ड के बाद मिले `AndroidManifest.xml` में दूसरे प्लगइन की अनपेक्षित अनुमतियाँ देखें (ऊपर Play Console भाग)।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
