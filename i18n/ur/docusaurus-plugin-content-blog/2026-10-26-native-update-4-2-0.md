---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Native Update 4.2.0 کے ریلیز نوٹس: اپ ڈیٹ کی جانچ بلنگ کی وجہ سے لگی روک بتاتی ہے، ساتھ میں ایسا پیغام جو ایپ دکھا سکتی ہے۔"
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0، 26 اکتوبر 2026 کو npm پر شائع ہوا۔ 4.2.4 تک اس کی پیچ ریلیزیں نیچے ہیں۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [4.2.4] - 2026-11-19

Android کے مقامی کوڈ کی اصلاحات، حقیقی فون پر دریافت اور تصدیق شدہ۔ صارف ایپس کو نیا store یا sideload build چاہیے؛ OTA بنڈل یہ تبدیلیاں نہیں لے جا سکتا۔

### اصلاحات

- **`maxBundleSize` کے بغیر flat `configure({ config })` پر Android OTA شروع نہیں ہوتی تھی۔** اختیاری فیلڈز کو `org.json` getters سے پڑھتے ہوئے غائب key پر غلطی آتی تھی۔ اب ہر اختیاری فیلڈ null-safe پڑھی جاتی ہے (ISSUE-14)۔
- **ناکام اپ ڈیٹ جانچ کو ’’اپ ڈیٹ نہیں‘‘ سمجھا جاتا تھا۔** مقامی جانچ اب ناکامی کا سبب log کرتی ہے اور web کی طرح `checkForUpdate()`، `NETWORK_ERROR` دیتی ہے۔
- **Android پر `applyUpdate()` ڈاؤن لوڈ شدہ بنڈل نہیں ڈھونڈتی تھی۔** `list()` بنڈلز string میں دیتی تھی؛ اب دوبارہ array ہے، بنڈل لاگو ہوتا ہے اور دوسری بار ڈاؤن لوڈ نہیں ہوتا (ISSUE-15)۔
- **لاگو بنڈل کی اپنی `configure()` کو locked کہہ کر رد کیا جاتا تھا۔** یکساں ترتیب دوبارہ دینے پر اب کامیابی ملتی ہے؛ بدلی ہوئی ترتیب `reset()` تک اب بھی مسترد ہے (ISSUE-16)۔
- **ہر cold start پر لاگو بنڈل کھو جاتا تھا۔** راستہ اب Capacitor کی بحالی والی جگہ محفوظ ہوتا ہے؛ پرانی native binary کے بنڈل کو store update کے بعد ہٹا دیا جاتا ہے (ISSUE-17)۔
- **پرانے بنڈلز ڈیوائس پر ہمیشہ رہتے تھے۔** صحت مند boot کے بعد صرف فعال بنڈل، اس کا rollback ہدف اور نیا تیار ڈاؤن لوڈ رکھا جاتا ہے۔ `delete({ keepVersions })` فعال یا rollback بنڈل نہیں ہٹاتا (ISSUE-18)۔
- **In-app review نتائج میں typed نام** `displayed` اور `canRequest` اب Android و iOS پر ہیں؛ `shown` اور `allowed` ایک minor release تک باقی ہیں (ISSUE-11)۔

## [4.2.3] - 2026-11-16

### تبدیلیاں

- ریلیز CLI اب `commander` 15 استعمال کرتی ہے؛ کمانڈز اور اختیارات وہی ہیں۔
- بنڈلز Node 26.13.1 LTS پر Rollup 4.68 سے دوبارہ بنے، dependencies تازہ مستحکم ورژن پر ہیں۔ API نہیں بدلی؛ پیکیج اور CLI کو Node 24.16 یا نیا چاہیے۔

## [4.2.2] - 2026-11-04

### اصلاحات

- **ہر ایپ میں "Capacitor plugin "App" already registered"۔** بنڈلز میں `@capacitor/app` اور `@capacitor/device` شامل ہو گئے تھے، اس لیے پلگ اِن ایپ کی اپنی نقل کے ساتھ دوبارہ رجسٹر ہوتا تھا۔ اب تمام `@capacitor/*` پیکیجز external ہیں اور یہ دونوں optional peers ہیں۔ API نہیں بدلی۔

### تبدیلیاں

- CLI میں `ora` 10؛ اس کی Node 22 حد، پیکیج کی اپنی حد سے کم ہے۔ dependencies تازہ مستحکم ورژن پر۔

## [4.2.1] - 2026-10-30

### اصلاحات

- **R8 کے ساتھ Android release builds۔** پلگ اِن اپنے R8 rules (`consumerProguardFiles`) ہر صارف ایپ کو دیتا ہے، اس لیے `minifyEnabled true` والے build کو الگ rules نہیں چاہییں۔ پہلے Google Play services classpath میں نہ ہوں تو Play Core review library کی وجہ سے `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite` پر build رک جاتا تھا۔ اس کے لیے لگایا `-dontwarn` ہٹا دیں۔ API نہیں بدلی۔

## [4.2.0] - 2026-10-26

### اضافے

- **اپ ڈیٹ جانچ میں billing hold۔** ہوسٹڈ سروس کے پاس نئی ریلیز ہو مگر developer account رعایتی مدت سے زیادہ اپنے plan کی حد سے اوپر ہونے پر فراہمی رکی ہو تو `checkForUpdate()` اور `getLatest()` اب `held: true`، رکا ہوا `version`/`latestVersion` اور `heldMessage` دیتے ہیں۔ `available`، `false` رہتا ہے، لہٰذا کچھ ڈاؤن لوڈ نہیں ہوتا؛ ایپ صارفین کو `heldMessage` دکھا سکتی ہے۔ web، Android، iOS پر دستیاب۔ یہ فیلڈ نہ بھیجنے والے سرور متاثر نہیں۔
