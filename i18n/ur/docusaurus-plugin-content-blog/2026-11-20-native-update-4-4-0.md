---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Native Update 4.4.0 کے ریلیز نوٹس: Flutter ایپس کے لیے CLI سے Dart کوڈ پیچز، جو صرف اسی انجن کو پیش ہوتے ہیں جس کے لیے وہ بنے ہیں۔"
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0، 20 نومبر 2026 کو npm پر شائع ہوا۔ 4.4.7 تک اس کی پیچ ریلیزیں نیچے ہیں۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [4.4.7] - 2026-12-04

### اصلاحات

- Capacitor 8 پلگ اِنز کی peer dependencies اب 8.x ہی پر رہتی ہیں۔ 4.4.x CLI کی نئی npm انسٹالیشن اب Capacitor 9 کے پلگ اِن نہیں چنتی اور کمانڈ شروع ہونے سے پہلے ناکام نہیں ہوتی (ISSUE-31)۔

## [4.4.6] - 2026-11-21

### تبدیلیاں

- README میں "Available on" جدول اب Native Update کے تمام جاری مقامات (npm، website اور dashboard، docs) اور Get Native Update صفحے کا رابطہ دکھاتا ہے۔ AI integration guide کے روابط بھی ملائے گئے۔ کوڈ نہیں بدلا؛ پیکیج کے ساتھ `SDK_VERSION`، 4.4.6 ہوا۔

## [4.4.5] - 2026-11-20

### اضافے
- `set()` اب `applyOn: 'next-start'` لیتا ہے۔ بنڈل تیار ہو کر اگلے cold start پر لوڈ ہوتا ہے؛ کام کے بیچ reload نہیں ہوتا۔ اسی process کا `notifyAppReady()` اب ایسے تیار بنڈل کی تصدیق نہیں کرتا جو ابھی چلا ہی نہیں؛ بنڈل کے پہلے boot پر تصدیق ہوتی ہے، جبکہ دو غیر مصدقہ آغاز اب بھی rollback کرتے ہیں۔ ابتدائی قدر `'now'` ہے۔ Android پر تصدیق ہوئی (Growthify، 2026-11-20: پہلے آغاز پر بغیر reload تیار، دوسرے پر چل کر تصدیق)۔
- iOS پر `next-start` چلتے WebView کو نہیں بدلتا۔ cold start پر لاگو بنڈل کی بحالی کی Mac پر تصدیق ابھی باقی ہے۔

## [4.4.4] - 2026-11-20

### اصلاحات

- **`deploy --ota-tag` اور `ota-tag` درست `versionName` پڑھتے ہیں** (ISSUE-20)۔ پہلے CLI، `android/app/build.gradle` میں کہیں بھی پہلا `versionName "…"` اٹھا لیتی تھی؛ ClearHire کی تاریخ والے comment میں `versionName "1.12.0"` یا error string سے غلط `--min-native` اور tag بنتا تھا۔ اب صرف comment سے باہر سطر کے شروع والا `versionName` پڑھتی ہے، `versionName appVersionName` سے `appVersionName = "3.30.0"` تک پہنچتی ہے، اور صرف سادہ `x.y.z` قبول کرتی ہے۔

## [4.4.3] - 2026-11-20

### تبدیلیاں

- **Android، delta سے دوبارہ بننے کا log دیتا ہے:** مکمل ڈاؤن لوڈ کے بجائے `NUDELTA/1` patch آئے تو `NativeUpdate: Built <bundle> from a <n>-byte patch`۔ حقیقی فون اور live سرور پر 326 KB بنڈل کے لیے 33 KB اور 77 KB patches سے تصدیق ہوئی۔ یہ سطر نہ ہو تو مکمل ڈاؤن لوڈ ہوا۔
- React Capacitor مثال اب `configure()` کے بعد `notifyAppReady()` کال کرتی ہے؛ اس کے بغیر ہر بنڈل دو آغاز کے بعد واپس ہو جاتا تھا۔

## [4.4.2] - 2026-11-20

### تبدیلیاں

- **`deploy --ota-tag` اور `ota-tag` اب tag کا ورژن خود چنتے ہیں۔** `package.json` کا ورژن، مقامی `versionName` (`android/app/build.gradle` یا `--native-version`) سے اوپر نہ ہو تو tag اس کے اگلے patch سے بنتا ہے۔ web ورژن 1.1.11 اور binary ورژن 1.3.0 والی ایپ `1.3.1-nu1` جاری کرتی ہے؛ اگلی store ریلیز کو یہی ورژن رکھنا ہوگا۔ 4.4.1 اسے مسترد کرتا تھا۔ واضح `--version` مقامی ورژن سے اوپر نہ ہو تو اب بھی مسترد ہے۔

### سرور (شناخت `2026.11.20.3`)

- اپ لوڈ OTA tag (`1.16.1-nu2`، 50 حروف تک) قبول کرتا ہے؛ اس سرور شناخت سے پہلے 4.4.1 کے `--ota-tag` اپ لوڈ پر 422 آتا تھا۔ چینل کا تازہ ورژن `version_compare` سے چنا جاتا ہے، اس لیے store ورژن اپنے tags سے اوپر رہتا ہے۔ dashboard فارم بھی tags قبول کرتا ہے۔

## [4.4.1] - 2026-11-20

OTA ورژن tags۔ web اصلاح اب `<version>-nu<N>`، مثلاً `1.16.1-nu2`، کے نام سے اوپر سے بھیجی جا سکتی ہے۔ ایپ بتا سکتی ہے کہ چلتا build OTA سے آیا ہے اور اس کی store ریلیز ابھی باقی ہے۔

### اضافے

- **CLI `deploy --ota-tag nu`**، `<package.json version>-nu<N>` شائع کرتا ہے۔ N اس ورژن کے چینل میں موجود OTA builds گنتا ہے اور ورژن بدلنے پر 1 سے شروع ہوتا ہے۔ `--min-native` اب پہلے سے `android/app/build.gradle` کا `versionName` لیتا ہے، تاکہ بنڈل ایسی پرانی binary تک نہ جائے جس میں web code کے مطلوبہ plugins نہیں۔ اس `versionName` سے اوپر نہ ہونے والا ورژن patch بڑھانے کی ہدایت کے ساتھ مسترد ہوتا ہے؛ `1.16.0` ڈیوائس کو `1.16.0-nu1` نہیں دیا جاتا، کیونکہ tag اپنے اصل ورژن سے نیچے ترتیب پاتا ہے۔
- **CLI `deploy --dry-run`** ورژن، چینل اور کم از کم مقامی ورژن دکھاتا ہے؛ کچھ اپ لوڈ نہیں کرتا۔
- **CLI `ota-tag`** صرف اگلا tag دکھاتا ہے تاکہ مقامی دستخط کرنے والے scripts یہی ورژن `bundle create` میں رکھ سکیں۔
- **`compareVersions`** export ہوا؛ خود ورژن ملانے والی ایپس کے لیے پلگ اِن کی واحد ترتیب۔

### اصلاحات

- **ہر جگہ ورژن کی ایک ترتیب** (`src/core/version-order.ts`، Android `VersionOrder.kt`)۔ JavaScript، pre-release tags کو متن سمجھتا تھا؛ `1.16.1-nu10`، `1.16.1-nu9` سے نیچے آتا اور `checkForUpdate()` دسویں OTA build کو اپ ڈیٹ نہیں کہتا۔ کچھ helpers نقطوں پر تقسیم کرکے `1-nu1` کو 0 پڑھتے تھے۔ Android tag مکمل نظر انداز کرتا تھا، اس لیے cold start کے بعد منتظر `-nu2` کو چلتے `-nu1` سے ’’نیا نہیں‘‘ سمجھ کر صاف کیا جا سکتا تھا۔ سرور کا PHP `version_compare` پہلے درست ترتیب دیتا تھا؛ وہاں تبدیلی نہیں۔

## [4.4.0] - 2026-11-20

Flutter ایپس کے لیے Dart کوڈ اپ ڈیٹس۔ Capacitor پلگ اِن نہیں بدلا؛ ریلیز میں Flutter SDK 1.1.0 (pub.dev پر `native_update`) کا CLI اور protocol شامل ہے۔

### اضافے

- **CLI `bundle flutter-patch <release.apk>`** ریلیز APK سے Dart code patch (`lib/<abi>/libapp.so`) بناتا ہے اور ساتھ موزوں engine لکھتا ہے (`.runtime-keys`: اس APK کے `libflutter.so` کا SHA-256)۔
- **CLI `deploy --payload-type dart_aot`** patch اپ لوڈ کرتا ہے۔ `--runtime-keys` engine فہرست بدلتا ہے؛ پہلے سے ساتھ والی `.runtime-keys` پڑھی جاتی ہے۔

### سرور (شناخت `2026.11.20.1`)

- builds `dart_aot` ہو سکتے ہیں۔ صرف ایسی Flutter ایپ کو پیش ہوتے ہیں جو code update مانگے اور build کے کسی موزوں engine پر چلے۔ مختلف engine پر `RUNTIME_MISMATCH` آتا ہے؛ دوسرے SDK کو یہ build پیش نہیں ہوتا۔

### فون اور live سرور پر تصدیق

- patch اگلے cold start پر لوڈ ہوتا ہے۔ جس patch کی شروعات کی تصدیق نہ ہو وہ دو آغاز کے بعد واپس ہوتا اور دوبارہ پیش نہیں ہوتا (`ROLLED_BACK`)۔ غلط engine key اور جعلی دستخط دونوں مسترد ہوتے ہیں۔ نئی APK نصب کرنے پر patch ہٹ جاتا ہے، چاہے اس کے ورژن fields وہی ہوں۔
