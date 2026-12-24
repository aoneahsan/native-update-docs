---
sidebar_position: 2
title: iOS प्लेटफ़ॉर्म गाइड
description: iOS Capacitor ऐप में native-update जोड़ने के लिए Info.plist, BGTaskScheduler पहचानकर्ता, बैकग्राउंड क्षमता, ATS, समीक्षा सीमाएँ, keychain, App Store नियम और privacy manifest समझें।
keywords: [native-update ios, capacitor ios ota, bgtaskscheduler permitted identifiers, skstorereviewcontroller throttling, ios background app refresh native update, app store review guidelines ota]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS प्लेटफ़ॉर्म गाइड

iOS पर `native-update` Swift में लिखा Capacitor प्लगइन है। रनटाइम SDK Capacitor ब्रिज से iOS तक पहुँचता है। बैकग्राउंड काम के लिए होस्ट ऐप की क्षमताएँ चाहिए; App Store खोलना और समीक्षा अनुरोध प्लेटफ़ॉर्म API लेते हैं। यहाँ ज़रूरी होस्ट सेटअप और डिवाइस जाँच हैं।

पाँच हिस्से हैं: iOS लक्ष्य और Capacitor संस्करण, Info.plist में BGTaskScheduler पहचानकर्ता/बैकग्राउंड मोड/ATS, Privacy manifest, App Store समीक्षा नियम और TestFlight/Xcode डिबगिंग। क्रम नए iOS प्रोजेक्ट में जोड़ने के अनुसार है।

## लक्ष्य संस्करण और निर्भरताएँ

प्लगइन की `NativeUpdate.podspec` में `ios.deployment_target = '16.0'` आवश्यक है। होस्ट ऐप का `ios/App/Podfile` कम से कम यही रखे। संस्करण 5.2.0 की जाँच iOS सिम्युलेटर पर हुई है; अपडेट किया गया ऐप जारी करने से पहले उसे किसी डिवाइस पर आज़माएँ।

प्लगइन एक ही package पर निर्भर है, [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, जो bundles खोलता है; SPM और CocoaPods इसे अपने आप ले आते हैं। Xcode 15+ का Swift Package Manager रास्ता (`File → Add Package Dependencies`) और पुराना CocoaPods, दोनों चलते हैं। Capacitor 9 SPM को प्राथमिकता देता है; प्लगइन दोनों का समर्थन करता है। SPM के लिए:

```
File → Add Package Dependencies → choose the `native-update` package
```

CocoaPods के लिए:

```bash
cd ios/App
pod install
```

`npx cap sync ios` चुना तरीका चलाता है। एक प्रोजेक्ट में Capacitor core के लिए SPM और CocoaPods साथ चल सकते हैं, लेकिन `native-update` में header-search-path टकराव हो सकता है। एक तरीका चुनकर उसी पर रहें।

## Info.plist में जोड़ें

बैकग्राउंड जाँच चालू करने पर होस्ट ऐप की `ios/App/App/Info.plist` में task पहचानकर्ता और background app refresh मोड जोड़ें। iOS रनटाइम क्षमताएँ होस्ट ऐप की फ़ाइल से पढ़ता है।

### BGTaskSchedulerPermittedIdentifiers

बैकग्राउंड सुविधा `BGTaskScheduler` (iOS 13+) लेती है। iOS केवल सूची में मौजूद पहचानकर्ता के task चलाता है। इसके बिना हर `BGTaskScheduler.shared.submit()` को `.notPermitted` मिलता है और बैकग्राउंड जाँच चुपचाप नहीं चलती।

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

ये पहचानकर्ता iOS बैकग्राउंड task पंजीकरण के लिए हैं। वर्तमान `BGAppRefreshTask` केवल उपलब्धता जाँचता है; Live Update बंडल डाउनलोड या लागू नहीं करता। task कब चलेगा, iOS तय करता है।

प्लगइन fork करके पहचानकर्ता बदलें तो इस कुंजी और `BackgroundUpdatePlugin.swift` के स्थिर मान, **दोनों** बदलें। स्ट्रिंग ठीक मेल न खाए तो iOS पंजीकरण अस्वीकार करेगा। परिणाम समझे बिना पहचानकर्ता न बदलें; मौजूदा उपयोगकर्ताओं के निर्धारित task छूटेंगे और अगली शुरुआत पर फिर निर्धारित होंगे।

### UIBackgroundModes

वर्तमान बैकग्राउंड सुविधा `BGAppRefreshTask` लेती है, इसलिए background app refresh मोड चाहिए। यह `BGProcessingTask` पंजीकृत नहीं करती।

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

Xcode के Signing & Capabilities में होस्ट ऐप की background fetch/app refresh क्षमता चालू करें। बने ऐप के `UIBackgroundModes` मान की पुष्टि करें।

इस API के लिए “Remote notifications” क्षमता आवश्यक नहीं। वैकल्पिक iOS अपडेट सूचना बैकग्राउंड जाँच के बाद स्थानीय रूप से आती है; APNs नहीं लेती। इस पर निर्भर होने से पहले स्थानीय सूचना अनुमति माँगें।

ऐप शुरू होते ही बैकग्राउंड task पंजीकृत करें, ताकि iOS ऐप को बिना स्क्रीन के खोले, तब भी जाँच चल सके:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

प्लगइन URLSession से HTTPS पर बंडल डाउनलोड करता है। Apple का App Transport Security (ATS) डिफ़ॉल्ट रूप से चालू है और साधारण HTTP रोकता है। प्लगइन के अपने framework Info.plist में सभी `NSAllowsArbitraryLoads*` मान स्पष्ट रूप से `false` हैं, ताकि होस्ट ऐप गलती से मनमाने लोड स्वीकार करे तो भी सुरक्षा रहे।

CLI `server start` स्थानीय निरीक्षण सर्वर है, v5 डिवाइस बैकएंड नहीं। ATS छूट इसे SDK के साथ संगत नहीं बनाती। डिवाइस टेस्ट के लिए होस्टेड सेवा या [API अनुबंध](/backend/api-contract) लागू करने वाला HTTPS बैकएंड लें।

### अपडेट संदेश (वैकल्पिक)

प्लगइन ऐप-भीतर समीक्षा के लिए `SKStoreReviewController` लेता है; सिस्टम शब्द दिखाता है। iOS पर प्लगइन अपना अपडेट संदेश नहीं दिखाता—Apple, Android Play जैसा “App Update Prompt” API नहीं देता। App Store भेजने से पहले अपना संदेश चाहिए तो React/Vue आदि UI में दिखाएँ और पुष्टि पर `NativeUpdate.openAppStore()` बुलाएँ।

## Privacy manifest (iOS 17.4+)

Apple को कुछ API इस्तेमाल के कारण बताने वाला privacy manifest चाहिए। 5.2.0 से प्लगइन नीचे दी गई दोनों प्रविष्टियों के साथ अपना `PrivacyInfo.xcprivacy` साथ लाता है, और Xcode उसे ऐप की privacy report में जोड़ देता है। पुराने संस्करण वाला ऐप इन्हें अपने manifest में घोषित करता है। [Apple की गाइड](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) देखें।

iOS स्रोत में इस उदाहरण से संबंधित दो required-reason API श्रेणियाँ हैं:

`NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`) — प्लगइन अंतिम sync समय जैसी गैर-संवेदनशील स्थिति रखता है। कारण `CA92.1` है (दस्तावेज़ के अनुसार उसी ऐप की जानकारी तक पहुँच)।

`NSPrivacyAccessedAPICategoryFileTimestamp` (फ़ाइल टाइमस्टैम्प API) — इंस्टॉल के समय बंडल फ़ाइल के समय देखता है। कारण `C617.1` है (ऐप या समूह कंटेनर के भीतर)।

होस्ट ऐप की `PrivacyInfo.xcprivacy` को `ios/App/App/` में रखें:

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

ऐप और हर शामिल SDK के अन्य required-reason API जाँचें। Xcode की privacy report और App Store Connect अपलोड परिणाम से अंतिम आर्काइव सत्यापित करें; पूरी होस्ट घोषणा उसकी अन्य निर्भरताओं पर भी निर्भर है।

## SKStoreReviewController की सीमा

प्लगइन का `requestReview()`, `AppStore.requestReview(in:)` बुलाता है। Apple की बताई सीमा प्रति ऐप, प्रति उपयोगकर्ता, 365 दिनों में 3 अनुरोध है। iOS इसे लागू करता है; आपका कोड अधिक बार बुलाए तो चौथा और आगे का अनुरोध चुपचाप कुछ न करेगा।

प्लगइन `AppReviewConfig` से अपनी सीमाएँ भी लगाता है:

`minimumLaunchCount` (डिफ़ॉल्ट 3) — इतनी शुरुआतों से पहले समीक्षा नहीं माँगेगा।

`minimumDaysSinceInstall` (डिफ़ॉल्ट 7) — पहली शुरुआत के इतने दिन बाद तक अनुरोध नहीं करेगा।

`minimumDaysSinceLastPrompt` (डिफ़ॉल्ट 90) — इस अवधि में प्लगइन फिर अनुरोध नहीं भेजेगा। इससे सिस्टम शीट दिखाने की गारंटी नहीं मिलती।

शीट दिखी या नहीं, iOS प्रोग्राम को नहीं बताता। सफल नेटिव कॉल `shown: true` और संगतता नाम `displayed: true` लौटा सकती है; दोनों दिखी हुई UI का प्रमाण नहीं। इसे उपलब्धता के अनुसार प्रयास मानें।

सेटिंग और उपयोग के लिए [App Review परिचय](/reference/sdk/app-review/overview) देखें।

## App Store समीक्षा नियम

[App Store Review Guideline 2.5.2](https://developer.apple.com/app-store/review/guidelines/) ऐप की सुविधा या व्यवहार बदलने वाला डाउनलोड कोड सीमित करता है। `WKWebView` होने से हर OTA सामग्री की स्वतः स्वीकृति नहीं मिलती। जमा बाइनरी उपयोगी हो, OTA केवल वर्तमान नियम से अनुमत बदलाव करे, और प्रकाशित करने से पहले रिलीज़ को उस नियम से जाँचें।

प्लगइन की दो सीमाएँ हैं, जिन्हें पार करने की कोशिश न करें:

प्लगइन केवल वेब एसेट—HTML, CSS, JS, फ़ॉन्ट, चित्र—बदलता है; नेटिव Swift बाइनरी नहीं। iOS sandbox ऐप स्टोरेज से मनमानी बाइनरी चलाने नहीं देता। `.dylib` या संकलित नेटिव कोड वाला बंडल CLI बना सकता है (वह दिए फ़ोल्डर का ZIP बनाता है), लेकिन iOS लोड न करने पर रनटाइम इंस्टॉल विफल होगा।

नए नेटिव कोड पर निर्भर JS के लिए `min_native_version` है। पहले नई स्टोर बाइनरी जारी करें। पर्याप्त इंस्टॉल होने पर OTA बंडल को नए बाइनरी संस्करण वाला `min_native_version` देकर भेजें। पुरानी बाइनरी बंडल छोड़ देंगी।

होस्ट ऐप में दो समीक्षा जोखिम जाँचें:

**डाउनलोड कोड व्यवहार बदलता है।** नई नेटिव क्षमता और बड़ी नई सुविधाएँ जमा बाइनरी में दें। न्यूनतम जमा शेल को OTA से अलग ऐप न बनाएँ।

**जमा ऐप अधूरा है।** अपडेट से पहले भी इंस्टॉल बाइनरी उपयोगी हो। अपडेट जाँच अनुपलब्ध रखकर पहली शुरुआत जाँचें।

## Keychain उपयोग

हस्ताक्षर की **सार्वजनिक** कुंजी ऐप के initialization कॉन्फ़िगरेशन में दी जाती है। `setSigningKey()` मेथड नहीं है और SDK अपडेट सर्वर से नई भरोसे की कुंजी नहीं लाता। नया डिवाइस ऐप बाइनरी इंस्टॉल करता है और उसी में निर्धारित सार्वजनिक कुंजी लेता है। हस्ताक्षर की **निजी** कुंजी ऐप से बाहर रखें। विश्वसनीय सार्वजनिक कुंजी बदलने के लिए नई बाइनरी चाहिए; [हस्ताक्षर कुंजियाँ बदलें](/how-to/rotate-signing-keys) देखें।

## TestFlight और Xcode डिबगिंग

iOS पर ऐप-भीतर समीक्षा और बंडल हस्ताक्षर सत्यापन, दोनों को TestFlight संदर्भ में जाँचना उपयोगी है।

समीक्षा अनुरोध को विकास बिल्ड में जाँचें। [Apple StoreKit दस्तावेज़](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) कहता है कि विकास मोड में समीक्षा दृश्य दिखता है; TestFlight से वितरित बिल्ड में नहीं। प्रोडक्शन में प्लेटफ़ॉर्म अनुरोध दबा सकता है; प्लगइन का `shown` दृश्य का प्रमाण नहीं।

हस्ताक्षर जाँच के लिए होस्ट ऐप की सार्वजनिक कुंजी से `npx native-update bundle verify` चलाएँ। वह हस्ताक्षर निजी कुंजी से न मिले तो ऐप वितरण तरीका चाहे जो हो, जाँच विफल होगी। SDK नाम से `native-update.config.js` फ़ाइल नहीं पढ़ता; होस्ट ऐप initialization में विश्वसनीय कुंजी दे।

Xcode डिबगिंग में Console.app पर ऐप प्रक्रिया के ये फ़िल्टर उपयोगी हैं:

`native-update` — हर प्लगइन लॉग पंक्ति के आगे यह है। इससे केवल प्लगइन आउटपुट देखें।

`BGTaskScheduler` — बैकग्राउंड task शेड्यूल के iOS लॉग। जाँच न चले तो पंजीकरण और submit त्रुटि देखें, फिर बने Info.plist में होस्ट पहचानकर्ता और background मोड जाँचें।

`SKStoreReviewController` — समीक्षा अनुरोध जाँचते समय उपयोगी, लेकिन लॉग से किसी खास उपयोगकर्ता ने शीट देखी, यह न मानें।

## iOS पर प्लगइन क्या नहीं करता

पुश सूचना से अपडेट शुरू करना। बैकग्राउंड जाँच के बाद Android और iOS पर स्थानीय अपडेट-उपलब्ध सूचना आ सकती है। प्लगइन APNs पुश नहीं लेता या उससे OTA डाउनलोड शुरू नहीं करता। APNs से व्यवहार चाहिए तो होस्ट ऐप में स्वयं जोड़ें।

अनिवार्य स्टोर अपडेट इंस्टॉल। iOS में Play जैसा ऐप-भीतर बाइनरी इंस्टॉल नहीं है। `getAppUpdateInfo()` इंस्टॉल बाइनरी की तुलना App Store खोज से करता है; iOS पर `performImmediateUpdate()` App Store खोलता है। पुरानी बाइनरी होने पर पहुँच रोकनी है या नहीं, होस्ट ऐप तय करे।

WatchOS, tvOS या visionOS। प्लगइन केवल iOS के लिए संकलित होता है। Capacitor का WatchOS extension समर्थन सीमित है और वहाँ प्लगइन जाँचा नहीं गया। ज़रूरत हो तो issue दर्ज करें।

## iOS पर छोटी जाँच

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

सिम्युलेटर या डिवाइस पर चलाकर पुष्टि करें:

शुरुआत में `NativeUpdate.sync()` से `UP_TO_DATE` या `UPDATE_AVAILABLE` जैसी `status` वाली `SyncResult` आए। नेटिव `sync()` डाउनलोड या लागू किए बिना उपलब्धता जाँचता है। विफलता पर परिणाम और डिवाइस लॉग देखें।

उसी कोड रास्ते से `NativeUpdate.notifyAppReady()` बिना त्रुटि चले। Android की तरह इसे छोड़ने पर SDK “पुष्टि की प्रतीक्षा” स्थिति में रह सकता है।

बैकग्राउंड task की अंतिम जाँच वास्तविक डिवाइस पर करें। बैकग्राउंड अपडेट चालू करें, ऐप छोड़ें और पंजीकरण व उपलब्धता जाँच परिणाम देखें। निर्धारित task कब चलेगा, iOS तय करता है। केवल डिबग के लिए Xcode के LLDB से पंजीकृत पहचानकर्ता का अनुकरण किया जा सकता है:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

यह निजी डिबग selector केवल Xcode से जुड़े विकास बिल्ड में लें।

## अगले चरण

- समान Android सतह के लिए [Android गाइड](./android.md)।
- दोनों प्लेटफ़ॉर्म के शेड्यूल मॉडल के लिए [Background Update परिचय](/reference/sdk/background-update/overview)।
- Apple समीक्षा सीमा के आसपास उपयोग के लिए [App Review परिचय](/reference/sdk/app-review/overview)।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
