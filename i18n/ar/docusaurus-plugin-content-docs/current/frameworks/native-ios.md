---
sidebar_position: 1.5
title: iOS الأصلي (Swift)
description: تحديثات ملفات موقّعة عبر الهواء مع التراجع والحد الأدنى للإصدار لتطبيقات iOS الأصلية المكتوبة بـSwift وSwiftUI، عبر حزمة Swift NativeUpdateSDK.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS الأصلي (Swift)

تجلب `NativeUpdateSDK` خدمة Native Update إلى تطبيق iOS مكتوب بـSwift أو SwiftUI، بالحساب والترخيص ولوحة التحكم نفسها التي تستخدمها إضافة Capacitor.

**ما الذي تحدّثه:** *حزمة ملفات*، أي ملف ZIP بالملفات التي يقرؤها تطبيقك (صور، إعدادات JSON، نصوص)، ولا تحتوي شيفرة أبدًا. لا تسمح إرشادات مراجعة App Store رقم 2.5.2 لتطبيق أصلي بتنزيل شيفرة، ولا يعرض الخادم على تطبيق iOS حزمة شيفرة أبدًا. انشر تغييرات الشيفرة عبر إصدار في App Store، والحد الأدنى للإصدار يوصل المستخدمين إليه.

| الحزمة | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| الإصدار | 1.4.0، من الوسم `v5.2.0` في المستودع |
| iOS | 16.0, Swift 5.9 |
| الاعتماديات | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. ويوفر النظام CryptoKit وSecurity وURLSession. |

## التثبيت

في Xcode اختر **File → Add Package Dependencies**، وأدخل `https://github.com/aoneahsan/native-update`، ثم أضف مكتبة `NativeUpdateSDK` إلى هدف تطبيقك. وفي `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

تأتي الحزمة ببيان الخصوصية الخاص بها (`UserDefaults`، السبب `CA92.1`)، فيتضمنه تقرير الخصوصية لتطبيقك.

## التشغيل

هيّئها مرة واحدة عند الإقلاع، قبل أن تقرأ أي شاشة ملفًا محدَّثًا. هناك تجري فحوص التشغيل البارد: السلامة، والتراجع، والبنية الثنائية الجديدة.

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

بعد ظهور الشاشة الأولى وعملها، في كل تشغيل:

```swift
NativeUpdate.notifyAppReady()
```

## قراءة الملفات المحدَّثة

تعيد `file()` النسخة المحدَّثة من الحزمة النشطة، أو `nil` إذا لم تكن فيها. عندها استخدم النسخة المضمّنة في التطبيق:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## الفحص والتنزيل

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

تبدّل `download(info, activation: .now)` فورًا. أما القيمة الافتراضية `.nextStart` فلا تغيّر الملفات أبدًا تحت شاشة معروضة.

## نشر حزمة

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

يحدد `--payload-type assets` أن ملف ZIP يحوي ملفات. لا يُعرض أبدًا على تطبيق Capacitor أو React Native، ولا تُعرض على هذه الحزمة حزمة ويب أبدًا.

## ما الذي تضمنه؟

- **السلامة:** لا تُستخدم الحزمة إلا بعد تطابق SHA-256 والتحقق من توقيع RSA-SHA256 بمفتاحك العام، ويُعاد فحص الاثنين في كل تشغيل بارد. لا يمكن إيقاف التوقيعات إلا في بنية تصحيح الأخطاء.
- **الأمان:** يرفض فك الضغط أي عنصر يخرج من مجلده وأي شيء يتجاوز حدود الحجم (افتراضيًا 100 ميغابايت للتنزيل و300 ميغابايت بعد فك الضغط).
- **التراجع:** الحزمة الجديدة التي لا تصل إلى `notifyAppReady()` خلال تشغيلين باردين يُتراجع عنها، ولا تُعرض على ذلك الجهاز مرة أخرى.
- **بنية ثنائية جديدة:** التحديث من App Store يُلغي الحزم المصنوعة للبنية السابقة.
- **القرص:** تُحفظ الحزم في Application Support وتُستثنى من النسخ الاحتياطي. بعد تشغيل سليم لا يبقى إلا الحزمة النشطة وهدف التراجع وتنزيل مُجهّز.
- **التنزيلات الجزئية:** إذا كان الخادم ما زال يحتفظ بإصدار الجهاز الحالي، ينزّل ترقيع `NUDELTA/1` صغيرًا ويبني الحزمة الجديدة من الحالية، ثم يفحصها كتنزيل كامل. ويعود إلى التنزيل الكامل عند أي مشكلة.

## الحد الأدنى للإصدار

تقرأ `UpdateFloor.check(.coldStart)` عند الإقلاع و`UpdateFloor.check(.resume)` عند العودة إلى التطبيق أدنى إصدار تسمح به على iOS. تحته يجرّب التطبيق أولًا تحديث ملفاته، ثم يعرض إشعارك لعدد من مرات التشغيل، ثم يبلّغ عن الجهاز؛ وفي وضع الحظر يمنع الاستخدام. يرسم تطبيقك الإشعار وشاشة الحظر، وتفتح `UpdateFloor.updateNow()` صفحة App Store.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

اضبط الحد الأدنى للإصدار من لوحة التحكم أو بالأمر `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## التطبيق النموذجي

`sdk/ios/Example` في المستودع تطبيق SwiftUI مبني على هذه الحزمة: الحزمة النشطة، والفحص، والتنزيل للتشغيل التالي أو فورًا، وإشعار الحد الأدنى للإصدار وحظره.

## رموز الأخطاء

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`، في `NativeUpdateError.code`. لا تحتوي الرسائل أبدًا على مسارات ملفات أو مفاتيح.
