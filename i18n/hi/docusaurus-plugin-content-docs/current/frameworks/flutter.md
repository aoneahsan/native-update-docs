---
sidebar_position: 3
title: Flutter
description: pub.dev के native_update पैकेज से Flutter ऐप में हस्ताक्षरित OTA एसेट अपडेट, रोलबैक, साइडलोड Android बिल्ड के लिए Dart कोड अपडेट, और Google Play ऐप-भीतर अपडेट तथा समीक्षा।
keywords: [flutter ota, flutter asset updates, flutter code push, flutter dart code update, flutter in-app update, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update), Capacitor प्लगइन वाले खाते, लाइसेंस और डैशबोर्ड से Flutter ऐप में Native Update जोड़ता है।

**क्या अपडेट होता है:** हर इंस्टॉल पर *एसेट बंडल*—चित्र, JSON कॉन्फ़िगरेशन और ऐप द्वारा पढ़े जाने वाले पाठ का ZIP। संस्करण 1.1.0 से Google Play के बाहर वितरित ऐप अपने Dart कोड के अपडेट भी ले सकते हैं ([नीचे](#dart-code-updates-sideloaded-android-builds))। Google Play से इंस्टॉल बिल्ड कोड अपडेट नहीं माँगता।

| पैकेज | `native_update` |
|---|---|
| संस्करण | 1.2.0 |
| Android | minSdk 26; पूरा समर्थन |
| iOS | 16.0: एसेट अपडेट, रोलबैक, डेल्टा डाउनलोड, न्यूनतम वर्शन और ऐप-भीतर समीक्षा। Dart कोड अपडेट केवल Android पर रहते हैं। iOS पर Flutter का सपोर्ट 1.4.0 में है, जो अभी pub.dev पर नहीं आया है। |

## इंस्टॉल करें

```yaml
dependencies:
  native_update: ^1.2.0
```

Android ऐप का `minSdk` कम से कम 26 रखें। प्लगइन स्वयं INTERNET अनुमति घोषित करता है।

## शुरू करें

किसी स्क्रीन के अपडेटेड फ़ाइल पढ़ने से पहले, `main()` में `init` बुलाएँ:

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),       // the app's nu_app_ key
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'), // verifies every bundle
  ));
  runApp(const MyApp());
}
```

पहली स्क्रीन सही चलने के बाद, हर शुरुआत पर:

```dart
await NativeUpdate.notifyAppReady();
```

## अपडेटेड फ़ाइलें पढ़ें

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` अपडेटेड प्रति लौटाता है। सक्रिय बंडल में फ़ाइल न हो तो `null` देता है; तब ऐप में साथ आया एसेट लें।

## जाँचें और डाउनलोड करें

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info); // used from the next cold start
  case NativeUpdateRequired():
    // ask for a store update
  case UpToDate() || UpdateHeld():
    break;
}
```

`download(info, activation: Activation.now)` तुरंत बदलाव लागू करता है।

## बंडल प्रकाशित करें

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Dart कोड अपडेट (साइडलोड Android बिल्ड) {#dart-code-updates-sideloaded-android-builds}

Play ऐप को नया कोड डाउनलोड करने नहीं देता, इसलिए यह अपने वितरित ऐप के लिए है: सीधे डाउनलोड किया APK, एंटरप्राइज़ रिलीज़ या टेस्ट समूह। Google Play से इंस्टॉल बिल्ड, स्विच चालू होने पर भी, कोड पैच नहीं माँगता या लोड करता। iOS भी इसे नहीं लेता।

1. `MainActivity` को `NativeUpdateFlutterActivity` से बढ़ाएँ। `local_auth` की तरह `FlutterFragmentActivity` चाहिए तो `NativeUpdateFlutterFragmentActivity` से बढ़ाएँ। यह Flutter इंजन शुरू होने से पहले चलने वाला Dart कोड चुनता है, ताकि खराब पैच भी ऐप की शुरुआत न रोक सके।
2. `<application>` के भीतर `android/app/src/main/AndroidManifest.xml` में कॉन्फ़िगरेशन दें:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. `main()` में `init(...)` की जगह `await NativeUpdate.initFromManifest();` बुलाएँ। एसेट बंडल की तरह ऐप तैयार होने पर `notifyAppReady()` बुलाएँ।

नया Dart कोड भेजने के लिए इंस्टॉल ऐप वाले Flutter संस्करण से रिलीज़ APK बनाएँ, फिर:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

इसका व्यवहार:

- **एक पैच, एक इंजन।** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) APK की `libflutter.so` का SHA-256 `patch.zip.runtime-keys` में लिखता है। सर्वर पैच केवल उसी इंजन वाले इंस्टॉल को देता है; बाकी को `RUNTIME_MISMATCH` मिलता है। Flutter अपग्रेड के बाद पहले नया APK भेजें।
- **पूरा प्रोग्राम, अंतर वाला पैच नहीं।** पैच पूरा संकलित Dart कोड है। कोई भी APK इंस्टॉल उसे अलग कर देता है, भले `versionCode` और `versionName` समान हों। इसलिए पैच अपने मूल APK से आगे नहीं चलता।
- **एसेट बंडल जैसी जाँच।** इंजन शुरू होने से पहले SHA-256 और RSA-SHA256 जाँच, `notifyAppReady()` के बिना दो शुरुआतों पर रोलबैक, और वापस लिया संस्करण उस डिवाइस को फिर नहीं दिया जाता।
- `NativeUpdate.codeUpdatesActive()` बताता है कि चल रहा Dart कोड पैच से आया है या नहीं।

## न्यूनतम वर्शन {#update-floor}

न्यूनतम वर्शन की सुविधा 1.4.0 में आती है, जो अभी pub.dev पर नहीं आया है। नीचे का कोड उसी वर्शन के लिए है।

Native Update में ऐप का न्यूनतम वर्शन तय करें। उससे पुराना वर्शन चलाने वाला डिवाइस पहले ख़ुद को अपडेट करने की कोशिश करता है, फिर उपयोगकर्ता को बताता है, और ब्लॉक मोड में पूरी स्क्रीन के ब्लॉक पर रुक जाता है। यह Android और iOS पर एक जैसा काम करता है।

```dart
Future<void> checkFloor(UpdateFloorTrigger trigger) async {
  final floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict == UpdateFloorVerdict.block) {
    showUpdateBlock();
  } else if (floor.verdict == UpdateFloorVerdict.notice && !floor.noticeDismissed) {
    showUpdateNotice(floor.startsLeft);
  }
}

// In the root widget's initState: the first frame of a cold start, then every resume. Never on a timer.
WidgetsBinding.instance.addPostFrameCallback((_) => checkFloor(UpdateFloorTrigger.coldStart));
_lifecycle = AppLifecycleListener(onResume: () => checkFloor(UpdateFloorTrigger.resume));

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

न्यूनतम वर्शन से नीचे:

1. डिवाइस पहले ख़ुद को अपडेट करता है: Android पर Play का तुरंत अपडेट, फिर अगली शुरुआत के लिए हस्ताक्षरित बंडल। उस पहली बार में नतीजा ज़्यादा से ज़्यादा 10 मिनट तक `wait` रहता है (न्यूनतम वर्शन में तय पहली बार का इंतज़ार), इसलिए आपका ऐप अभी कुछ नहीं दिखाता। `floor.waitUntil` पर या अगली बार ऐप पर लौटने पर `NativeUpdate.updateFloorStatus()` फिर कॉल करें; इससे कोई अनुरोध नहीं भेजा जाता।
2. बाद का हर कोल्ड स्टार्ट बची हुई शुरुआतों के साथ आपकी सूचना दिखाता है। ऐप पर लौटना कभी शुरुआत नहीं गिना जाता।
3. उनमें से तीसरी शुरुआत पर (1 से 50 तक तय कर सकते हैं) डिवाइस अपने अपडेट लॉग के साथ Native Update को एक अटका-डिवाइस रिपोर्ट भेजता है। ब्लॉक मोड में आपका ऐप तब से ब्लॉक स्क्रीन दिखाता है; निगरानी मोड में, जो डिफ़ॉल्ट है, सूचना बनी रहती है।
4. न्यूनतम वर्शन तक पहुँचने वाला डिवाइस एक रिकवरी संकेत भेजता है।

सूचना और ब्लॉक आपके ऐप की अपनी स्क्रीनें हैं, आपके शब्दों में: SDK कुछ नहीं बनाता। “अभी अपडेट करें” न्यूनतम वर्शन में दिया गया स्टोर लिंक, वहाँ दिया गया कोई दूसरा HTTPS लिंक, या इस ऐप का अपना Play या App Store पेज खोलता है। ऑफ़लाइन होने पर न कोई शुरुआत गिनी जाती है, न कोई रिपोर्ट भेजी जाती है; डिवाइस पिछली बार पढ़े गए न्यूनतम वर्शन पर टिका रहता है। रिपोर्ट में वर्शन, OS, डिवाइस मॉडल, नेटवर्क का प्रकार और अपडेट लॉग होते हैं, SDK के बनाए एक रैंडम इंस्टॉल ID के साथ, और कुछ भी निजी नहीं। `checkUpdateFloor(trigger, storeUpdate: false)` या `otaUpdate: false` ख़ुद को अपडेट करने का वह चरण छोड़ देता है।

और जानकारी: [न्यूनतम वर्शन तय करें](/how-to/set-an-update-floor)।

## इसकी गारंटी

- **अखंडता:** SHA-256 और RSA-SHA256 हस्ताक्षर मिलने पर ही बंडल इस्तेमाल होता है। हर नई शुरुआत पर दोनों फिर जाँचे जाते हैं।
- **सुरक्षा:** ZIP खोलते समय फ़ोल्डर से बाहर निकलने वाली प्रविष्टि (Zip-Slip) और आकार सीमा से बड़ी सामग्री अस्वीकार होती है।
- **रोलबैक:** नया बंडल दो नई शुरुआतों में `notifyAppReady()` तक न पहुँचे तो लौटता है और उस डिवाइस को फिर नहीं दिया जाता।
- **नई बाइनरी:** स्टोर या साइडलोड अपडेट पुराने बिल्ड के बंडल हटाता है। कोड अपडेट चालू हों तो कोई भी APK इंस्टॉल उन्हें हटाता है।
- **डेल्टा डाउनलोड (1.2.0+):** डिवाइस का वर्तमान संस्करण सर्वर पर हो तो छोटा `NUDELTA/1` पैच आता है। उससे नया बंडल बनकर पूर्ण डाउनलोड जैसी जाँच से गुजरता है; समस्या हो तो पूरा डाउनलोड होता है।

## Play ऐप-भीतर अपडेट और समीक्षा

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Google Play के बाहर इंस्टॉल बिल्ड को `PlayUpdateOutcome.notPlayInstall` मिलता है। उन उपयोगकर्ताओं को अपने डाउनलोड पेज पर भेजें।
