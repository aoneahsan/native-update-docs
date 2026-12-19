---
sidebar_position: 2
title: "iOS پلیٹ فارم رہنما"
description: "iOS Capacitor ایپ میں native-update جوڑیں: Info.plist، BGTaskScheduler، background modes، ATS، review limits، signing key، privacy manifest اور App Store کی پابندیاں۔"
keywords: [native-update ios, capacitor ios ota, bgtaskscheduler permitted identifiers, skstorereviewcontroller throttling, ios background app refresh native update, app store review guidelines ota]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS پلیٹ فارم رہنما

`native-update`، iOS پر Swift میں لکھا Capacitor پلگ اِن ہے۔ SDK عام Capacitor bridge استعمال کرتا ہے، مگر background tasks، اسٹور review، اسٹور update prompts اور key storage کے لیے host ایپ میں ترتیب چاہیے۔ پہلی iOS تنصیب کے لیے تقریباً 45 منٹ رکھیں؛ سطح Android سے چھوٹی مگر Apple کی پابندیاں سخت ہیں۔

کام کے پانچ حصے ہیں: deployment target و Capacitor version، Info.plist اور capabilities، privacy manifest، App Store Review رہنما، اور TestFlight/Xcode تشخیص۔

## Deployment target اور dependencies

`NativeUpdate.podspec` کو `ios.deployment_target = '16.0'` چاہیے۔ Host ایپ کے `ios/App/Podfile` میں یہی یا نیا version رکھیں۔ ورژن 5.2.0 کی جانچ iOS سمیولیٹر پر ہوئی ہے؛ اپڈیٹ شدہ ایپ جاری کرنے سے پہلے اسے کسی ڈیوائس پر آزمائیں۔

پلگ اِن ایک ہی package پر انحصار کرتا ہے، [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9، جو bundles کو کھولتا ہے؛ SPM اور CocoaPods اسے خود لے آتے ہیں۔ Xcode 15+ کا Swift Package Manager (`File → Add Package Dependencies`) اور پرانا CocoaPods دونوں چلتے ہیں۔ Capacitor 9، SPM کو ترجیح دیتا ہے؛ پلگ اِن دونوں معاونت کرتا ہے۔ SPM میں:

```
File → Add Package Dependencies → choose the `native-update` package
```

CocoaPods میں:

```bash
cd ios/App
pod install
```

`npx cap sync ios`، آپ کے منتخب طریقے کے مطابق چلتا ہے۔ ایک پروجیکٹ میں SPM اور CocoaPods ملانا Capacitor core کے لیے ممکن، مگر `native-update` کے header-search-path میں ٹکراؤ دے سکتا ہے؛ ایک طریقہ رکھیں۔

## Info.plist کے اندراجات

پس منظر کی جانچ فعال کریں تو میزبان ایپ کے `ios/App/App/Info.plist` میں کام کی شناخت اور background app refresh mode شامل کریں۔ runtime capabilities کے لیے iOS میزبان ایپ کی فائل پڑھتا ہے۔

### BGTaskSchedulerPermittedIdentifiers

Background update، `BGTaskScheduler` استعمال کرتی ہے۔ iOS صرف allowlist والے identifiers کے tasks چلاتا ہے۔ اندراج نہ ہو تو `BGTaskScheduler.shared.submit()` پر `.notPermitted` ملتا اور background checks نہیں چلتے۔

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

یہ identifiers iOS task registration کے لیے ہیں۔ موجودہ `BGAppRefreshTask` صرف دستیابی چیک کرتا ہے؛ Live Update بنڈل ڈاؤن لوڈ یا نافذ نہیں کرتا۔ کام کب چلے گا، iOS طے کرتا ہے۔

پلگ اِن fork کرکے identifiers بدلیں تو یہ key اور `BackgroundUpdatePlugin.swift` کے constants **دونوں** بدلیں۔ strings عین ملنی چاہییں؛ ورنہ iOS registration مسترد کرتا ہے۔ پرانے صارفین کے scheduled tasks متاثر ہو سکتے ہیں۔

### UIBackgroundModes

موجودہ پس منظر کی جانچ `BGAppRefreshTask` استعمال کرتی ہے اور اسے `fetch` mode چاہیے۔ یہ `BGProcessingTask` رجسٹر نہیں کرتی۔

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

Xcode کے Signing & Capabilities میں میزبان ایپ کے لیے background fetch/app refresh فعال کریں اور تیار شدہ ایپ میں `UIBackgroundModes` کی قدر دیکھیں۔ اس API کے لیے “Remote notifications” ضروری نہیں۔ اختیاری update-available اطلاع، background check کے بعد مقامی notification ہے؛ APNs استعمال نہیں کرتی۔ اس پر انحصار سے پہلے مقامی notification کی اجازت مانگیں۔

ایپ شروع ہوتے ہی پس منظر کا ٹاسک رجسٹر کریں، تاکہ iOS ایپ کو اسکرین کے بغیر کھولے تب بھی جانچ چل سکے:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

بنڈل download، HTTPS کے ساتھ URLSession استعمال کرتا ہے۔ Apple کی App Transport Security پہلے سے عام HTTP روکتی ہے۔ پلگ اِن framework کے Info.plist میں `NSAllowsArbitraryLoads*` سب `false` رکھتا ہے، اگر host ایپ غلطی سے arbitrary loads کھول بھی دے۔

CLI کی `server start`، مقامی معائنہ server ہے؛ v5 device update backend نہیں۔ ATS exception اسے native SDK کے مطابق نہیں بناتی۔ ڈیوائس test کے لیے ہوسٹڈ سروس یا [API contract](/backend/api-contract) والا HTTPS بیک اینڈ دیں۔

### Update prompt کے الفاظ (اختیاری)

In-app reviews میں `SKStoreReviewController` کا تمام متن system دیتا ہے۔ iOS، Android جیسا App Update Prompt API نہیں دیتا۔ App Store بھیجنے سے پہلے اپنا prompt چاہیے تو React/Vue UI میں بنائیں اور تصدیق پر `NativeUpdate.openAppStore()` کال کریں۔

## Privacy manifest (iOS 17.4+)

Apple بعض Required Reason APIs کا استعمال privacy manifest میں ظاہر کرنے کا کہتا ہے۔ 5.2.0 سے پلگ اِن نیچے دی گئی دونوں اندراجات کے ساتھ اپنی `PrivacyInfo.xcprivacy` خود لاتا ہے، اور Xcode اسے ایپ کی privacy report میں شامل کر دیتا ہے۔ پرانے ورژن والی ایپ انہیں اپنے manifest میں ظاہر کرتی ہے۔ [Apple کی دستاویز](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) دیکھیں۔

دو متعلقہ APIs:

- `NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`) — پچھلے sync وقت جیسی غیر حساس state؛ reason `CA92.1`۔
- `NSPrivacyAccessedAPICategoryFileTimestamp` — تنصیب میں بنڈل فائل کا وقت دیکھنا؛ reason `C617.1`۔

`ios/App/App/PrivacyInfo.xcprivacy` میں مثال:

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

ہر پلگ اِن upgrade پر SDK کا source اور تیار شدہ ایپ کی privacy report دیکھیں؛ نئی categories میزبان ایپ کے manifest میں شامل کریں۔ App Store Connect کی “Privacy Manifest Issues” رپورٹ غائب اندراجات بتاتی ہے۔

## SKStoreReviewController کی حد

`requestReview()`، `AppStore.requestReview(in:)` کال کرتا ہے۔ Apple کی درج حد ایک ایپ میں ایک صارف کے لیے 365 دن میں 3 prompts ہے۔ iOS اسے خود نافذ کرتا ہے؛ چوتھی یا بعد کی کال خاموشی سے کچھ نہیں دکھا سکتی۔

`AppReviewConfig` میں پلگ اِن کی اضافی پابندیاں ہیں:

- `minimumLaunchCount` (پہلے سے 3) — اتنے launches سے پہلے درخواست نہیں۔
- `minimumDaysSinceInstall` (پہلے سے 7) — پہلی بار کھلنے کے اتنے دن بعد ہی درخواست۔
- `minimumDaysSinceLastPrompt` (پہلے سے 90) — اس وقفے میں پلگ اِن دوسری درخواست نہیں بھیجتا؛ sheet دکھنے کی ضمانت نہیں۔

iOS یہ نہیں بتاتا کہ prompt واقعی نظر آیا یا نہیں۔ کامیاب native کال `shown: true` اور compatibility alias `displayed: true` دیتی ہے؛ دونوں visible UI کا ثبوت نہیں۔ [App Review تعارف](/reference/sdk/app-review/overview) دیکھیں۔

## App Store Review رہنما

App Store Review Guideline 2.5.2 ایسے ڈاؤن لوڈ شدہ code کو محدود کرتی ہے جو ایپ کی صلاحیت شامل یا تبدیل کرے۔ محض `WKWebView` استعمال کرنا ہر OTA بنڈل کی منظوری نہیں ہے۔ بھیجی گئی binary کو اپ ڈیٹ کے بغیر بھی کارآمد رکھیں اور ہر نئی ریلیز سے پہلے [موجودہ اصول](https://developer.apple.com/app-store/review/guidelines/) دیکھیں۔

دو حدود کا لحاظ رکھیں:

پلگ اِن صرف HTML، CSS، JS، fonts اور تصاویر جیسے ویب assets بدلتا ہے؛ Swift binary نہیں۔ ZIP میں `.dylib` یا compiled native code رکھ دیں تو CLI ZIP بنا سکتا ہے، مگر iOS اسے ایپ storage سے چلانے نہیں دے گا۔

نئے native code پر منحصر JS کے لیے `min_native_version` استعمال کریں۔ پہلے نئی App Store binary شائع کریں؛ مناسب تنصیب کے بعد OTA بنڈل میں اس binary کا کم از کم version دیں۔ پرانی binaries بنڈل چھوڑ دیں گی۔

Capacitor ایپس میں سامنے آنے والے رد کی مثالیں:

- **“App downloads code that changes functionality”** — TestFlight جائزے میں OTA سے ایسی نئی مرکزی خصوصیت آئے جو دیکھی گئی binary میں نہ تھی۔ خصوصیت submission والی binary میں شامل کریں؛ بعد کی درستگیاں OTA سے دیں۔
- **Guideline 4.2.2، minimum functionality** — ایپ پہلے کھلنے پر بہت کم کام کرے اور OTA سے مکمل ہو۔ مکمل ایپ binary میں دیں، OTA کو bug fixes اور بہتری کے لیے رکھیں۔

## Keychain اور signing key

Signing **public** key، ایپ کی initialization config میں دی جاتی ہے۔ `setSigningKey()` method نہیں، نہ SDK update server سے متبادل معتبر key لیتا ہے۔ نئی ڈیوائس پر نصب binary میں شامل public key ملتی ہے۔ Signing **private** key ایپ سے باہر رکھیں۔ قابل اعتماد public key بدلنے کو نئی binary چاہیے؛ [Signing keys بدلیں](/how-to/rotate-signing-keys) دیکھیں۔

## TestFlight اور Xcode تشخیص

**Review prompt** کو development build میں آزمائیں۔ [Apple کی StoreKit دستاویز](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) کے مطابق development mode میں sheet دکھائی جا سکتی ہے، مگر TestFlight build میں درخواست کا اثر نہیں ہوتا۔ production میں iOS دکھانے کا فیصلہ کرتا ہے؛ `shown` نظر آنے کا ثبوت نہیں۔

**بنڈل دستخط** کو `npx native-update bundle verify` سے جانچیں۔ وہی public key دیں جو میزبان ایپ initialization کے وقت SDK کو دیتی ہے؛ اسے ZIP پر دستخط کرنے والی private key سے ملنا چاہیے۔ SDK محض `native-update.config.js` نام کی فائل سے key خود نہیں پڑھتا۔

Console.app میں مفید filters:

- `native-update` — پلگ اِن logs۔
- `BGTaskScheduler` — scheduling کی خرابی، مثلاً `notPermitted` (Info.plist میں identifier نہیں)، `tooManyPendingTaskRequests` یا `unavailable`۔
- `SKStoreReviewController` — review prompt نہ دکھنے کا OS فیصلہ۔

## iOS پر پلگ اِن کیا نہیں کرتا

**Push سے update شروع نہیں کرتا۔** Android اور iOS پر background check کے بعد مقامی update-available notifications آ سکتی ہیں۔ پلگ اِن APNs pushes وصول یا ان سے OTA download شروع نہیں کرتا۔ ایسی ضرورت ہو تو host ایپ میں الگ integration بنائیں۔

**اسٹور اپ ڈیٹ جبراً نصب نہیں کرتا۔** iOS میں Play Core جیسا نصب کرنے کا طریقہ نہیں۔ `getAppUpdateInfo()` نصب binary کو App Store کے version سے ملاتا ہے؛ iOS میں `performImmediateUpdate()`، App Store کھولتا ہے۔ پرانی binary کی صورت میں رسائی روکنی ہے یا نہیں، یہ میزبان ایپ طے کرتی ہے۔

**watchOS، tvOS یا visionOS معاونت نہیں۔** پلگ اِن صرف iOS کے لیے compile ہوتا ہے؛ ضرورت ہو تو issue درج کریں۔

## iOS پر مختصر جانچ

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

Simulator یا ڈیوائس پر startup سے `NativeUpdate.sync()` کا `SyncResult.status` دیکھیں، مثلاً `UP_TO_DATE` یا `UPDATE_AVAILABLE`۔ Xcode console میں `[native-update]` logs دیکھیں۔ نیا بنڈل کامیابی سے دکھنے کے بعد `NativeUpdate.notifyAppReady()` کال کریں؛ اسے چھوڑنے سے بنڈل غیر مصدقہ رہ سکتا ہے۔

Background tasks حقیقی ڈیوائس پر آزمائیں؛ simulator قابل اعتماد نہیں۔ `enableBackgroundUpdates()` سے schedule کریں، ڈیوائس lock اور plug in کریں، پھر انتظار کریں؛ iOS موقع کے مطابق منٹوں یا گھنٹوں بعد چلا سکتا ہے۔ Xcode debugger سے `Debug → Simulate Background Fetch` یا LLDB میں یہ private debug selector استعمال ہو سکتا ہے:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

یہ `_simulate*` صرف Xcode سے جڑی debug build میں چلتا ہے؛ release build میں نہیں۔

## اگلے مراحل

- [Android رہنما](./android.md) — Android کی متوازی ترتیب۔
- [Background Update تعارف](/reference/sdk/background-update/overview) — دونوں پلیٹ فارم کی scheduling۔
- [App Review تعارف](/reference/sdk/app-review/overview) — Apple prompt limit کے ساتھ مناسب call site۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
