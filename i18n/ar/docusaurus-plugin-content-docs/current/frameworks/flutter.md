---
sidebar_position: 3
title: Flutter
description: تحديثات OTA موقّعة للملفات مع التراجع، وتحديثات شيفرة Dart لملفات Android المثبّتة خارج المتجر، مع تحديث Google Play والتقييم داخله، باستخدام native_update من pub.dev.
keywords: [flutter ota, تحديث ملفات flutter, flutter code push, تحديث شيفرة dart, native_update pub.dev]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Flutter

تجلب [`native_update`](https://pub.dev/packages/native_update) وظائف Native Update إلى تطبيقات Flutter، باستخدام الحساب والترخيص ولوحة التحكم نفسها الخاصة بإضافة Capacitor.

**ما تحدّثه:** *حزمة ملفات*، وهي ZIP لما يقرؤه التطبيق من صور وتهيئة JSON ونصوص، على كل تثبيت. منذ 1.1.0، يمكن أيضًا لتطبيق توزعه خارج Google Play تلقي تحديثات شيفرة Dart؛ راجع [التفاصيل أدناه](#dart-code-updates-sideloaded-android-builds). لا يطلب التطبيق المثبّت من Google Play تحديث الشيفرة.

| الحزمة | `native_update` |
|---|---|
| الإصدار | 1.4.0 |
| Android | minSdk 26؛ مدعوم بالكامل |
| iOS | 16.0: تحديثات الملفات، والتراجع، والتنزيلات الجزئية، والحد الأدنى للإصدار، وطلب التقييم. تبقى تحديثات شيفرة Dart على Android فقط |

## التثبيت

```yaml
dependencies:
  native_update: ^1.4.0
```

اضبط `minSdk` لتطبيق Android على 26 أو أكثر. تعلن الإضافة صلاحية INTERNET بنفسها.

## بدء التشغيل

استدعِ `init` داخل `main()` قبل أن تقرأ أي شاشة ملفًا محدّثًا:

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

بعد عمل الشاشة الأولى، عند كل بدء:

```dart
await NativeUpdate.notifyAppReady();
```

## قراءة الملفات المحدّثة

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

يعيد `file()` النسخة المحدّثة، أو `null` إذا لم تحتوها الحزمة النشطة. عندئذ استخدم الملف المضمّن في التطبيق.

## الفحص والتنزيل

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

أما `download(info, activation: Activation.now)` فيحوّل الحزمة فورًا.

## نشر حزمة

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## تحديثات شيفرة Dart لتطبيقات Android المثبّتة خارج المتجر {#dart-code-updates-sideloaded-android-builds}

لا يسمح Play للتطبيقات بتنزيل شيفرة؛ لذا يخص هذا المسار التطبيقات التي توزعها بنفسك، مثل APK مباشر أو نشر مؤسسي أو مجموعة اختبار. لا يطلب بناء مثبّت من Google Play ترقيع شيفرة ولا يحمّله، حتى لو فعّلت الخيار. لا يعمل المسار على iOS.

1. اجعل `MainActivity` ترث `NativeUpdateFlutterActivity`، أو `NativeUpdateFlutterFragmentActivity` عندما تحتاج إلى `FlutterFragmentActivity` كما في `local_auth`. تختار هذه الفئة شيفرة Dart التي ستعمل قبل بدء محرك Flutter، حتى لا يمنع ترقيع معطوب تشغيل التطبيق.
2. ضع التهيئة داخل `<application>` في `android/app/src/main/AndroidManifest.xml`:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. في `main()`، استدعِ `await NativeUpdate.initFromManifest();` بدل `init(...)`، ثم `notifyAppReady()` بعد تشغيل التطبيق، كما تفعل مع حزم الملفات.

لنشر شيفرة Dart جديدة، ابنِ APK للإنتاج بإصدار Flutter نفسه الذي يستخدمه التطبيق المثبّت، ثم:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

سلوكه:

- **محرك واحد لكل ترقيع.** يسجل [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) بصمة SHA-256 لملف `libflutter.so` في APK داخل `patch.zip.runtime-keys`. لا يعرض الخادم الترقيع إلا للتثبيتات التي تشغّل ذلك المحرك، ويعيد `RUNTIME_MISMATCH` للبقية. بعد ترقية Flutter، انشر APK جديدًا أولًا.
- **البرنامج كاملًا، لا فرقًا جزئيًا.** يحتوي الترقيع شيفرة Dart المجمّعة كاملة. يضع أي تثبيت APK الترقيع جانبًا، حتى لو احتفظ بـ`versionCode` و`versionName`، فلا يبقى ترقيع بعد APK الذي بُني منه.
- **فحوص حزم الملفات نفسها.** تُفحص SHA-256 وRSA-SHA256 قبل بدء المحرك، ويحدث التراجع بعد محاولتي تشغيل دون `notifyAppReady()`، ولا يُعرض الإصدار المتراجع عنه على الجهاز نفسه مجددًا.
- يبيّن `NativeUpdate.codeUpdatesActive()` ما إذا كانت شيفرة Dart الجارية جاءت من ترقيع.

## ما الذي تضمنه؟

- **السلامة:** لا تُستخدم حزمة إلا بعد مطابقة SHA-256 والتحقق من توقيع RSA-SHA256، ويُعاد الفحص عند كل بدء جديد.
- **سلامة فك الأرشيف:** تُرفض أي مادة تغادر مجلدها (Zip-Slip) أو تتجاوز حدود الحجم.
- **التراجع:** إذا لم تصل الحزمة الجديدة إلى `notifyAppReady()` خلال محاولتي تشغيل، تعود سابقتها ولا يُعرض الإصدار المعطوب على الجهاز مرة أخرى.
- **ملف تطبيق جديد:** يُخرج تحديث المتجر أو التثبيت المباشر الحزم المصممة للبناء الأقدم. عند تفعيل تحديثات الشيفرة، يخرجها أي تثبيت APK جديد.
- **التنزيلات الجزئية منذ 1.2.0:** إذا شغّل الجهاز إصدارًا يحتفظ به الخادم، ينزّل ترقيع `NUDELTA/1` صغيرًا ويعيد بناء الحزمة من الحالية، ثم يفحصها كتنزيل كامل. يعود إلى التنزيل الكامل عند أي مشكلة.

## تحديث Google Play والتقييم داخل التطبيق

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

يعيد البناء المثبّت خارج Google Play `PlayUpdateOutcome.notPlayInstall`؛ وجّه أصحابه إلى صفحة التنزيل لديك.
