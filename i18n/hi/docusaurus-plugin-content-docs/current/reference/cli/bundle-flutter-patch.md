---
sidebar_position: 6
title: "bundle flutter-patch — Flutter APK को Dart कोड अपडेट में बदलें"
description: "native-update bundle flutter-patch, Flutter रिलीज़ APK से dart_aot पैच ZIP और उसका इंजन हैश लिखता है; इसे native_update पैकेज के साइडलोड किए Android इंस्टॉल पर भेजा जा सकता है।"
keywords: [native-update flutter-patch, flutter code push, dart_aot, flutter ota code update, libapp.so patch]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — Flutter APK को कोड अपडेट में बदलें

**`native-update bundle flutter-patch <apk>` Flutter रिलीज़ APK पढ़ता है और उसके संकलित Dart कोड (`lib/<abi>/libapp.so`, APK की हर आर्किटेक्चर के लिए) का पैच ZIP बनाता है। साथ में `.runtime-keys` फ़ाइल लिखता है, जो पैच के Flutter इंजन को पहचानती है।** ZIP को `--payload-type dart_aot` के साथ भेजें। इसे केवल [कोड अपडेट चालू रखने वाले `native_update` 1.1.0+ ऐप](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds) लेते हैं; Google Play से इंस्टॉल बिल्ड कभी नहीं।

यह कमांड केवल स्थानीय फ़ाइलों पर काम करता है और नेटवर्क अनुरोध नहीं भेजता।

## उपयोग रूप

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| विकल्प | डिफ़ॉल्ट | विवरण |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | पैच ZIP का स्थान; बगल में `<file>.runtime-keys` लिखा जाता है |
| `--assets <dir>` | — | इस फ़ोल्डर की फ़ाइलें भी भेजें; ऐप उन्हें `NativeUpdate.file()` से पढ़ेगा |

## उदाहरण

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` अपने आप `patch.zip.runtime-keys` पढ़ता है। `--signature` न हो तो सर्वर ऐप की संग्रहित कुंजी से पैच पर हस्ताक्षर करता है। अपनी कुंजी लगानी हो तो पहले [`bundle sign`](./bundle-sign.md) चलाएँ।

## इंजन कुंजी

`.runtime-keys` में APK की `libflutter.so` का SHA-256 हैश होता है। डिवाइस अपने चल रहे इंजन का वही हैश भेजता है और सर्वर केवल मेल होने पर पैच देता है। बाकी इंस्टॉल को `RUNTIME_MISMATCH` मिलता है और उनका मौजूदा कोड चलता रहता है। पैच उसी Flutter संस्करण से बनाएँ जिससे उपयोगकर्ताओं के पास मौजूद APK बना था। Flutter अपग्रेड के बाद उससे बने पैच से पहले नया APK जारी करें।
