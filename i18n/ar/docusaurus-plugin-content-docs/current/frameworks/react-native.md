---
sidebar_position: 2
title: React Native
description: تحديثات OTA موقّعة لحزم JavaScript مع تراجع تلقائي، وتحديثات Google Play وتقييمه داخل التطبيق، لتطبيقات React Native 0.80+ باستخدام native-update-react-native.
keywords: [react native ota, بديل code push لـreact native, تحديث حزمة react native, hermes ota update]
last_update:
  date: 2026-12-20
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
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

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

على iOS، ابنِ الحزمة بـ`--platform ios --bundle-output out/main.jsbundle` وترجمها بـ`node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. لا تعمل حزمة Hermes إلا على المنصة التي بُنيت لها، لذا انشر كل حزمة مع منصتها: `--platform android` و`--platform ios`. لا تُعرض على الأجهزة إلا الحزمة الخاصة بمنصتها، أو حزمة منشورة لكل المنصات. أما التطبيقات التي تستخدم بالفعل تطبيقًا منفصلًا في Native Update لكل منصة فتستمر في العمل كما هي.

## الحد الأدنى للإصدار {#update-floor}

يمكنك تعيين حد أدنى لإصدار التطبيق في Native Update. يحاول الجهاز الذي يشغّل إصدارًا أقدم أن يحدّث نفسه، ثم يُعلم المستخدم، وفي وضع الحظر يتوقف عند شاشة حظر كاملة.

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

دون الحد الأدنى:

1. يحدّث الجهاز نفسه أولًا: تحديث Play الفوري على Android، ثم حزمة موقّعة للتشغيل التالي. وفي هذه المرة الأولى يكون الحكم `'wait'` مدة لا تتجاوز 10 دقائق (مدة انتظار التشغيل الأول المحددة مع الحد الأدنى)، فلا يعرض تطبيقك شيئًا بعد. يُستدعى `NativeUpdate.updateFloorStatus()` مرة أخرى عند `floor.waitUntil` أو عند العودة التالية إلى التطبيق، من دون إرسال أي طلب.
2. يعرض كل تشغيل بارد لاحق إشعارك مع عدد مرات التشغيل المتبقية. ولا تُحسب العودة إلى التطبيق تشغيلًا أبدًا، ولا تُحسب كذلك إعادة التشغيل التي يجريها `restart()` (على iOS يعيد تحميل React في العملية نفسها).
3. في الثالث من مرات التشغيل هذه (يمكن ضبط العدد من 1 إلى 50) يرسل الجهاز إلى Native Update تقريرًا واحدًا عن كونه عالقًا مع سجل تحديثه. وفي وضع الحظر يعرض تطبيقك شاشة الحظر منذ ذلك الحين، وفي وضع المراقبة، وهو الافتراضي، يبقى الإشعار.
4. يرسل الجهاز الذي يبلغ الحد الأدنى إشارة تعافٍ واحدة.

الإشعار وشاشة الحظر من شاشات تطبيقك وبكلماتك: لا يرسم SDK شيئًا. يفتح زر «التحديث الآن» رابط المتجر المحدد مع الحد الأدنى، أو أي رابط HTTPS آخر محدد معه، أو صفحة هذا التطبيق في Play أو App Store. ومن دون اتصال لا يُحسب أي تشغيل ولا يُرسل أي تقرير، ويلتزم الجهاز بآخر حد أدنى قرأه. يحمل التقرير الإصدارات ونظام التشغيل وطراز الجهاز ونوع الشبكة وسجل التحديث مع معرّف تثبيت عشوائي ينشئه SDK، ولا شيء شخصيًا. يتخطى `checkUpdateFloor(trigger, { storeUpdate: false })` أو `{ otaUpdate: false }` تلك الخطوة من التحديث الذاتي.

للمزيد: [تعيين حد أدنى للإصدار](/how-to/set-an-update-floor).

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
