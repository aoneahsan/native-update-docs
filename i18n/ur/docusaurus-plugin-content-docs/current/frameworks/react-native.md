---
sidebar_position: 2
title: "React Native"
description: "native-update-react-native کے ساتھ React Native 0.80+ ایپس میں دستخط شدہ JavaScript بنڈل OTA اپ ڈیٹس اور خرابی پر واپسی، نیز Google Play کی in-app update اور review سہولتیں۔"
keywords: [react native ota, react native code push alternative, react native bundle update, hermes ota update, native-update-react-native]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# React Native

`native-update-react-native`، React Native ایپ کے JavaScript بنڈل کو OTA اپ ڈیٹ کرتا ہے۔ یہ Capacitor پلگ اِن والا ہی اکاؤنٹ، لائسنس اور ڈیش بورڈ استعمال کرتا ہے۔

| پیکیج | `native-update-react-native` |
|---|---|
| ورژن | 1.4.0 |
| React Native | 0.80 یا نیا، New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0، CocoaPods کے ذریعے |

## تنصیب

```bash
yarn add native-update-react-native
```

SDK، React لوڈ ہونے سے پہلے native سطح پر شروع ہوتا ہے، تاکہ ایپ خراب کرنے والا بنڈل بھی واپس بدلا جا سکے۔ React host کو فعال OTA بنڈل کی طرف اشارہ دیں:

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

iOS پر پیکیج کو iOS 16 چاہیے۔ 0.88 کا ٹیمپلیٹ 15.1 سے شروع ہوتا ہے، اس لیے دونوں بڑھائیں: `Podfile` میں `platform :ios, '16.0'` اور Xcode میں ایپ ٹارگٹ کا Minimum Deployments۔ SDK کو `AppDelegate` میں شروع کریں، release builds میں `bundleURL()` سے فعال بنڈل لوٹائیں، پھر `pod install` چلائیں:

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

## JavaScript سے استعمال

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

فوراً چلانی ہو تو `download(info, 'now')` کے بعد `restart()` ایپ کو نئے بنڈل پر دوبارہ شروع کرتا ہے۔ صرف تب کریں جب صارف دوبارہ آغاز کی توقع رکھتا ہو۔

## بنڈل شائع کریں

بنڈل release build کے طریقے سے بنائیں، Hermes bytecode میں compile کریں اور فولڈر deploy کریں:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

`--min-native` میں وہ ایپ ورژن دیں جس کے لیے بنڈل بنایا گیا تھا۔ JavaScript بنڈل صرف اپنی binary کے native modules کال کر سکتا ہے؛ native code شامل یا تبدیل کرنے والی ریلیز اسٹور سے جاری ہوگی۔

iOS کے لیے `--platform ios --bundle-output out/main.jsbundle` سے بنڈل بنائیں اور `node_modules/hermes-compiler/hermesc/osx-bin/hermesc` سے compile کریں۔ Hermes بنڈل صرف اسی پلیٹ فارم پر چلتا ہے جس کے لیے بنا ہو، اس لیے ہر پلیٹ فارم کو اپنی Native Update ایپ (اپنی `nu_app_` key) دیں اور ہر پلیٹ فارم کا بنڈل اسی کی ایپ پر deploy کریں۔

## کیا یقینی بنایا جاتا ہے

- **سالمیت:** بنڈل کا SHA-256 اور RSA-SHA256 دستخط درست ہوں تو ہی چلتا ہے۔ React لوڈ ہونے سے پہلے ہر cold start پر دونوں دوبارہ چیک ہوتے ہیں۔
- **واپسی:** نیا بنڈل دو cold starts میں `notifyAppReady()` تک نہ پہنچے تو پچھلا بحال ہوتا ہے؛ وہ خراب بنڈل اس ڈیوائس کو دوبارہ پیش نہیں کیا جاتا۔
- **نئی binary:** اسٹور اپ ڈیٹ پرانی build کے بنڈلز کو غیر فعال کر دیتی ہے۔
- **مواد کی حفاظت:** سرور React Native ایپ کو صرف JavaScript بنڈل دیتا ہے، native assets کا مجموعہ نہیں۔
- **Delta ڈاؤن لوڈ (1.2.0+):** ڈیوائس کا موجودہ ورژن سرور پر موجود ہو تو چھوٹا `NUDELTA/1` patch آتا ہے؛ اس سے نیا بنڈل بنتا اور مکمل ڈاؤن لوڈ جیسی جانچ سے گزرتا ہے۔ مسئلہ ہو تو مکمل بنڈل ڈاؤن لوڈ ہوتا ہے۔

## Play in-app update اور review

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
