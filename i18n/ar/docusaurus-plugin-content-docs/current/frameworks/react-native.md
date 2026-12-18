---
sidebar_position: 2
title: React Native
description: تحديثات OTA موقّعة لحزم JavaScript مع تراجع تلقائي، وتحديثات Google Play وتقييمه داخل التطبيق، لتطبيقات React Native 0.80+ باستخدام native-update-react-native.
keywords: [react native ota, بديل code push لـreact native, تحديث حزمة react native, hermes ota update]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# React Native

تحدّث `native-update-react-native` حزمة JavaScript لتطبيق React Native عبر الهواء، باستخدام الحساب والترخيص ولوحة التحكم نفسها الخاصة بإضافة Capacitor.

| الحزمة | `native-update-react-native` |
|---|---|
| الإصدار | 1.4.0 |
| React Native | 0.80 أو أحدث، مع البنية الجديدة (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0، عبر CocoaPods |

## التثبيت

```bash
yarn add native-update-react-native
```

يبدأ SDK في الطبقة الأصلية قبل تحميل React، حتى يتمكن من التراجع عن حزمة تعطل التطبيق. وجّه مضيف React إلى حزمة OTA النشطة:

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

على iOS تحتاج الحزمة إلى iOS 16. يبدأ قالب 0.88 من 15.1، لذا ارفع القيمتين: `platform :ios, '16.0'` في `Podfile`، وMinimum Deployments لهدف التطبيق في Xcode. شغّل الـSDK في `AppDelegate`، وأعِد الحزمة النشطة من `bundleURL()` في بنيات الإصدار، ثم نفّذ `pod install`:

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

## استخدامه من JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

إذا أردت تفعيل التحديث فورًا، استخدم `download(info, 'now')` ثم `restart()` لإعادة تشغيل التطبيق بالحزمة الجديدة. افعل ذلك عندما يتوقع الشخص إعادة التشغيل.

## نشر حزمة

ابنِ الحزمة كما يبنيها إصدار الإنتاج، وجمّعها إلى بايت كود Hermes، ثم انشر المجلد:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

اضبط `--min-native` على إصدار التطبيق الذي بُنيت الحزمة مقابله. لا تستطيع حزمة JavaScript استدعاء إلا الوحدات الأصلية الموجودة في ملف التطبيق؛ ولذلك يمر الإصدار الذي يضيف شيفرة أصلية أو يغيّرها عبر المتجر.

على iOS، ابنِ الحزمة بـ`--platform ios --bundle-output out/main.jsbundle` وترجمها بـ`node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. لا تعمل حزمة Hermes إلا على المنصة التي بُنيت لها، لذا خصّص لكل منصة تطبيقًا مستقلًا في Native Update (بمفتاح `nu_app_` خاص به)، وانشر حزمة كل منصة على تطبيقها.

## ما الذي يضمنه؟

- **السلامة:** لا تعمل الحزمة إلا بعد مطابقة بصمة SHA-256 والتحقق من توقيع RSA-SHA256، ويُعاد الفحص عند كل بدء جديد قبل تحميل React.
- **التراجع:** تُعاد الحزمة الجديدة التي لا تصل إلى `notifyAppReady()` خلال محاولتي تشغيل جديدتين إلى سابقتها، ولا تُعرض على الجهاز نفسه مرة أخرى.
- **ملف تطبيق جديد:** يُخرج تحديث المتجر الحزم المصممة للبناء الأقدم من الخدمة.
- **سلامة نوع المحتوى:** لا يعرض الخادم لتطبيق React Native إلا حزم JavaScript، لا مجموعات الملفات الأصلية.
- **التنزيلات الجزئية منذ 1.2.0:** عندما يعمل الجهاز بإصدار ما زال الخادم يحتفظ به، ينزّل ترقيع `NUDELTA/1` صغيرًا ويبني الحزمة الجديدة من الحالية، ثم يفحصها كتنزيل كامل. يعود إلى التنزيل الكامل عند أي مشكلة.

## تحديث Google Play والتقييم داخل التطبيق

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
