---
sidebar_position: 1.5
title: नेटिव iOS (Swift)
description: Swift पैकेज NativeUpdateSDK के साथ Swift और SwiftUI वाले नेटिव iOS ऐप के लिए हस्ताक्षरित ओवर-द-एयर एसेट अपडेट, रोलबैक और न्यूनतम वर्शन।
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# नेटिव iOS (Swift)

`NativeUpdateSDK` Swift या SwiftUI में लिखे iOS ऐप में Native Update लाता है। यह Capacitor प्लगइन वाला ही खाता, लाइसेंस और डैशबोर्ड इस्तेमाल करता है।

**यह क्या अपडेट करता है:** एक *एसेट बंडल*, यानी आपके ऐप द्वारा पढ़ी जाने वाली फ़ाइलों (इमेज, JSON कॉन्फ़िग, टेक्स्ट) का ZIP, कभी कोड नहीं। App Store की समीक्षा गाइडलाइन 2.5.2 नेटिव ऐप को कोड डाउनलोड करने नहीं देती, और सर्वर iOS ऐप को कभी कोड बंडल नहीं देता। कोड बदलाव App Store रिलीज़ से भेजें; न्यूनतम वर्शन लोगों को उस तक लाता है।

| पैकेज | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| संस्करण | 1.4.0, रिपॉज़िटरी टैग `v5.2.0` से |
| iOS | 16.0, Swift 5.9 |
| निर्भरताएँ | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9। CryptoKit, Security और URLSession सिस्टम के साथ आते हैं। |

## इंस्टॉल करें

Xcode में **File → Add Package Dependencies** चुनें, `https://github.com/aoneahsan/native-update` डालें और `NativeUpdateSDK` लाइब्रेरी को अपने ऐप टारगेट में जोड़ें। `Package.swift` में:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

पैकेज अपना प्राइवेसी मैनिफ़ेस्ट (`UserDefaults`, कारण `CA92.1`) साथ लाता है, इसलिए ऐप की प्राइवेसी रिपोर्ट में वह शामिल रहता है।

## शुरू करें

लॉन्च पर एक बार, किसी भी स्क्रीन के अपडेट की गई फ़ाइल पढ़ने से पहले, इनिशियलाइज़ करें। कोल्ड स्टार्ट की जाँचें वहीं चलती हैं: अखंडता, रोलबैक, नई बाइनरी।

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

पहली स्क्रीन दिखने और ठीक चलने के बाद, हर स्टार्ट पर:

```swift
NativeUpdate.notifyAppReady()
```

## अपडेट की गई फ़ाइलें पढ़ें

`file()` सक्रिय बंडल से अपडेट की गई कॉपी लौटाता है, या बंडल में वह न हो तो `nil`। तब ऐप में बनी कॉपी इस्तेमाल करें:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## जाँचें और डाउनलोड करें

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` तुरंत बदल देता है। डिफ़ॉल्ट `.nextStart` पहले से दिख रही स्क्रीन के नीचे फ़ाइलें कभी नहीं बदलता।

## बंडल प्रकाशित करें

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` ZIP को फ़ाइलों के रूप में चिह्नित करता है। Capacitor या React Native ऐप को यह कभी नहीं दिया जाता, और इस पैकेज को कभी वेब बंडल नहीं दिया जाता।

## इसकी गारंटी

- **अखंडता:** बंडल तभी इस्तेमाल होता है जब उसका SHA-256 मेल खाए और RSA-SHA256 हस्ताक्षर आपकी सार्वजनिक कुंजी से सत्यापित हो। हर कोल्ड स्टार्ट पर दोनों फिर जाँचे जाते हैं। हस्ताक्षर केवल डीबग बिल्ड में बंद किए जा सकते हैं।
- **सुरक्षा:** अनपैक करते समय अपने फ़ोल्डर से बाहर जाने वाली हर एंट्री और आकार सीमा (डिफ़ॉल्ट 100 MB डाउनलोड, 300 MB अनपैक) से बड़ी हर चीज़ अस्वीकार होती है।
- **रोलबैक:** जो नया बंडल दो कोल्ड स्टार्ट में `notifyAppReady()` तक नहीं पहुँचता, वह वापस ले लिया जाता है, और वह बंडल उस डिवाइस को फिर कभी नहीं दिया जाता।
- **नई बाइनरी:** App Store अपडेट पुराने बिल्ड के लिए बने बंडल हटा देता है।
- **डिस्क:** बंडल Application Support में रहते हैं और बैकअप में शामिल नहीं होते। सफल स्टार्ट के बाद केवल सक्रिय बंडल, उसका रोलबैक लक्ष्य और एक तैयार डाउनलोड रखे जाते हैं।
- **डेल्टा डाउनलोड:** डिवाइस का वर्तमान संस्करण सर्वर पर हो तो छोटा `NUDELTA/1` पैच आता है। उससे नया बंडल बनकर पूर्ण डाउनलोड जैसी जाँच से गुजरता है; समस्या हो तो पूरा डाउनलोड होता है।

## न्यूनतम वर्शन

लॉन्च पर `UpdateFloor.check(.coldStart)` और ऐप पर लौटने पर `UpdateFloor.check(.resume)` वह सबसे निचला वर्शन पढ़ते हैं जिसे आप iOS पर अनुमति देते हैं। उससे नीचे ऐप पहले अपना एसेट अपडेट आज़माता है, फिर कुछ स्टार्ट तक आपकी सूचना दिखाता है, फिर डिवाइस की रिपोर्ट करता है; ब्लॉक मोड में वह रोक देता है। सूचना और ब्लॉक स्क्रीन आपका ऐप बनाता है; `UpdateFloor.updateNow()` App Store पेज खोलता है।

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

न्यूनतम वर्शन डैशबोर्ड में या `npx native-update floor set <app> --platform ios --min-version 2.0.0` से सेट करें।

## सैंपल ऐप

रिपॉज़िटरी में `sdk/ios/Example` इस पैकेज पर बना SwiftUI ऐप है: सक्रिय बंडल, जाँच, अगले स्टार्ट या अभी के लिए डाउनलोड, और न्यूनतम वर्शन की सूचना व ब्लॉक।

## त्रुटि कोड

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, `NativeUpdateError.code` में। संदेशों में कभी फ़ाइल पाथ या कुंजियाँ नहीं होतीं।
