---
sidebar_position: 1.5
title: نیٹو iOS (Swift)
description: Swift پیکیج NativeUpdateSDK کے ساتھ Swift اور SwiftUI کی نیٹو iOS ایپس کے لیے دستخط شدہ over-the-air asset updates، rollback اور کم از کم ورژن۔
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# نیٹو iOS (Swift)

`NativeUpdateSDK` Swift یا SwiftUI میں لکھی iOS ایپ میں Native Update لاتا ہے۔ یہ Capacitor پلگ ان والا اکاؤنٹ، لائسنس اور ڈیش بورڈ ہی استعمال کرتا ہے۔

**یہ کیا اپڈیٹ کرتا ہے:** ایک *asset بنڈل*، یعنی آپ کی ایپ جو فائلیں پڑھتی ہے (تصاویر، JSON کنفیگ، متن) ان کا ZIP، کبھی کوڈ نہیں۔ App Store کی ریویو گائیڈ لائن 2.5.2 نیٹو ایپ کو کوڈ ڈاؤن لوڈ کرنے نہیں دیتی، اور سرور iOS ایپ کو کبھی کوڈ بنڈل نہیں دیتا۔ کوڈ کی تبدیلیاں App Store ریلیز سے بھیجیں؛ کم از کم ورژن لوگوں کو اس تک لاتا ہے۔

| پیکیج | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| ورژن | 1.4.0، ریپوزٹری ٹیگ `v5.2.0` سے |
| iOS | 16.0, Swift 5.9 |
| Dependencies | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9۔ CryptoKit، Security اور URLSession سسٹم کے ساتھ آتے ہیں۔ |

## انسٹال کریں

Xcode میں **File → Add Package Dependencies** چنیں، `https://github.com/aoneahsan/native-update` لکھیں اور `NativeUpdateSDK` لائبریری اپنی ایپ کے ٹارگٹ میں شامل کریں۔ `Package.swift` میں:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

پیکیج اپنا privacy manifest (`UserDefaults`، وجہ `CA92.1`) ساتھ لاتا ہے، اس لیے ایپ کی privacy رپورٹ میں یہ شامل رہتا ہے۔

## شروع کریں

لانچ پر ایک بار، کسی بھی اسکرین کے اپڈیٹ شدہ فائل پڑھنے سے پہلے، initialize کریں۔ cold start کی جانچ وہیں ہوتی ہے: سالمیت، rollback، نئی binary۔

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

پہلی اسکرین دکھنے اور ٹھیک چلنے کے بعد، ہر start پر:

```swift
NativeUpdate.notifyAppReady()
```

## اپڈیٹ شدہ فائلیں پڑھیں

`file()` فعال بنڈل سے اپڈیٹ شدہ نقل لوٹاتا ہے، یا بنڈل میں نہ ہو تو `nil`۔ تب ایپ میں شامل نقل استعمال کریں:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## چیک اور ڈاؤن لوڈ کریں

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` فوراً بدل دیتا ہے۔ ڈیفالٹ `.nextStart` پہلے سے دکھ رہی اسکرین کے نیچے فائلیں کبھی نہیں بدلتا۔

## بنڈل شائع کریں

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` ZIP کو فائلوں کے طور پر نشان زد کرتا ہے۔ یہ Capacitor یا React Native ایپ کو کبھی نہیں دیا جاتا، اور اس پیکیج کو کبھی ویب بنڈل نہیں دیا جاتا۔

## یہ کیا یقینی بناتا ہے

- **سالمیت:** بنڈل تبھی استعمال ہوتا ہے جب اس کا SHA-256 ملے اور RSA-SHA256 دستخط آپ کی public key سے تصدیق ہو۔ ہر cold start پر دونوں دوبارہ جانچے جاتے ہیں۔ دستخط صرف debug build میں بند کیے جا سکتے ہیں۔
- **حفاظت:** unpack کرتے وقت اپنے فولڈر سے باہر جانے والی ہر entry اور سائز کی حد (ڈیفالٹ 100 MB ڈاؤن لوڈ، 300 MB unpack) سے بڑی ہر چیز مسترد ہوتی ہے۔
- **Rollback:** جو نیا بنڈل دو cold starts میں `notifyAppReady()` تک نہ پہنچے وہ واپس لے لیا جاتا ہے، اور وہ بنڈل اس ڈیوائس کو دوبارہ کبھی نہیں دیا جاتا۔
- **نئی binary:** App Store اپڈیٹ پچھلی build کے لیے بنے بنڈل ہٹا دیتی ہے۔
- **ڈسک:** بنڈل Application Support میں رہتے ہیں اور بیک اپ میں شامل نہیں ہوتے۔ کامیاب start کے بعد صرف فعال بنڈل، اس کا rollback ہدف اور ایک تیار ڈاؤن لوڈ رکھے جاتے ہیں۔
- **Delta ڈاؤن لوڈ:** موجودہ ورژن سرور پر موجود ہو تو چھوٹا `NUDELTA/1` patch آتا ہے، جس سے نیا بنڈل بنتا اور مکمل ڈاؤن لوڈ جیسی جانچ سے گزرتا ہے۔ مسئلہ ہو تو مکمل بنڈل لیا جاتا ہے۔

## کم از کم ورژن

لانچ پر `UpdateFloor.check(.coldStart)` اور ایپ میں واپسی پر `UpdateFloor.check(.resume)` وہ سب سے کم ورژن پڑھتے ہیں جس کی آپ iOS پر اجازت دیتے ہیں۔ اس سے نیچے ایپ پہلے اپنی asset اپڈیٹ آزماتی ہے، پھر کچھ starts تک آپ کا نوٹس دکھاتی ہے، پھر ڈیوائس کی رپورٹ کرتی ہے؛ block mode میں وہ روک دیتی ہے۔ نوٹس اور block اسکرین آپ کی ایپ بناتی ہے؛ `UpdateFloor.updateNow()` App Store کا صفحہ کھولتا ہے۔

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

کم از کم ورژن ڈیش بورڈ میں یا `npx native-update floor set <app> --platform ios --min-version 2.0.0` سے سیٹ کریں۔

## نمونہ ایپ

ریپوزٹری میں `sdk/ios/Example` اس پیکیج پر بنی SwiftUI ایپ ہے: فعال بنڈل، چیک، اگلے start یا ابھی کے لیے ڈاؤن لوڈ، اور کم از کم ورژن کا نوٹس اور block۔

## ایرر کوڈز

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`، `NativeUpdateError.code` میں۔ پیغامات میں کبھی فائل پاتھ یا keys نہیں ہوتیں۔
