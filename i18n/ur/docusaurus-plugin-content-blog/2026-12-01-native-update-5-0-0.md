---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Native Update 5.0.0 کے ریلیز نوٹس: Capacitor 9 کی peer dependencies، Android پر AGP 9.4.1 اور compile SDK 37، اور iOS 16 کم از کم؛ عوامی API نہیں بدلی۔"
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0، 1 دسمبر 2026 کو npm پر شائع ہوا۔ 5.0.4 تک اس کی پیچ ریلیزیں نیچے ہیں۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [5.0.4] - 2026-12-08

### تبدیلیاں

- `native-update jobs status --wait` اور `deploy --wait` اب ٹائمر پر بار بار پوچھنے کے بجائے جاب کو سنتے ہیں۔ ہوسٹڈ سروس جاب کے جواب میں ایک `live` بلاک بھیجتی ہے (Supabase Realtime، اکاؤنٹ کا اپنا topic)؛ CLI اس سے Node کے بلٹ اِن WebSocket کے ذریعے جڑتی ہے، جڑتے وقت اور ہر سگنل پر جاب دوبارہ پڑھتی ہے، اور پہلے کی طرح دس منٹ کی حد پر رک جاتی ہے۔ جو سرور یہ بلاک نہیں بھیجتا، یا جس socket تک مشین نہیں پہنچ پاتی، وہاں CLI جاب کو وقفوں سے پڑھتی ہے: وقفہ 2 سیکنڈ سے شروع ہو کر ہر بار دگنا ہوتا ہے اور 30 سیکنڈ تک جاتا ہے۔
- README اور AI انٹیگریشن گائیڈ سے دستاویزات تک جانے والے لنک اب سلیش پر ختم ہوتے ہیں، یعنی اسی پتے پر جو دستاویزات کی سائٹ دیتی ہے، اس لیے کوئی لنک ری ڈائریکٹ سے ہو کر نہیں جاتا۔
- `native-update monitor` خود ہوسٹ کیے گئے بیک اینڈ کا `/api/stats` ایک بار پڑھ کر بند ہو جاتا ہے؛ اب یہ ہر پانچ سیکنڈ بعد دوبارہ نہیں پڑھتا۔ جس سرور میں یہ روٹ نہیں، اس کے لیے ایک پیغام ڈیش بورڈ کی طرف رہنمائی کرتا ہے۔
- `example-apps/node-express` کا حوالہ سرور اب `127.0.0.1` پر سنتا ہے، جب تک `HOST` کچھ اور نہ بتائے (پہلے یہ ہر انٹرفیس پر سنتا تھا جبکہ اس کے لاگ میں loopback لکھا ہوتا تھا)۔ یہ کلیدوں کا موازنہ مستقل وقت میں کرتا ہے، اور کلید نہ ہونے پر 401 `MISSING_API_KEY`، دوسری کلید پر 401 `API_KEY_INVALID` اور `X-Device-ID` نہ ہونے پر 400 `MISSING_DEVICE_ID` لوٹاتا ہے۔ اپ ڈیٹ کی پیشکش میں `payloadType: web_bundle` شامل ہوتا ہے۔ مسترد ہونے والے اپ لوڈ یا غلط ساخت والی درخواست کو عام `Invalid upload` کے بجائے اپنا الگ اسٹیٹس اور پیغام ملتا ہے، اور ڈسک سے غائب بنڈل فائل پر 404 لوٹتا ہے۔

### اصلاحات

- `native-update backend create express` اب ایسا سرور لکھتا ہے جو چل پڑتا ہے اور پلگ اِن کی اپ ڈیٹ جانچ کا جواب دیتا ہے۔ 5.0.3 تک بننے والی `server.js` ان فائلوں کو import کرتی تھی جو یہ کمانڈ کبھی لکھتی ہی نہیں تھی، اس لیے `node server.js` `ERR_MODULE_NOT_FOUND` کے ساتھ رک جاتا تھا، اور اس کے روٹ گھڑا ہوا ڈیٹا لوٹاتے تھے۔ اب کمانڈ `example-apps/node-express` کا حوالہ سرور اس کی `package.json`، `.env.example`، `.gitignore` اور README کے ساتھ لکھتی ہے؛ دونوں نقلوں میں فرق ہو تو `yarn test` ناکام ہو جاتا ہے (ISSUE-33)۔

### حذف

- `backend create firebase` اور `backend create vercel`: ان دونوں میں سے کوئی ٹیمپلیٹ پلگ اِن کی اپ ڈیٹ جانچ کا جواب نہیں دیتا تھا۔ اب دونوں exit code 1 کے ساتھ رک جاتے ہیں اور `backend create express` یا ہوسٹڈ سروس کی طرف بھیجتے ہیں۔ `--with-monitoring` اور `--with-admin` ایک اطلاع دکھاتے ہیں اور کچھ نہیں بدلتے؛ یہ ایسے روٹ شامل کرتے تھے جو گھڑے ہوئے اعداد لوٹاتے تھے۔

- `dist/esm/web.js` اور اس کی ٹائپ فائل: ویب امپلیمنٹیشن کی ایک غیر استعمال شدہ نقل، جسے کہیں import نہیں کیا جاتا تھا۔ رجسٹر شدہ ویب امپلیمنٹیشن ویسی ہی ہے۔

## [5.0.3] - 2026-12-03

### اصلاحات

- Android ایپس اب `nativeUpdateNotificationsEnabled=false` کے ساتھ foreground OTA، ایپ updates اور reviews کو notification code اور اس کی manifest permissions کے بغیر build کر سکتی ہیں۔ اس mode میں background update کالز بتاتی ہیں کہ notification support فعال کرنا ضروری ہے۔ پہلے سے موجود ترتیب میں background notifications فعال رہتی ہیں۔

## [5.0.2] - 2026-12-03

### اصلاحات

- CLI اب بنڈل بنانے، ڈائریکٹری تعینات کرنے اور Flutter پیچ تیار کرنے کے لیے اسٹریمنگ ZIP رائٹر استعمال کرتی ہے؛ اس سے `archiver` کی غیر محفوظ انحصاری زنجیر ختم ہو گئی ہے۔ ZIP میں خالی ڈائریکٹریاں اور Unicode فائل نام محفوظ رہتے ہیں، جبکہ علامتی لنکس مسترد ہوتے ہیں۔

## [5.0.1] - 2026-12-03

### اصلاحات

- Android اب ایپ میں شامل Capacitor کی `plugins.NativeUpdate` ترتیب پڑھتا ہے۔ بعد میں `initialize()` کی کال متعلقہ فیلڈز کی قدریں بدل سکتی ہے۔ مقامی ترتیب ادھوری ہو تو پلگ اِن JavaScript کال کا انتظار کرتا ہے۔
- Play کا flexible اپ ڈیٹ download مکمل ہونے پر `appUpdateReady` بھیجتا ہے۔ ایپ صارف کے فیصلے کے بعد `completeFlexibleUpdate()` کال کرے، تبھی تنصیب شروع ہوتی ہے۔ یہ کال Play میں مکمل download کی تصدیق کرتی ہے اور ناکامی کی اطلاع دیتی ہے۔
- حوالہ جاتی صفحات اب جاری ہونے والے error codes اور مطابقت کے لیے محفوظ چھ قدروں میں فرق دکھاتے ہیں۔ license، ریلیز تاریخ اور مثالیں شائع شدہ کوڈ کے مطابق درست کی گئی ہیں۔

## [5.0.0] - 2026-12-01

### تبدیلیاں

- Capacitor 9 کی peer dependencies لازمی ہوئیں اور build اس کے موجودہ official plugins سے بنتا ہے۔ public JavaScript API، دستخط شدہ OTA format، CLI protocol اور سرور معاہدہ نہیں بدلا۔
- Android پلگ اِن AGP 9.4.1، Gradle 9.8.2، compile SDK 37 اور min SDK 26 پر منتقل ہوا۔ AGP، Kotlin فراہم کرتا ہے؛ AndroidX Core اب `androidx.core:core` 1.19.1 استعمال کرتا ہے۔ صارفین کے R8 rules شامل ہیں۔
- iOS پلگ اِن کا deployment target 16 ہوا اور CocoaPods والی Capacitor dependency major 9 تک محدود کی گئی۔
- یہی پلگ اِن `native-update-capacitor` کے نام سے 5.0.0 پر جاری ہوا۔ میزبان ایپ کے مراحل `docs/MIGRATION.md` میں ہیں۔
