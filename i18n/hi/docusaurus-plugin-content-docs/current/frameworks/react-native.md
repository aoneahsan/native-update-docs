---
sidebar_position: 2
title: React Native
description: React Native 0.80+ ऐप में native-update-react-native से हस्ताक्षरित OTA JavaScript बंडल, रोलबैक, Google Play ऐप-भीतर अपडेट और समीक्षा अनुरोध।
keywords: [react native ota, react native code push alternative, react native bundle update, hermes ota update, native-update-react-native]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# React Native

`native-update-react-native`, React Native ऐप का JavaScript बंडल OTA से अपडेट करता है। इसका खाता, लाइसेंस और डैशबोर्ड Capacitor प्लगइन वाला ही है।

| पैकेज | `native-update-react-native` |
|---|---|
| संस्करण | 1.4.0 |
| React Native | 0.80 या नया, New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, CocoaPods के ज़रिए |

## इंस्टॉल करें

```bash
yarn add native-update-react-native
```

SDK, React लोड होने से पहले नेटिव रूप से शुरू होता है, ताकि ऐप तोड़ने वाला बंडल भी वापस लिया जा सके। React होस्ट को सक्रिय OTA बंडल का पता दें:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

iOS पर पैकेज को iOS 16 चाहिए। 0.88 टेम्पलेट 15.1 से शुरू होता है, इसलिए दोनों बढ़ाएँ: `Podfile` में `platform :ios, '16.0'` और Xcode में ऐप टारगेट का Minimum Deployments। SDK को `AppDelegate` में शुरू करें, रिलीज़ बिल्ड में `bundleURL()` से सक्रिय बंडल लौटाएँ, फिर `pod install` चलाएँ:

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
}
```

## JavaScript से इस्तेमाल करें

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

अपडेट अभी चलाना हो तो `download(info, 'now')` के बाद `restart()` ऐप को नए बंडल पर फिर शुरू करता है। यह तभी करें जब उपयोगकर्ता पुनः शुरुआत की अपेक्षा करता हो।

## बंडल प्रकाशित करें

रिलीज़ बिल्ड की तरह बंडल बनाएँ, Hermes bytecode में संकलित करें और फ़ोल्डर डिप्लॉय करें:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

`--min-native` में वह ऐप संस्करण दें जिसके साथ बंडल बना था। JavaScript केवल बाइनरी में मौजूद नेटिव मॉड्यूल बुला सकता है, इसलिए नेटिव कोड जोड़ने या बदलने वाली रिलीज़ स्टोर से जारी करें।

iOS के लिए `--platform ios --bundle-output out/main.jsbundle` से बंडल बनाएँ और `node_modules/hermes-compiler/hermesc/osx-bin/hermesc` से कंपाइल करें। Hermes बंडल केवल उसी प्लेटफ़ॉर्म पर चलता है जिसके लिए वह बना है, इसलिए हर प्लेटफ़ॉर्म को अपना Native Update ऐप (अपनी `nu_app_` कुंजी) दें और हर प्लेटफ़ॉर्म का बंडल उसी के ऐप पर डिप्लॉय करें।

## इसकी गारंटी

- **अखंडता:** SHA-256 और RSA-SHA256 हस्ताक्षर सत्यापित होने के बाद ही बंडल चलता है। React लोड होने से पहले हर नई शुरुआत पर दोनों फिर जाँचे जाते हैं।
- **रोलबैक:** नया बंडल दो नई शुरुआतों में `notifyAppReady()` तक न पहुँचे तो पिछला बंडल लौटता है; खराब बंडल उस डिवाइस को फिर नहीं दिया जाता।
- **नई बाइनरी:** स्टोर अपडेट पुराने बिल्ड के लिए बने बंडल हटा देता है।
- **पेलोड सुरक्षा:** सर्वर React Native ऐप को केवल JavaScript बंडल देता है, नेटिव एसेट सेट नहीं।
- **डेल्टा डाउनलोड (1.2.0+):** डिवाइस का वर्तमान संस्करण सर्वर पर हो तो छोटा `NUDELTA/1` पैच डाउनलोड होता है। उससे नया बंडल बनकर पूर्ण डाउनलोड जैसी जाँच से गुजरता है। समस्या हो तो पूरा बंडल डाउनलोड होता है।

## Play ऐप-भीतर अपडेट और समीक्षा

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
