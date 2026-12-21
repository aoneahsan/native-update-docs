---
sidebar_position: 3
title: "Flutter"
description: "pub.dev کے native_update پیکیج سے Flutter ایپس میں دستخط شدہ asset OTA اپ ڈیٹس اور خرابی پر واپسی، sideloaded Android builds کے لیے Dart code updates، اور Google Play in-app update و review۔"
keywords: [flutter ota, flutter asset updates, flutter code push, flutter dart code update, flutter in-app update, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update)، Flutter ایپس کو Native Update سے جوڑتا ہے۔ یہ Capacitor پلگ اِن والا ہی اکاؤنٹ، لائسنس اور ڈیش بورڈ استعمال کرتا ہے۔

**کیا اپ ڈیٹ ہوتا ہے؟** ہر تنصیب پر ایپ کی پڑھی جانے والی فائلوں (تصاویر، JSON config، عبارت) کی ZIP، یعنی *asset bundle*۔ 1.1.0 سے Google Play کے باہر خود تقسیم کی گئی ایپ [Dart code updates](#dart-code-updates-sideloaded-android-builds) بھی لے سکتی ہے۔ Google Play سے نصب build کبھی code patch نہیں مانگتی۔

| پیکیج | `native_update` |
|---|---|
| ورژن | 1.2.0 |
| Android | minSdk 26؛ مکمل معاونت |
| iOS | 16.0: asset updates، rollback، delta ڈاؤن لوڈ، کم از کم ورژن اور in-app review۔ Dart کوڈ اپڈیٹس صرف Android پر رہتی ہیں۔ iOS پر Flutter کی سپورٹ 1.4.0 میں ہے، جو ابھی pub.dev پر نہیں آیا۔ |

## تنصیب

```yaml
dependencies:
  native_update: ^1.2.0
```

Android ایپ کا `minSdk` کم از کم 26 رکھیں۔ پلگ اِن خود INTERNET permission درج کرتا ہے۔

## آغاز

کوئی screen اپ ڈیٹ شدہ فائل پڑھنے سے پہلے `main()` میں `init` کال کریں:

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

ہر آغاز پر پہلی screen کام کرنے لگے تو:

```dart
await NativeUpdate.notifyAppReady();
```

## اپ ڈیٹ شدہ فائلیں پڑھیں

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` اپ ڈیٹ شدہ فائل، یا فعال بنڈل میں وہ نہ ہو تو `null` لوٹاتا ہے۔ اس صورت میں ایپ کے ساتھ آیا asset استعمال کریں۔

## چیک اور ڈاؤن لوڈ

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

`download(info, activation: Activation.now)` فوری تبدیلی کرتا ہے۔

## بنڈل شائع کریں

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Dart code updates (sideloaded Android builds) {#dart-code-updates-sideloaded-android-builds}

Play ایپس کو code ڈاؤن لوڈ کرنے کی اجازت نہیں دیتا، اس لیے یہ صرف ان ایپس کے لیے ہے جو آپ خود تقسیم کرتے ہیں: براہِ راست APK، ادارے میں تقسیم یا ٹیسٹ گروپ۔ Google Play سے نصب build، switch فعال ہونے پر بھی، code patch نہ مانگتی ہے نہ چلاتی ہے۔ iOS بھی انہیں نہیں لیتا۔

1. `MainActivity` کو `NativeUpdateFlutterActivity` سے extend کریں، یا `FlutterFragmentActivity` لازم ہو (مثلاً `local_auth` کے لیے) تو `NativeUpdateFlutterFragmentActivity` استعمال کریں۔ یہ Flutter engine شروع ہونے سے پہلے Dart code چنتی ہے، اس لیے خراب patch ایپ کو شروع ہونے سے نہیں روک سکتا۔
2. `android/app/src/main/AndroidManifest.xml` میں `<application>` کے اندر ترتیب دیں:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. `main()` میں `init(...)` کے بجائے `await NativeUpdate.initFromManifest();` کال کریں، پھر asset bundles کی طرح ایپ تیار ہونے پر `notifyAppReady()` کال کریں۔

نیا Dart code بھیجنے کے لیے نصب شدہ ایپ والے ہی Flutter ورژن سے release APK بنائیں، پھر:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

اس کا رویہ:

- **ہر patch کے لیے ایک engine۔** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md)، APK کے `libflutter.so` کا SHA-256، `patch.zip.runtime-keys` میں محفوظ کرتا ہے۔ سرور صرف اسی engine والی تنصیبات کو patch دیتا ہے؛ باقی کو `RUNTIME_MISMATCH`۔ Flutter اپ گریڈ کے بعد پہلے نئی APK جاری کریں۔
- **مکمل پروگرام، فرق کی فائل نہیں۔** patch پورا compiled Dart code ہے۔ کوئی بھی نئی APK تنصیب اسے کنارے رکھ دیتی ہے، خواہ `versionCode` اور `versionName` نہ بدلے ہوں؛ patch اپنی اصل APK سے آگے نہیں چلتا۔
- **Asset بنڈل جیسی جانچیں۔** engine شروع ہونے سے پہلے SHA-256 اور RSA-SHA256؛ دو آغاز `notifyAppReady()` کے بغیر گزرنے پر واپسی؛ واپس بدلا ورژن اس ڈیوائس کو دوبارہ پیش نہیں کیا جاتا۔
- `NativeUpdate.codeUpdatesActive()` بتاتا ہے کہ چلتا Dart code patch سے آیا ہے یا نہیں۔

## کم از کم ورژن {#update-floor}

کم از کم ورژن کی سہولت 1.4.0 میں ہے، جو ابھی pub.dev پر نہیں آیا۔ نیچے کا کوڈ اسی ورژن کے لیے ہے۔

Native Update میں ایپ کا کم از کم ورژن مقرر کریں۔ اس سے پرانا ورژن چلانے والی ڈیوائس پہلے خود کو اپ ڈیٹ کرنے کی کوشش کرتی ہے، پھر صارف کو بتاتی ہے، اور بلاک موڈ میں پوری اسکرین کے بلاک پر رک جاتی ہے۔ یہ Android اور iOS پر ایک جیسا کام کرتا ہے۔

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

کم از کم ورژن سے نیچے:

1. ڈیوائس پہلے خود کو اپ ڈیٹ کرتی ہے: Android پر Play کی فوری اپ ڈیٹ، پھر اگلے اسٹارٹ کے لیے دستخط شدہ بنڈل۔ اس پہلی بار میں نتیجہ زیادہ سے زیادہ 10 منٹ تک `wait` رہتا ہے (کم از کم ورژن میں مقرر پہلی بار کا انتظار)، اس لیے آپ کی ایپ ابھی کچھ نہیں دکھاتی۔ `floor.waitUntil` پر یا اگلی بار ایپ پر واپسی پر `NativeUpdate.updateFloorStatus()` دوبارہ کال کریں؛ اس سے کوئی درخواست نہیں بھیجی جاتی۔
2. بعد کا ہر کولڈ اسٹارٹ باقی اسٹارٹس کے ساتھ آپ کی اطلاع دکھاتا ہے۔ ایپ پر واپسی کبھی اسٹارٹ نہیں گنی جاتی۔
3. ان میں سے تیسرے اسٹارٹ پر (1 سے 50 تک مقرر ہو سکتے ہیں) ڈیوائس اپنے اپ ڈیٹ لاگ کے ساتھ Native Update کو اٹکنے کی ایک رپورٹ بھیجتی ہے۔ بلاک موڈ میں آپ کی ایپ تب سے بلاک اسکرین دکھاتی ہے؛ نگرانی موڈ میں، جو ڈیفالٹ ہے، اطلاع برقرار رہتی ہے۔
4. کم از کم ورژن تک پہنچنے والی ڈیوائس بحالی کا ایک سگنل بھیجتی ہے۔

اطلاع اور بلاک آپ کی ایپ کی اپنی اسکرینیں ہیں، آپ کے الفاظ میں: SDK کچھ نہیں بناتا۔ “ابھی اپ ڈیٹ کریں” کم از کم ورژن میں دیا گیا اسٹور کا لنک، وہاں دیا گیا کوئی اور HTTPS لنک، یا اس ایپ کا اپنا Play یا App Store صفحہ کھولتا ہے۔ آف لائن ہونے پر نہ کوئی اسٹارٹ گنا جاتا ہے، نہ کوئی رپورٹ بھیجی جاتی ہے؛ ڈیوائس آخری بار پڑھے گئے کم از کم ورژن پر قائم رہتی ہے۔ رپورٹ میں ورژن، OS، ڈیوائس ماڈل، نیٹ ورک کی قسم اور اپ ڈیٹ لاگ ہوتے ہیں، SDK کے بنائے ہوئے ایک بے ترتیب انسٹال ID کے ساتھ، اور کچھ بھی ذاتی نہیں۔ `checkUpdateFloor(trigger, storeUpdate: false)` یا `otaUpdate: false` خود کو اپ ڈیٹ کرنے کا وہ مرحلہ چھوڑ دیتا ہے۔

مزید: [کم از کم ورژن مقرر کریں](/how-to/set-an-update-floor)۔

## کیا یقینی بنایا جاتا ہے

- **سالمیت:** بنڈل SHA-256 اور RSA-SHA256 دستخط درست ہونے پر ہی استعمال ہوتا ہے۔ ہر cold start پر دونوں دوبارہ جانچے جاتے ہیں۔
- **حفاظت:** فولڈر سے باہر نکلنے والی entry (Zip-Slip) یا مقررہ سائز سے بڑی فائل unpack کرتے وقت مسترد ہوتی ہے۔
- **واپسی:** نیا بنڈل دو cold starts میں `notifyAppReady()` تک نہ پہنچے تو پچھلا بحال ہوتا ہے؛ خراب بنڈل دوبارہ اس ڈیوائس کو نہیں ملتا۔
- **نئی binary:** اسٹور یا sideload سے نئی build پرانی build کے بنڈلز غیر فعال کرتی ہے۔ code updates فعال ہوں تو کسی بھی نئی APK تنصیب پر وہ غیر فعال ہوتے ہیں۔
- **Delta ڈاؤن لوڈ (1.2.0+):** موجودہ ورژن سرور پر موجود ہو تو چھوٹا `NUDELTA/1` patch آتا ہے، جس سے نیا بنڈل بنتا اور مکمل ڈاؤن لوڈ جیسی جانچ سے گزرتا ہے۔ مسئلہ ہو تو مکمل بنڈل لیا جاتا ہے۔

## Play in-app update اور review

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Google Play کے باہر سے نصب build کو `PlayUpdateOutcome.notPlayInstall` ملتا ہے۔ ایسے صارفین کو اپنے ڈاؤن لوڈ صفحے پر بھیجیں۔
