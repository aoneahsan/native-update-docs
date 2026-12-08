---
sidebar_position: 6
title: bundle flutter-patch — تحويل Flutter APK إلى تحديث لشيفرة Dart
description: يحوّل أمر native-update bundle flutter-patch نسخة Flutter APK إلى تصحيح dart_aot مضغوط وبصمة المحرك الموافق لنشره على تطبيقات Android المثبتة مباشرةً.
keywords: [native-update flutter-patch, Flutter OTA, dart_aot, libapp.so]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — تحويل Flutter APK إلى تحديث شيفرة

**يقرأ `native-update bundle flutter-patch <apk>` ملف APK لإصدار Flutter وينشئ ZIP يحتوي شيفرة Dart المترجمة (`lib/<abi>/libapp.so` لكل معمارية في APK)، مع ملف `.runtime-keys` يحدد محرك Flutter المتوافق مع التصحيح.** انشر ZIP باستخدام `--payload-type dart_aot`. لا تقبله إلا التطبيقات التي تستخدم [`native_update` 1.1.0 أو أحدث مع تفعيل تحديثات الشيفرة](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds)، بشرط أن تكون مثبتة مباشرةً لا عبر Google Play.

يعمل الأمر على الملفات المحلية فقط ولا يتصل بالشبكة.

## الصيغة

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| الخيار | الافتراضي | ملاحظات |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | مسار ZIP الناتج؛ يُكتب `<file>.runtime-keys` بجانبه |
| `--assets <dir>` | — | تضمين ملفات المجلد ليقرأها التطبيق باستخدام `NativeUpdate.file()` |

## مثال

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

يقرأ `deploy` ملف `patch.zip.runtime-keys` تلقائيًا. من دون `--signature`، يوقع الخادم التصحيح بالمفتاح المحفوظ للتطبيق؛ وإذا استخدمت مفتاحك، فشغّل [`bundle sign`](./bundle-sign.md) أولًا.

## مفتاح المحرك

يحفظ `.runtime-keys` بصمة SHA-256 لملف `libflutter.so` في APK. يرسل الجهاز البصمة نفسها لمحركه الحالي، ولا يعرض الخادم التصحيح إلا عند تطابقهما. تعود `RUNTIME_MISMATCH` لأي تثبيت آخر، ويستمر تشغيل شيفرته الحالية. ابنِ التصحيح بإصدار Flutter نفسه الذي استخدمته لنسخة APK لدى المستخدمين؛ وبعد ترقية Flutter، انشر APK جديدًا قبل أي تصحيح مبني بالإصدار الجديد.
