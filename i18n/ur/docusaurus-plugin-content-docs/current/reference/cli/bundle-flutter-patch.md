---
sidebar_position: 6
title: "bundle flutter-patch — Flutter APK سے Dart کوڈ کی اپ ڈیٹ بنائیں"
description: "native-update bundle flutter-patch، Flutter ریلیز APK سے dart_aot patch ZIP اور متعلقہ engine hash بناتا ہے، جسے native_update استعمال کرنے والی sideloaded Android ایپس پر جاری کیا جا سکتا ہے۔"
keywords: [native-update flutter-patch, flutter code push, dart_aot, flutter ota code update, libapp.so patch]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — Flutter APK سے کوڈ کی اپ ڈیٹ بنائیں

**`native-update bundle flutter-patch <apk>`، Flutter ریلیز APK سے patch ZIP بناتا ہے جس میں compiled Dart کوڈ (APK میں موجود ہر architecture کے لیے `lib/<abi>/libapp.so`) اور `.runtime-keys` فائل ہوتی ہے۔ اس فائل میں متعلقہ Flutter engine کی شناخت درج ہوتی ہے۔** ZIP کو `--payload-type dart_aot` کے ساتھ جاری کریں۔ صرف [`native_update` 1.1.0+ استعمال کرنے والی ایپس جن میں کوڈ اپ ڈیٹس فعال ہوں](/frameworks/flutter#dart-code-updates-sideloaded-android-builds) اسے لیتی ہیں؛ Google Play سے نصب ایپ کبھی نہیں۔

یہ کمانڈ صرف مقامی فائلوں پر کام کرتی ہے اور نیٹ ورک درخواست نہیں کرتی۔

## استعمال

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| آپشن | پہلے سے طے شدہ قدر | وضاحت |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | patch ZIP کا پتہ؛ `<file>.runtime-keys` ساتھ لکھی جاتی ہے |
| `--assets <dir>` | — | اس فولڈر کی فائلیں بھی بھیجیں، جنہیں ایپ `NativeUpdate.file()` سے پڑھے گی |

## مثال

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` خود `patch.zip.runtime-keys` پڑھتا ہے۔ `--signature` نہ ہو تو سرور ایپ کی محفوظ کلید سے patch پر دستخط کرتا ہے؛ اپنی کلید استعمال کرنی ہو تو پہلے [`bundle sign`](./bundle-sign.md) چلائیں۔

## Engine کی کلید

`.runtime-keys` میں APK کے `libflutter.so` کا SHA-256 ہوتا ہے۔ ڈیوائس اپنے چلتے ہوئے engine کا یہی hash بھیجتی ہے، اور سرور صرف مطابقت ہونے پر patch پیش کرتا ہے۔ باقی تنصیبات کو `RUNTIME_MISMATCH` ملتا ہے اور ان کا موجودہ کوڈ برقرار رہتا ہے۔ patch اسی Flutter ورژن سے بنائیں جس سے صارفین کی موجودہ APK بنی تھی؛ Flutter اپ گریڈ کے بعد نئے ورژن کے patch سے پہلے نئی APK جاری کریں۔
