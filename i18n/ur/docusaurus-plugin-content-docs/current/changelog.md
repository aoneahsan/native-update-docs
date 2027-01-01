---
title: 'تبدیلیوں کی تاریخ'
description: 'native-update پلگ اِن کی ریلیز تاریخ۔'
sidebar_position: 10
mdx:
  format: md
---


اس منصوبے کی نمایاں تبدیلیاں یہاں درج کی جاتی ہیں۔

اس کی ترتیب [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) پر مبنی ہے اور منصوبہ [Semantic Versioning](https://semver.org/spec/v2.0.0.html) کی پیروی کرتا ہے۔

"ترقیاتی مسودہ" کی نشان دہی والی اندراجات npm پر کبھی شائع نہیں ہوئیں۔ شائع شدہ ورژنز کی تاریخیں npm registry کے مطابق ہیں؛ 1.0.6، 1.0.7 اور 1.4.0 کی تاریخیں درست کی گئی ہیں۔

## [ابھی جاری نہیں]

- ڈیسک ٹاپ ایپس اور براؤزر ایکسٹینشنز کا اب اپنا پیکیج ہے: [`native-update-client`](https://www.npmjs.com/package/native-update-client) (پہلی ریلیز 1.0.0، 2026-12-31)۔ `native-update/update-floor` ویسا ہی ہے۔

## [5.3.0] - 2026-12-31

### اضافے

- **کم از کم ورژن کی حالت میں `opensLeft`:** بند ہونے سے پہلے ایپ مزید کتنی بار کھلے گی، سیدھا دکھانے کے لیے تیار۔ observe موڈ میں، جو کبھی نہیں روکتا، اور ایکسٹینشنز کے لیے یہ `null` ہے۔ `startsLeft` نہیں بدلا؛ اس کا آخری اسٹارٹ ہی وہ ہے جو روکتا ہے، اس لیے اسے دکھانے والی ایپس ایک بار زیادہ کا وعدہ کرتی تھیں۔
- **`extensionUpdateNow` اور `tauriUpdateNow` آپ کا اپنا اسٹور یا ڈاؤن لوڈ صفحہ لیتے ہیں،** تیسرے argument کے طور پر۔ سرور پر اسٹور کا لنک نہ ہو تو یہی کھلتا ہے۔
- **`native-update floor check-policy [folder]`** دیکھتا ہے کہ تیار شدہ ایپ کا Content-Security-Policy ٹیگ کم از کم ورژن کی جانچ کو سرور تک پہنچنے دیتا ہے یا نہیں۔

### اصلاحات

- سرور پر اسٹور کا لنک نہ ہونے پر ایکسٹینشن کا Update Now کچھ نہیں کرتا تھا، اور block موڈ میں لوگوں کے پاس کوئی راستہ نہ بچتا۔ اپنی ایکسٹینشن کا صفحہ تیسرے argument میں دیں۔

## [5.2.5] - 2026-12-25

### تبدیلیاں

- **Native Update کا اب اپنا ڈومین ہے۔** ڈیش بورڈ `nativeupdate.com` پر، دستاویزات `docs.nativeupdate.com` پر اور API `https://api.nativeupdate.com/api` پر ہے۔ CLI اب خود سے نیا API پتہ استعمال کرتا ہے۔
- لوگوں کے پاس موجود ایپس میں کچھ نہیں بدلنا: پرانا API پتہ `nativeupdatebe.aoneahsan.com` اب بھی ہر کال کا جواب دیتا ہے۔ اگلی ریلیز میں `serverUrl` کو نئے پتے پر کر دیں۔
- CLI کو پرانے پتے پر چلائیں تو وہ stderr پر ایک سطر میں نیا پتہ بتاتا ہے۔ stdout پر اس کا آؤٹ پٹ وہی ہے۔

## [5.2.4] - 2026-12-22

### تبدیلیاں

- صرف اندرونی تبدیلی: سورس کی سب سے بڑی فائلیں چھوٹی فائلوں میں بانٹ دی گئی ہیں۔ عوامی API، ایونٹس، ایرر کوڈز اور نیٹو رویہ پہلے جیسے ہی ہیں۔
- Android: AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 اور Gson 2.15.0۔ ان کے لیے آپ کی ایپ کو SDK یا Gradle کا نیا ورژن درکار نہیں۔

## [5.2.3] - 2026-12-22

### اضافے

- **چلا کر دیکھنے کے لیے نمونہ پروجیکٹس۔** ایک Capacitor ایپ اور اسے اپ ڈیٹس دینے والا Express سرور اب [native-update-examples](https://github.com/aoneahsan/native-update-examples) پر سب کے لیے دستیاب ہیں۔ npm پر ریپوزٹری کا لنک اب یہیں کھلتا ہے۔
- README کے لائسنس والے حصے میں درج ہے کہ مفت پلان میں کیا شامل ہے: ہر فیچر، 30 ایپس اور 5,000 ماہانہ فعال صارفین۔

### تبدیلیاں

- بلڈ اب Rollup 5 سے بنتی ہے۔ پیکیج کے انٹری پوائنٹس اور API وہی ہیں جو 5.2.2 میں تھے۔

## [5.2.2] - 2026-12-22

### اصلاحات

- **ویب: پہلی بار آنے پر `checkForUpdate()` اب ایرر نہیں دیتا۔** جس براؤزر میں ابھی کچھ انسٹال نہ ہو، اسے ایرر کے بجائے جواب ملتا ہے۔
- **پلگ اِن جس ڈاؤن لوڈ URL کو رد کرے، اسے رد شدہ ہی بتایا جاتا ہے،** اس کے اپنے ایرر کوڈ کے ساتھ، نیٹ ورک کی خرابی کے طور پر نہیں۔
- **Swift Package Manager سے انسٹالیشن دوبارہ ہوتی ہے۔** 5.2.0 اور 5.2.1 میں `Package.swift` ہماری مثالی ایپ کے فولڈر کی طرف اشارہ کرتی تھی؛ اب وہ دوبارہ پلگ اِن کی طرف اشارہ کرتی ہے۔

### اضافے

- **`native-update deploy --platform android|ios|all`۔** اب ایک ہی Native Update ایپ میں ہر پلیٹ فارم کے لیے الگ بنڈل رکھا جا سکتا ہے، جس کی React Native کے Hermes بنڈلز کو ضرورت ہوتی ہے۔ ڈیفالٹ `all` ہی رہتا ہے۔

### سیکیورٹی

- پلگ اِن کے پیچھے کام کرنے والی سروس میں 2026-12-20 کو کئی اصلاحات ہوئیں: ٹنل کیے گئے IPv6 ویب ہک پتے رد ہوتے ہیں، اکاؤنٹ حذف کرنے اور کی اسٹور ڈاؤن لوڈ کرنے کے لیے حالیہ سائن اِن درکار ہے، اور کوئی دوسرا اکاؤنٹ اب یہ معلوم نہیں کر سکتا کہ کون سی ایپ آئی ڈیز موجود ہیں۔ آپ کی ایپ میں کچھ بدلنے کی ضرورت نہیں۔

## [5.2.1] - 2026-12-19

### اصلاحات

- **iOS: سسٹم ایپ کو دوبارہ شروع کرے، تب بھی پس منظر کی جانچ چلتی ہے۔** سیٹنگز، سرور URL اور کلید ڈیوائس پر محفوظ رہتی ہیں، اس لیے جانچ سے پہلے ویب کوڈ کا چلنا ضروری نہیں رہا۔ اپنے AppDelegate میں `NativeUpdateBackgroundTask.register()` شامل کریں۔
- **iOS اور Android: جو ریلیز رول بیک ہو چکی ہو، وہ اس ڈیوائس کو دوبارہ پیش نہیں کی جاتی۔** درست کی گئی بلڈ معمول کے مطابق پیش کی جاتی ہے۔
- **iOS: پس منظر کا موڈ `fetch` ہے۔** پہلے کی گائیڈز میں ایسا موڈ لکھا تھا جو Apple کے ہاں موجود ہی نہیں۔ اپنی `Info.plist` دیکھ لیں۔

## [5.2.0] - 2026-12-18

### اضافے

- **iOS کی لائیو اپ ڈیٹس نئے سرے سے بنائی اور آزمائی گئیں**، iPhone 17 Simulator (iOS 26) پر۔ یہ Android ہی کے اصولوں پر چلتی ہیں۔ دستخط شدہ بنڈل لاگو ہوتا ہے اور کولڈ اسٹارٹ کے بعد بھی قائم رہتا ہے، اور فعال بنڈل پہلا صفحہ لوڈ ہونے سے پہلے ہی دیا جاتا ہے، اس لیے اندر موجود فائلیں کبھی نہیں جھلکتیں۔ دو غیر تصدیق شدہ کولڈ اسٹارٹ پر رول بیک ہوتا ہے، سالمیت کی جانچ ناکام ہو تو فوراً رول بیک ہوتا ہے، App Store کی نئی بلڈ پرانے بنڈل ہٹا دیتی ہے، اور `notifyAppReady()` فعال بنڈل اور اس کے رول بیک ہدف کے سوا سب کچھ صاف کر دیتا ہے۔ بنڈل اب Application Support میں رہتے ہیں اور بیک اپ میں شامل نہیں ہوتے؛ 5.1.0 اور اس سے پہلے کے بنڈل پہلی بار شروع ہونے پر وہاں منتقل ہو جاتے ہیں۔
- **Swift Package Manager۔** پیکیج میں `Package.swift` موجود ہے، جسے Capacitor 9 پر `npx cap add ios` استعمال کرتا ہے۔ CocoaPods (`NativeUpdate.podspec`) اب بھی کام کرتا ہے۔
- **پرائیویسی مینی فیسٹ۔** iOS پلگ اِن UserDefaults اور فائل ٹائم اسٹیمپ کا اپنا استعمال ظاہر کرتا ہے (`PrivacyInfo.xcprivacy`)، جیسا App Store Connect کا تقاضا ہے۔
- **نیٹو iOS SDK۔** `NativeUpdateSDK` 1.4.0 ایک Swift پیکیج ہے جو اپنی عوامی ریپوزٹری ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)) سے شائع ہوتا ہے۔ یہ نیٹو Swift ایپس میں دستخط شدہ اثاثوں کی اپ ڈیٹس، ڈیلٹا پیچ اور کم از کم ورژن لاتا ہے (`sdk/ios/README.md`)۔ React Native (`native-update-react-native` 1.4.0) اب اسی Swift کور پر iOS میں کام کرتا ہے۔

### تبدیلیاں

- iOS پر اپ ڈیٹ لاگو ہونے کے بعد انہی سیٹنگز کے ساتھ `configure()` اب مسترد ہونے کے بجائے کامیاب ہوتا ہے، جیسا Android پر ہے، اس لیے نئے بنڈل کا ابتدائی کوڈ چلتا ہے۔ مختلف کنفیگریشن `reset()` ہونے تک اب بھی مسترد ہوتی ہے۔
- iOS کا `requestReview()` اب `AppStore.requestReview(in:)` استعمال کرتا ہے اور `shown`/`displayed` اور `allowed`/`canRequest` دیتا ہے، یعنی Android والی ہی keys۔
- ایپ ڈیوائس کے ملک کے اسٹور میں درج نہ ہو تو iOS کا `getAppUpdateInfo()` ناکام ہونے کے بجائے `updateAvailable: false` دیتا ہے۔ `openAppStore()` صرف عددی App Store ID لیتا ہے اور سیدھا `apps.apple.com` کھولتا ہے۔
- iOS پر پس منظر کی جانچ تبھی رجسٹر ہوتی ہے جب ایپ کی `Info.plist` اس ٹاسک ID کی اجازت دے، اس لیے اندراج نہ ہونے پر ایپ شروع ہوتے ہی کریش نہیں ہوتی۔

### اصلاحات

- iOS کی خرابیاں اب درست `code` اور `message` کے ساتھ JavaScript تک پہنچتی ہیں۔ پہلے App Store اپ ڈیٹ کی کالز میں یہ دونوں آپس میں بدلے ہوئے تھے۔
- سرور تک رسائی نہ ہو تو iOS کا `getLatest()` اب `NETWORK_ERROR` کے ساتھ مسترد ہوتا ہے، جیسا Android پر ہے (ISSUE-14)۔

## [5.1.0] - 2026-12-14

### اضافے

- کم از کم ورژن (اپ ڈیٹ کے عمل کی تیسری تہہ): وہ سب سے پرانا ورژن جسے ایپ کا ہر پلیٹ فارم اب بھی قبول کرتا ہے۔ یہ سرور پر ہر ایپ اور پلیٹ فارم (Android، iOS، ڈیسک ٹاپ، ایکسٹینشن) کے لیے مقرر ہوتا ہے۔ `checkUpdateFloor({ trigger })` اسے ہر کولڈ اسٹارٹ پر پہلی اسکرین بننے کے بعد اور ایپ پر واپسی پر پڑھتا ہے، صرف آن لائن ہونے پر، ٹائمر پر کبھی نہیں۔ کم از کم ورژن سے نیچے پلگ اِن Play کی فوری اِن ایپ اپ ڈیٹ (Android) اور معمول کے تصدیق شدہ راستے سے OTA کی جانچ اور اطلاق چلاتا ہے، پہلی بار 10 منٹ تک انتظار کرتا ہے، پھر باقی اسٹارٹس کے ساتھ `notice` بتاتا ہے۔ اپ ڈیٹ لازمی ہو جائے تو `observe` موڈ اطلاع برقرار رکھتا ہے اور `block` موڈ `block` بتاتا ہے، جسے ایپ پوری اسکرین پر “ابھی اپ ڈیٹ کریں” کے واحد بٹن کے ساتھ دکھاتی ہے۔ ویب ایپ کو ہمیشہ `allow` ملتا ہے۔
- `getUpdateFloorStatus()`، `dismissUpdateFloorNotice()`، `updateFloorNow()`، `resetUpdateFloor()` اور `updateFloorChanged` ایونٹ۔ `updateFloorNow()` ایپ کا اسٹور کا صفحہ کھولتا ہے (لنک Play یا App Store کا ہو تو وہی اسٹور ایپ)۔
- اپ ڈیٹ لازمی ہونے پر ڈیوائس اٹکنے کی ایک رپورٹ بھیجتی ہے: خود کو اپ ڈیٹ کرنے کی پچھلی 50 کوششیں، ان کے نتیجے کے کوڈ اور اوقات، پلگ اِن، OS اور ڈیوائس ماڈل، نیٹ ورک کی قسم، نصب شدہ اور کم از کم ورژن، اور ایک بے ترتیب انسٹال ID۔ اپ ڈیٹ ہونے کے بعد وہ بحالی کا ایک سگنل بھیجتی ہے۔ دونوں میں کوئی ذاتی ڈیٹا نہیں ہوتا۔
- `native-update/update-floor`: Capacitor کے بغیر وہی کلائنٹ، Tauri ونڈو یا براؤزر ایکسٹینشن کے لیے، `extensionUpdateNow`، `extensionUpdateStep`، `tauriUpdateNow` اور `tauriUpdateStep` کے ساتھ (ایکسٹینشنز اسٹارٹس کے بجائے دن گنتی ہیں، ڈیفالٹ 7)۔ خالص فنکشن `decideFloor()` بھی دوسرے رن ٹائمز کے لیے export ہوتا ہے۔
- `native-update floor get <app>` اور `native-update floor set <app> --platform <platform>` مینجمنٹ API کے ذریعے ایپ کا کم از کم ورژن پڑھتے اور بدلتے ہیں۔ جو سیٹنگ نہ دی جائے اس کی قدر وہی رہتی ہے؛ نئے کم از کم ورژن کو تجویز کردہ ورژن کوڈ ملتا ہے۔
- اس کے لیے `/v1/update-floor` دینے والی بیک اینڈ ریلیز چاہیے۔ پرانے سرور پر ہر جانچ `allow` دیتی ہے، اس لیے کم از کم ورژن مقرر ہونے تک ایپ میں کچھ نہیں بدلتا۔

### متروک

- native-update 4.x (Capacitor 8) کو صرف 14 فروری 2027 تک سیکیورٹی اصلاحات ملیں گی۔ اس کے بعد کوئی ریلیز نہیں آئے گی؛ Capacitor 9 کے ساتھ native-update 5 استعمال کریں۔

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

## [4.3.0] - 2026-11-19

اپ ڈیٹ protocol درخواست کرنے والے SDK کی شناخت کرتا ہے۔ اسی لائسنس اور بیک اینڈ والے مقامی Android، Flutter اور React Native SDKs کی بنیاد (`docs/protocol/CLIENT-PROTOCOL.md`)۔

### اضافے

- **ہر اپ ڈیٹ جانچ `X-Client-Sdk: capacitor` اور `X-Sdk-Version` بھیجتی ہے** (web، Android، iOS)۔ سرور صرف اسی پلگ اِن کے قابلِ نفاذ builds پیش کرتا ہے۔
- **جانچ کے جواب میں `payloadType`**؛ سرور کی فیلڈ، Capacitor ایپ کو صرف `web_bundle` ملتا ہے۔
- **CLI `deploy --payload-type <web_bundle|assets>`**؛ پہلے سے `web_bundle`، اور Management API اپ لوڈ میں برابر `payload_type` فیلڈ (OpenAPI 1.2.0)۔

### سرور

- builds میں `payload_type` ہوتا ہے۔ `assets` build کبھی Capacitor یا React Native client کو نہیں ملتا؛ web بنڈل مقامی Android، Flutter یا iOS SDK کو نہیں ملتا (`PAYLOAD_NOT_SUPPORTED`)۔ یہ ہیڈر نہ بھیجنے والے پرانے client کو Capacitor سمجھا جاتا ہے، اس لیے موجودہ ایپس کے web بنڈل جاری رہتے ہیں۔
- ڈیوائس ریکارڈ اطلاع دینے والے SDK اور اس کا ورژن رکھتا ہے۔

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

## [4.1.2] - 2026-10-26

### تبدیلیاں

- **لائسنس۔** اس ورژن سے پیکیج Native Update License (`LICENSE`) کے تحت شائع ہے: اپنی بنائی ایپس میں Native Update account یا دستاویزی معاہدے والے اپنے سرور کے ساتھ مفت نصب اور استعمال کریں؛ پیکیج کو الگ سے دوبارہ تقسیم نہ کریں۔ 4.1.2 سے پہلے کے ورژن اپنے شائع شدہ MIT لائسنس پر ہیں۔ Native Update ایک ہوسٹڈ سروس ہے، open-source منصوبہ نہیں۔
- README اور AI integration guide اب خود ہوسٹ کیے جانے والے Laravel بیک اینڈ کا دعویٰ نہیں کرتے؛ ہوسٹڈ سروس یا معاہدے پر عمل کرنے والا اپنا سرور، دونوں جائز راستے ہیں۔ کوڈ یا API نہیں بدلی۔

## [4.1.1] - 2026-10-21

### تبدیلیاں

- عوامی پلگ اِن API بدلے بغیر Capacitor 8، CLI، build، lint اور test dependencies تازہ کی گئیں۔ TypeScript محفوظ 6.0 سلسلے پر رہا۔
- ساتھ آنے والی CLI کی Chalk اور Express dependencies تازہ ہوئیں؛ امیدوار tarball سے ESM و CommonJS entry points اور نصب CLI کا help راستہ جانچا گیا۔

## [4.1.0] - 2026-09-05

### اصلاحات

- **مقامی دستخط شدہ بنڈل اب واقعی اپ لوڈ ہو سکتا ہے (ISSUE-08)۔** `builds.signature` موجود اور model میں ظاہر تھا؛ `/v1/updates/check` اسے دیتا بھی تھا۔ مگر اپ لوڈ validation دستخط قبول نہیں کرتی تھی اور کوئی store راستہ input سے دستخط نہیں رکھتا تھا۔ لہٰذا `native-update bundle sign` کی `.sig` سرور تک نہ پہنچتی، ہر build میں `signature: null` ہوتا اور `requireSignature: true` والی ایپ ڈیوائس پر ڈاؤن لوڈ مسترد کرتی؛ یہ ’’اپ ڈیٹ نہیں آئی‘‘ سے الگ پہچانا نہیں جاتا تھا۔ اب dashboard اور public دونوں سطحوں پر `POST /apps/{app}/builds` اختیاری `signature` قبول، محفوظ اور اپ ڈیٹ جانچ میں فراہم کرتا ہے۔

### اضافے

- `native-update deploy --signature <file>` اور `bundle sign` کی ساتھ والی `.sig` **خود پڑھنا**؛ دستاویزی مقامی دستخط کا پورا عمل اب نئی flag سیکھے بغیر چلتا ہے۔
- `bundle sign` اپنی `.sig` میں `bundleSha256` لکھتا ہے؛ `deploy` ایسے دستخط اپ لوڈ کرنے سے **انکار** کرتا ہے جن کا checksum بھیجے جانے والے بنڈل سے نہ ملے۔ سرور کے پاس public key نہیں، اس لیے وہ عدم مطابقت نہیں پکڑ سکتا؛ اس حفاظت کے بغیر پرانی `.sig` ایسی ریلیز شائع کر دیتی جسے ہر ڈیوائس مسترد کرتی۔

### نوٹس

- کال کرنے والے کا دیا دستخط **سرور کے دستخط پر غالب** ہے اور خاموشی سے نہیں بدلا جاتا۔ صارف کے بنڈل پر سرور کی key سے دستخط ہوں تو سرور کی جانچ درست دکھے گی مگر ریلیز ڈیوائس پر ناکام ہو گی۔
- سرور جان بوجھ کر کال کرنے والے کے دستخط کی تصدیق **نہیں** کرتا؛ public key اس کے پاس نہیں۔ ڈیوائس اپنی binary کی key سے تصدیق کرتی ہے اور غلط دستخط مسترد کرتی ہے۔

## [4.0.2] - 2026-08-06

### اصلاحات

- اپ ڈیٹ جانچ اب ایسا فعال بنڈل پیش نہیں کرتی جس کا semantic ورژن ڈیوائس کے موجودہ بنڈل کے برابر یا پرانا ہو؛ عوامی TypeScript helper بھی اضافی تحفظ کے طور پر یہی اصول نافذ کرتا ہے۔
- اصل web assets فعال ہوں تو `current()`، Android binary کا `versionName` دیتا ہے، تاکہ نئے store build کو غلطی سے `1.0.0` سمجھ کر downgrade نہ کیا جائے۔

### بیک اینڈ deploy درکار

- اپ ڈیٹ جانچ میں downgrade روکنے والا guard deploy کریں اور `/api/version` سے `2026.08.06.2` کی تصدیق کریں۔

## [4.0.1] - 2026-08-05

### اصلاحات

- شائع شدہ tarball سے اندرونی Yarn install state ہٹائی، `bin` اور repository metadata واضح کیا۔ runtime کوڈ 4.0.0 جیسا ہے۔

## [4.0.0] - 2026-08-05

### اضافے

- **حقیقی delta فراہمی۔** بنیادی بیک اینڈ پچھلے تین موزوں فعال builds سے یکساں نتیجہ دینے والے `NUDELTA/1` copy/literal patches بناتا ہے؛ صرف وہ patch رکھتا ہے جو پورے archive کے 85% سے چھوٹا ہو، اور موجودہ اپ ڈیٹ جانچ کے جواب میں بتاتا ہے۔ Web، Android اور iOS patch و source checksum، operation حدود، ہدف حجم اور آخری checksum جانچتے ہیں؛ ہر ناکامی پر مکمل دستخط شدہ بنڈل لیا جاتا ہے۔
- پلگ اِن، website، Laravel بیک اینڈ، Android، iOS، CLI، مثالوں، dependencies، شائع شدہ artifact اور source maps نہ ہونے کی پالیسی کے لیے فعال GitHub Actions gates۔
- مخصوص TypeScript delta اور Laravel بنڈل بحالی و signed download tests؛ بیک اینڈ میں 426 کامیاب tests (1,253 assertions) اور Android پلگ اِن کے 83 tests۔

### تبدیلیاں

- تمام monorepo حصوں میں Capacitor 8، Node.js 24.16+، Java 21، Android API 26+، compile/target SDK 36، Gradle 8.14.5 اور موجودہ معاون dependencies درکار ہوئیں۔
- protocol اور تصدیق کنندگان `RSA-SHA256` (SHA-256 کے ساتھ RSASSA-PKCS1-v1_5) پر یکساں ہوئے، بیک اینڈ signer کے مطابق۔ غلط RSA-PSS/ECDSA متبادل دعوے ہٹائے۔
- initialization کے بعد ترتیب ناقابل تبدیلی ہے۔ `setUpdateUrl()` متروک، بے اثر ہے؛ بندھی ترتیبات بدلنے کے لیے `reset()`، پھر نیا `initialize()`/`configure()` ضروری ہے۔
- Android کی حساس ترتیب اب متروک EncryptedSharedPreferences کے بجائے non-exportable Android Keystore AES-256-GCM key استعمال کرتی ہے۔ iOS Keychain اندراجات صرف ڈیوائس کے لیے ہیں۔
- API/access-token کی خفیہ قدر دکھانے والے endpoints صرف POST، rate-limited اور audited ہیں، اور no-store headers دیتے ہیں۔ keystore بدلتے وقت پہلے ZIP ساخت جانچ کر نیا private object اپ لوڈ ہوتا ہے، پھر پرانا حذف ہوتا ہے۔

### اصلاحات

- مقامی bridge کے argument اور جواب کی ساخت میں فرق، غائب iOS methods، initialization کا دو بار resolve ہونا، بے کار background helpers، جعلی worker جوابات، ڈاؤن لوڈ منسوخی کی نگرانی، boot پر signed ZIP حذف ہونا، اور HTTPS/host/path جانچ کی عدم یکسانی درست ہوئی۔
- PayPal subscription plan میں تبدیلی اب vendor کے معاون revise عمل سے ہوتی ہے۔
- شائع شدہ مثالیں اور marketing snippets اب اصل پیکیج نام، v4 ترتیب، signed manifest fields، delta کو سمجھنے والا download helper اور Capacitor 8 APIs استعمال کرتی ہیں۔

### بیک اینڈ deploy درکار

- `2026_08_05_000001_create_delta_patches_table.php` لاگو کریں، Laravel caches دوبارہ بنائیں، OPcache کے لیے ضرورت پر PHP-FPM دوبارہ شروع کریں، اور `/api/version` پر `2026.08.05.1` کی تصدیق کریں۔

## [3.4.2] - 2026-07-25

### اصلاحات

- 🔴 **تمام صارفین کے Android release builds ناکام تھے۔** `android/build.gradle` میں `getDefaultProguardFile('proguard-android.txt')`، موجودہ Android Gradle Plugin سے مسترد ہوتا تھا کیونکہ اس فائل میں `-dontoptimize` ہے۔ call **configuration** وقت چلتی تھی، اس لیے `:native-update` کی جانچ میں `./gradlew :app:processReleaseManifest` اور `bundleRelease`، **`minifyEnabled false` پر بھی** ناکام تھے۔ اب دوسرے Capacitor plugins کی طرح `proguard-android-optimize.txt` استعمال ہوتا ہے۔ صارف ایپس اس کے لیے مقامی yarn `patch:` ہٹا سکتی ہیں۔

### تبدیلیاں

- **README کو پیکیج کے طے شدہ انداز میں دوبارہ لکھا** اور `Readme.md` سے `README.md` نام رکھا۔ پہلے 24 حصوں کے anchors اور فہرست نہیں تھی، اندرونی `## Current State` audit block تھا، اور `./LICENSE`، `./CONTRIBUTING.md`، `./docs/deployment/…` جیسے نسبتی روابط npm پر خراب تھے۔ Limitations، Changelog اور Keywords شامل ہوئے؛ تمام روابط مکمل اور جانچے گئے۔
- `funding` شامل ہوا؛ `description` کو README کے ایک سطری وعدے کے مطابق مختصر کیا گیا۔
- **`.npmignore` حذف ہوا۔** `files` allowlist کے ساتھ وہ بے اثر تھا اور `CHANGELOG.md` کو بھی درج کرتا تھا جسے `files` شائع کرتا تھا۔ حذف سے پہلے دونوں صورتوں میں 136 فائلوں کی ایک جیسی فہرست کی تصدیق ہوئی۔

## [3.4.1] - 2026-07-25

### اصلاحات

- 🔴 **`require('native-update')` خالی object دیتا تھا۔** ہر CommonJS صارف کو غلطی کے بغیر `{}` ملتا جبکہ ESM کو تمام 28 exports۔ `package.json` کا `"type": "module"` ہر `.js` کو ESM بناتا تھا، مگر CommonJS artifact `dist/plugin.cjs.js` بنتا تھا؛ `exports.X = …` والا کوڈ ES module کے طور پر لوڈ ہوتا اور کوئی named export نہ دیتا۔ اب artifact `dist/plugin.cjs` ہے؛ extension، `type` سے قطع نظر CommonJS نافذ کرتی ہے۔ `main` اور `exports["."].require` بھی بدلے۔ ایک ہی bytes سے `.cjs` پر 28 اور `.cjs.js` پر 0 exports ثابت ہوئے۔ `dist/plugin.esm.js` بدستور ESM ہے۔
- **`repository` دستاویزی سائٹ کی طرف تھا**، git remote کی طرف نہیں؛ `npm repo` اور registry کا Repository رابطہ source تک نہیں جاتا تھا۔ اب `"type": "git"` کے ساتھ `git+https://github.com/aoneahsan/native-update.git` ہے۔
- **`cli/CLAUDE.md` اور `cli/AGENTS.md` tarball میں جاتے تھے۔** اندرونی agent ہدایات شائع شدہ پیکیج میں نہیں ہونی چاہییں؛ `"cli/"` انہیں لے آتا تھا۔ `!**/CLAUDE.md` اور `!**/AGENTS.md` سے خارج ہوئے؛ tarball 138 سے 136 فائلیں، تمام حقیقی artifacts برقرار۔

ESM صارفین کے runtime رویے میں تبدیلی نہیں ہوئی۔

## [3.4.0] - 2026-07-23

### اضافے
- **Public Management API پر مکمل ایپ lifecycle۔** `/api/public/v1` اب builds کے علاوہ **ایپس** بناتا، بدلتا اور حذف کرتا ہے؛ ایپ کی **API keys** فہرست، تخلیق، rotate، reveal، restrict، revoke، deprecate اور delete کرتا ہے (خفیہ قدر صرف create/rotate/reveal پر دکھتی ہے)؛ **signing key** کی public key و fingerprint دکھاتا، بناتا یا بدلتا ہے (private key سرور سے نہیں نکلتی)؛ نجی **keystore backup** میں 10 MB تک `.zip` اپ لوڈ و ڈاؤن لوڈ کرتا ہے، جو صرف API سے stream ہوتی ہے، public URL نہیں۔ CI یا agent اب dashboard کے بغیر پوری ایپ چلا سکتا ہے۔ مشین کے لیے spec <https://docs.nativeupdate.com/openapi/public-api.json> (v1.1.0)، اور frontmatter کے بغیر Markdown `/raw/*.md`، فہرست `/raw/manifest.json`۔
- **`all_apps` ٹوکن دائرہ۔** access token اب موجودہ اور آئندہ **تمام اپنی ایپس** تک پہنچ سکتا ہے۔ مخصوص ایپس والا ٹوکن نئی ایپ بنائے تو وہ خود اس سے منسلک ہوتی ہے۔ `GET /token`، `all_apps` بتاتا ہے۔
- **حذف کی دو نئی اختیاری permissions۔** `builds.delete` کے ساتھ `apps.delete` اور `keys.delete` دی جا سکتی ہیں؛ دونوں پہلے سے بند۔ اجازت کے بغیر حذف پر `403 TOKEN_PERMISSION_DENIED`۔ access tokens صرف **dashboard** سے سنبھالے جاتے ہیں؛ API انہیں بنا، بدل یا حذف نہیں کرتی۔
- **Build کنٹرول:** upload/edit میں `mandatory` فلیگ؛ `BUILD_NOT_READY` guard جو job مکمل ہونے سے پہلے build کو `active` نہیں ہونے دیتا؛ فیصد کے ساتھ `enabled` سے rollout روکنا/چلانا (`0` نئی فراہمی بند کرتا ہے)۔
- **نئی CLI کمانڈز:** `apps create|show|update|delete`، `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`، `apps signing show|create|rotate`، `apps keystore upload|info|download|delete`۔ `deploy` کی طرح `NATIVE_UPDATE_TOKEN` سے توثیق۔

### بیک اینڈ
- deploy درکار: app CRUD، API keys، signing keys اور keystore backup کے نئے public controllers/routes؛ backup اور `all_apps` token flag کی migrations؛ `apps.delete` و `keys.delete` کے لیے permissions seeder دوبارہ چلانا۔ PHPUnit کے 423 tests کامیاب۔

## [3.3.1] - 2026-07-16

### تبدیلیاں
- README اب Public Management API اور 3.3.0 کی `deploy` و release-control CLI کمانڈز بیان کرتا ہے۔ CI اور agent صارفین npm صفحے پر آتے ہیں، اس لیے پیکیج کے مرکزی صفحے پر خصوصیت کا ذکر ضروری تھا۔

### اصلاحات
- Dashboard میں access-token فارم، `<p>` کے اندر block `<Badge>` دکھاتا تھا؛ browser paragraph خود بند کرکے خراب DOM بناتا تھا۔ صفحہ چلا کر مسئلہ ملا؛ type-check، lint اور build اسے نہیں پکڑ سکے تھے۔

## [3.3.0] - 2026-07-16

### اضافے
- **Public Management API — HTTP سے ایپس اور ریلیز کا انتظام۔** dashboard کے کام (ایپس کی فہرست، بنڈل اپ لوڈ، اشاعت، چینلز میں promote، rollout بدلنا، حذف) اب CI، scripts اور agents کے لیے `https://api.nativeupdate.com/api/public/v1` پر API ہیں۔ مشین کے لیے spec: <https://docs.nativeupdate.com/openapi/public-api.json>۔
- **Access tokens** — صارف کی سطح کی نئی شناخت (`nu_pat_…`)، dashboard کے **Access Tokens** میں بنتی ہے:
  - **ایپ تک محدود۔** ٹوکن کی مجاز ایپس منتخب کریں؛ باہر کی ایپ پر 403 کے بجائے 404 آتا ہے، تاکہ دوسروں کی ایپس تلاش نہ ہو سکیں۔
  - **الگ permissions۔** ہر ٹوکن کو `manage` (پڑھنا، اپ لوڈ، شائع، promote، rollout) ملتا ہے۔ **`builds.delete` اختیاری اور پہلے سے بند** ہے؛ افشا شدہ CI ٹوکن ریلیز دے سکتا ہے مگر تاریخ نہیں مٹا سکتا۔
  - **دوبارہ حاصل کیا جا سکتا ہے۔** dashboard سے کبھی بھی نقل یا rotate کریں؛ پرانی خفیہ قدر فوراً بند ہوتی ہے، app API keys کی طرح۔
  - ایپ کے پلگ اِن کی توثیق کرنے والی `nu_app_…` key سے الگ ہے۔ دونوں بدل نہیں سکتیں۔ public API جان بوجھ کر CORS headers نہیں دیتی؛ access token پر origin پابندی نہیں، اسے CI secret میں رکھیں، browser میں نہیں۔
- **queue والے اپ لوڈ اور قابل جانچ job۔** `POST /apps/{app}/builds`، `{job_id, status_url}` کے ساتھ **202** دیتا ہے؛ قبول ہونے کا مطلب live ہونا نہیں۔ ڈیوائسز کو صرف `active` builds ملتے ہیں۔ `GET /jobs/{jobId}` سے `completed` ملنے تک ریلیز پوشیدہ ہے۔ ناکامی پر job میں `error`، build live نہیں ہوتا اور مالک کو ای میل جاتی ہے۔
- **نئی CLI کمانڈز** (نئی dependencies کے بغیر):
  - `native-update deploy <webDirOrZip> --app <app> [--wait]` ضرورت پر directory کو ZIP کرکے اپ لوڈ کرتا ہے۔ `--wait` ریلیز live ہونے تک رکتا اور ناکامی پر غیر صفر exit دیتا ہے، تاکہ pipeline ناکام ہو۔
  - `native-update token info` · `apps list` · `builds list|promote|rollout|status|delete` · `jobs status`۔
  - `NATIVE_UPDATE_TOKEN` سے توثیق بہتر ہے؛ `--token` shell history اور CI logs میں افشا ہوتا ہے۔ اپنے بیک اینڈ کے لیے `NATIVE_UPDATE_SERVER`۔

### تبدیلیاں
- بنڈل اپ لوڈ منطق (دہرے ورژن اور مسلسل بڑھتے ورژن کی پابندیاں، sync و queued storage راستے، بغیر نقل promotion) مشترکہ `BuildUploadService` میں گئی تاکہ dashboard اور public API مختلف نہ ہوں۔ dashboard کا رویہ نہیں بدلا۔

### بیک اینڈ
- deploy درکار: دو migrations (`access_tokens` + `access_token_app`، `api_jobs`) اور نئی `access-tokens.manage` permission کے لیے `RolesPermissionsSeeder` دوبارہ چلانا۔

## [3.2.0] - 2026-07-14

### اضافے
- **API key کی client پابندیاں؛ `nu_app_…` keys براہ راست ایپ میں رکھیں، اپنا proxy ضروری نہیں۔** dashboard میں Apps → API Keys → Restrictions سے ہر key مجاز clients تک محدود کریں:
  - **Web** — عین `https://app.example.com` یا `https://*.example.com` wildcard origin، browser کے `Origin` ہیڈر سے جانچا جاتا ہے۔ عوامی update API (`/v1/updates/check`، analytics، signed download) browser سے براہ راست کال ہو سکتی ہے۔ CORS کھلا ہے؛ اصل پابندی ہر key کی جانچ ہے۔
  - **Android** — package name اور signing certificate SHA-256/SHA-1 سے مجاز ایپس۔
  - **iOS** — bundle identifier سے مجاز ایپس۔

  **بغیر** پابندی key پہلے کی طرح کہیں سے بھی کام کرتی ہے۔ شرط پوری نہ کرنے والے client کو `403 API_KEY_RESTRICTED` ملتا ہے؛ جواب allowlist ظاہر نہیں کرتا۔
- **`LiveUpdate.getAppIdentity()`** ایپ کی client شناخت دیتا ہے: Android پر applicationId اور signing certificate SHA-256/SHA-1، iOS پر bundle ID، web پر `{ platform: 'web' }`۔ اپنی الگ update fetch میں اسے پڑھ کر `X-Android-*` / `X-Ios-*` ہیڈرز لگائیں؛ پلگ اِن کی مقامی جانچ انہیں خود لگاتی ہے۔

### نوٹس
- Android/iOS پابندی کے لیے ایپ **native-update ≥ 3.2.0** سے بنی ہو۔ پرانے builds شناخت کے ہیڈرز نہیں بھیجتے اور یہ پابندی انہیں روکتی ہے؛ web پابندی ہر ورژن پر چلتی ہے۔
- مقامی شناخت کے ہیڈرز **client کی اپنی بتائی ہوئی شناخت** ہیں، Google API-key app پابندیوں کی طرح۔ یہ دوسری سائٹ یا عام key reuse اور quota کے غلط استعمال کو روکتے ہیں، مگر جان بوجھ کر ہیڈرز دہرانے والے حملہ آور کو نہیں۔ صرف web Origin جانچ browser نافذ کرتا ہے۔

## [3.1.5] - 2026-07-14

### تبدیلیاں
- **npm کا `repository` رابطہ نجی source repo کے بجائے عوامی دستاویزی سائٹ** (`https://docs.nativeupdate.com`) کی طرف ہوا، کیونکہ npm سے نجی repo عوام کو 404 دیتی تھی۔ صرف metadata بدلا؛ پلگ اِن کوڈ، API اور runtime نہیں۔

## [3.1.4] - 2026-07-14

### اصلاحات
- **CLI `bundle create --version <v>` اب کام کرتی ہے۔** طویل `--version` کو root کا `-V, --version` اختیار پکڑ لیتا تھا؛ commander پورے command line میں program اختیارات ڈھونڈتا ہے۔ لہٰذا `native-update bundle create ./dist --version 1.2.0` بنڈل بنانے کے بجائے CLI ورژن دکھا کر بند ہوتی تھی۔ program اور parent commands اب `enablePositionalOptions()` استعمال کرتے ہیں؛ subcommand کے بعد flags اصل command تک پہنچتی ہیں۔ مختصر `-v` اور root `native-update --version` وہی ہیں۔
- **CLI `bundle create` اب `archiver` import پر نہیں گرتی۔** `archiver` v8 صرف named exports والا ESM ہے؛ پرانا `import archiver from 'archiver'` لوڈ پر ناکام تھا۔ v8 API (`import { ZipArchive }` اور `new ZipArchive({ zlib: { level: 9 } })`) اپنائی؛ `.pipe()`/`.directory()`/`.finalize()` عمل وہی ہے۔

## [3.1.3] - 2026-07-14

### اصلاحات
- **[اہم] مقامی Android/iOS جانچ اب اصل سرور معاہدے پر عمل کرتی ہے۔** پہلے دونوں `{serverUrl}/check` جیسے ناکارہ راستے کو بغیر توثیقی ہیڈرز کے کال کرتے تھے؛ ڈیوائس پر `sync()`، `getLatest()` اور پس منظر کی جانچ ہوسٹڈ بیک اینڈ کے مقابلے میں ہمیشہ خاموشی سے ’’تازہ‘‘ کہتی تھی۔ اب `GET {serverUrl}/v1/updates/check?channel=…` کے ساتھ `X-API-Key`، فی تنصیب مستحکم UUID والا `X-Device-ID`، فعال بنڈل ورژن والا `X-Current-Version` (Android پہلے مستقل `1.0.0` دیتا تھا)، `X-Platform`، binary ورژن والا `X-App-Version` بھیجتے ہیں اور v3 جواب کی `version`، `downloadUrl`، `checksum`، `signature`، `size`، `mandatory`، `releaseNotes` فیلڈز پڑھتے ہیں۔
- **براہ راست `initialize(PluginInitConfig)` اب مقامی تہوں کو بھی ترتیب دیتا ہے۔** پہلے native `configure`/`initialize` صرف `{ config: {...} }` قبول کرتے تھے؛ flat صورت رد ہونے سے serverUrl/apiKey، Android/iOS تک نہ پہنچتے۔ اب flat، wrapped اور nested `UpdateConfig` سب قبول اور یکساں شکل میں بدلے جاتے ہیں۔
- **`configure({ liveUpdate })` اب API key لے سکتا ہے:** نئی `LiveUpdateConfig.apiKey` فیلڈ config manager اور مقامی تہوں تک پہنچتی ہے۔
- **Web `getLatest()` نافذ ہوا:** پہلے ہمیشہ `{available:false}` دیتا تھا، اب مشترکہ `/v1/updates/check` طریقہ استعمال کرتا ہے۔
- **`@capacitor/filesystem` اور `@capacitor/preferences` peerDependencies ہوئیں:** web راستہ انہیں براہ راست import کرتا تھا مگر وہ صرف devDependencies تھیں؛ صارفین کو نصب وقت کے انتباہ کے بغیر runtime module غلطی ملتی تھی۔
- **پرانی key کی غلطی قابل عمل ہے:** `INVALID_API_KEY_FORMAT` اب dashboard سے `nu_app_…` key بنانے کو کہتا ہے۔

### اضافے
- **Dashboard میں API-key انتظام** (backend اور app detail): ہر ایپ کی زیادہ سے زیادہ 3 فعال keys بنانا، rotate (خفیہ قدر وہیں بدلتی اور پرانی فوراً بند)، حذف اور بعد میں دوبارہ نقل۔ keys lookup hash کے ساتھ encrypted محفوظ ہوتی ہیں؛ پہلے کی keys reveal نہیں، صرف rotate ہو سکتی ہیں۔ DB audit trail سے فی ایپ rate limit: create ایک/گھنٹہ، ہر key rotate ایک/گھنٹہ، ہر عمل کی 30 دن میں 10 اور 180 دن میں 20 حد؛ 429 کے ساتھ retry وقت۔ ConfigPage اب ایپ کی حقیقی bundle ID، API key اور اصل backend URL والے قابل نقل snippets دیتا ہے۔

### تبدیلیاں
- **اصل `serverUrl` اصول ہر جگہ درج:** `https://api.nativeupdate.com/api`؛ پلگ اِن `/v1/updates/check` خود لگاتا ہے۔ website کے AI docs میں غلط `…/api/updates` اور MIGRATION.md میں پرانا `api.nativeupdate.com` درست ہوا۔
- **node-express مثال اصل معاہدہ نافذ کرتی ہے:** X-API-Key توثیق، درست فیلڈ نام، اپ لوڈ پر SHA-256 checksums، semver موازنہ؛ پہلے فرضی پرانا جواب دیتی تھی۔
- **اصل دستاویزات [docs.nativeupdate.com](https://docs.nativeupdate.com) منتقل ہوئیں** (GitHub Pages پر Docusaurus، ہر push پر CI deploy)۔ README اور پیکیج روابط اب وہاں جاتے ہیں؛ پرانے `nativeupdate.com/docs/*` روابط متعلقہ صفحے پر 301 redirect ہیں۔
- **npm tarball چھوٹا ہوا:** `files[]` پورے `docs/` کے بجائے `docs/CHANGELOG.md`، `docs/MIGRATION.md`، `docs/server-requirements.md`، `docs/KNOWN_LIMITATIONS.md` دیتا ہے؛ 321 کے بجائے 134 فائلیں، اندرونی planning مواد شائع نہیں۔
- **دستاویزی مواد یکجا اور درست:** دہرائی گئی repo consumer guides حذف کرکے docs site استعمال ہوئی؛ باقی دستاویزات اصل API، nested `configure`، `SyncResult.status`، `canRequestReview().canRequest`، اصل event نام، `/v1/updates/check` معاہدہ اور درست backend host کے مطابق ہوئیں۔
- **react-capacitor مثال** کی `capacitor.config.ts` سے بے اثر keys اور پرانا `analytics: { provider: 'firebase' }` ہٹا؛ Firebase، SDK سے v3.0.0 میں ہٹ چکا تھا۔

## [3.1.2] - 2026-07-14

### اصلاحات
- **npm README مکمل تازہ اور متضاد دعووں سے پاک ہوا۔** غلط "yarn workspace / workspace:*" اور "Firebase بیک اینڈ سمیت 3 مثالیں" ہٹیں (دو مثال ایپس ہیں؛ yarn کا `portal:` استعمال ہوتا ہے)۔ پرانے "What You Need to Build" کے بجائے درست "What Ships in This Package"، `startImmediateUpdate` کے بجائے `performImmediateUpdate`، حقیقی `SyncResult.status` + `getLatest()` والا Live Update عمل، Capacitor 8.x شرط اور `api.nativeupdate.com` backend host شامل ہوئے۔
- **AI-INTEGRATION-GUIDE.md اصل API کے مطابق ہوا۔** `configure()` کے nested `UpdateConfig`، `SyncResult.status` enum، `download({url, version, checksum})`، `canRequestReview().canRequest`، اصل event نام اور `/v1/updates/check` معاہدہ درست ہوئے؛ فرضی `GET /api/check`، غیر موجود `bundle upload` اور پرانی `play:core` Gradle ہدایت ہٹیں۔ پلگ اِن Play App Update و Play Review پہلے شامل کرتا ہے۔
- **Website docs viewer اب SPA shell کو Markdown کے طور پر نہیں دکھاتا۔** غائب فائل پر Hosting کا `200 text/html` جواب viewer مسترد کرتا اور اصل فائل تک جاتا ہے؛ `/docs/AI-INTEGRATION-GUIDE` درست کھلتا اور "View Raw Markdown" موجودہ `.md` URL پر جاتا ہے۔

### تبدیلیاں
- **ورژن کا واحد ماخذ root `package.json`۔** CLI اسے پہلے پڑھتی تھی؛ website build وقت اسے `__APP_VERSION__`، JSON-LD `softwareVersion`، `humans.txt` اور `llms-full.txt` میں `{{PKG_VERSION}}` سے شامل کرتی ہے۔ `cli/package.json` کا الگ ورژن ہٹا؛ کوئی فائل اسے مستقل طور پر نہیں لکھتی۔
- **Website کی `package-docs` نقول ہر build پر repo root سے ملتی ہیں** (`yarn sync:package-docs`، صرف تازہ کاری؛ اندرونی docs نئی شائع نہیں ہوتیں)۔ عوامی نقل v2.0.0 زمانے کے متن پر رکی تھی؛ اب فرق نہیں۔

## [3.1.1] - 2026-07-13

### اصلاحات
- **اپ ڈیٹ جانچ کا ایک مشترکہ معاہدہ نافذ ہوا۔** نئی `src/core/update-check.ts`، `/v1/updates/check` نافذ کرتی ہے؛ `plugin.ts`، version manager اور background scheduler کا Live Update fallback اسی سے گزرتے ہیں۔ آخری دو پہلے سرور کے غیر موجود `/check` اور `/updates/latest` راستے کال کرتے تھے، اس لیے ہوسٹڈ بیک اینڈ پر کامیاب نہیں ہو سکتے تھے۔

### تبدیلیاں
- **مقامی app-store version راستے extension points کے طور پر درج ہوئے۔** App Update module کے `/app-version` endpoints، ہوسٹڈ routes کے بجائے اپنے backend کے اختیاری اضافے ہیں؛ JSDoc اور docs میں واضح کیا گیا۔ public API نہیں بدلی۔

## [3.1.0] - 2026-07-02

### اضافے
- **`package.json` میں `exports` map۔** جدید `types`/`import`/`require` conditional exports اور `./dist/*` و `./cli/*` wildcard، تاکہ پرانے deep imports چلتے رہیں۔ پرانی `main`/`module`/`types`/`unpkg` فیلڈز برقرار۔
- **`website/.env.production`۔** پروڈکشن build میں اب پروڈکشن backend URL شامل ہوتا ہے؛ dev `.env` مقامی سرور رکھ سکتا ہے۔
- **مشترکہ index `builds(app_id, channel, status, created_at)`۔** اپ ڈیٹ جانچ کی ترتیب index میں سماتی ہے؛ مصروف query میں filesort نہیں ہوتا۔

### تبدیلیاں
- **بیک اینڈ کی اپ ڈیٹ جانچ کا مصروف راستہ۔** ہر درخواست کی دو DB تحریریں (device activity، analytics event) اب جواب کے بعد `dispatch(...)->afterResponse()` سے چلتی ہیں۔ تازہ build lookup کو model event پر invalidation کے ساتھ 45 سیکنڈ cache کیا جاتا ہے؛ ہر ڈیوائس کی rollout تقسیم cache نہیں ہوتی۔
- **`analytics:cleanup` اب `analytics_events` بھی 5000 rows کے حصوں میں صاف کرتا ہے**؛ پہلے صرف device activity صاف ہوتی اور events جدول بے حد بڑھتا تھا۔
- **Web `validateUpdate()` ڈاؤن لوڈ شدہ bytes دوبارہ استعمال کرتا ہے۔** `download()` کے فوراً بعد تصدیق کے لیے بنڈل دوبارہ نہیں لیتا۔
- **Landing page کا animation engine ضرورت پر لوڈ ہوتا ہے** (LazyMotion)؛ تقریباً 44 KB framer-motion پہلی rendering کے اہم راستے سے ہٹتا ہے۔
- **Firebase Hosting ترتیب repo root میں یکجا**؛ hashed assets کی طویل immutable cache اور HTML کی دوبارہ تصدیق۔
- CORS میں `supports_credentials` بند؛ bearer-token توثیق کو credentialed CORS نہیں چاہیے۔

### حذف
- `website/.env` سے Firebase زمانے کی 9 بے کار keys، `src/web.ts` کی 10 comment شدہ debug سطریں، اور framework کی 2 ابتدائی test فائلیں۔

### اصلاحات
- دستاویزات کا فرق درست: backend Laravel 13 ہے، 11 نہیں؛ test suite PHPUnit ہے، Pest نہیں؛ اصل backend host `api.nativeupdate.com` ہے۔

## [3.0.1] - 2026-05-11

### اضافے
- **دستاویزی سائٹ۔** marketing site کے ساتھ عوامی Docusaurus سائٹ، کل 58 صفحات: SDK حوالہ 23، CLI حوالہ 9، backend ترتیب 5، پلیٹ فارم 3، tutorials 2، how-to 6، concepts 6، getting started 2، اور about/intro۔ مکمل Diátaxis تقسیم۔ الگ `native-update-docs/` repo میں، `docs.nativeupdate.com` پر Firebase Hosting۔ تلاش کے لیے `robots.txt` کی 30+ AI bots اجازت، `llms.txt`، `llms-full.txt`، `humans.txt`، `.well-known/security.txt`، `sitemap-index.json`، `sitemap.xml` اور ہر صفحے پر WebSite، SoftwareApplication، Organization کے 3 JSON-LD blocks۔
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`۔** 10 حصوں کی خود کرنے والی سلامتی فہرست: dependencies، توثیق و اجازت، CORS/CSRF، بنڈل سالمیت، فائل و ڈیٹا، آپریشن، موبائل انضمام، 9 حملہ راستے اور آخری جانچ۔
- **`docs/PERFORMANCE.md` اور `tools/bench/`۔** SHA-256 checksum اور RSA-SHA256 دستخط کے اہم راستوں کے Vitest microbench ابتدائی ڈھانچے، ہدف اعداد اور کارکردگی گھٹنے کی تحقیق۔
- **CI کی example-bundle workflow۔** `.github/workflows/example-bundle.yml` ہر GitHub Release کے لیے `example-apps/react-capacitor` سے OTA بنڈل بناتی، دستخط کرتی اور منسلک کرتی تھی؛ ہفتہ وار فرق پکڑنے کے لیے بھی چلتی تھی۔
- **مثال ایپ کے خصوصیت کارڈز۔** `example-apps/react-capacitor/src/App.tsx` اب موجودہ Live Update کے ساتھ App Update (`getAppUpdateInfo` + `openAppStore`)، App Review (`canRequestReview` + `requestReview`) اور Background Update (`allowMeteredConnection` + `nextCheckTime` کے ساتھ toggle) دکھاتا ہے؛ ہر حصے کی الگ جگہ۔

### اصلاحات
- **`website/src/pages/ExamplesPage.tsx`۔** v3.0.0 میں حذف شدہ `example-apps/firebase-backend` کا پرانا تیسرا کارڈ ہٹا۔ GitHub رابطہ 404 دیتا اور "Firestore manifests" تفصیل website کے v3 ڈھانچے سے متصادم تھی۔

### دستاویزات
- **`docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`** پروڈکشن تیاری audit کے Batch 9 سے بنا؛ 3 بعد کے کام (پرانا MDX mirror، HomePage پر Screenshots/Demo حصہ، DocsPage حجم کی خلاف ورزی) اور 7 صحت مند سطحیں درج ہیں۔
- **`docs/MARKETING_WEBSITE_TRACKER.md`** کو SUPERSEDED نشان دے کر نئی findings فائل کی طرف رابطہ دیا گیا۔
- **`example-apps/react-capacitor/README.md`** میں React 18 اور 19 کا انتخاب سمجھایا؛ پلگ اِن کسی ایک React ورژن سے بندھا نہیں، مثال زیادہ قارئین کے لیے React 18 پر ہے۔

### مکمل
- **پروڈکشن تیاری audit کے 10 batches**، 2026-05-08 کو شروع ہو کر 2026-05-11 کو مکمل ہوئے۔ اصل tracker: `docs/tracking/production-readiness-audit-tracker.json`۔ 7 دن کے وقفے کے بعد اگلی جانچ 2026-05-18 سے ممکن تھی۔

## 3.0.0 ترقیاتی مسودہ (شائع نہیں ہوا) — 2026-05-04

### حذف (غیر مطابق تبدیلی)
- **Firestore بیک اینڈ۔** `backendType: 'firestore'` اور `firestore: { … }` ختم۔ پلگ اِن اب واحد بیک اینڈ سے HTTP پر بات کرتا ہے (ہوسٹڈ Native Update SaaS / `backend/` میں Laravel حوالہ)۔ Firestore استعمال کرنے والی ایپس `serverUrl` اور `apiKey` پر جائیں؛ [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md) دیکھیں۔
- **`src/firestore/` module۔** `FirestoreClient`، `ManifestReader`، `firestore.rules`، `firestore.indexes.json`، schema types اور public `FirestoreConfig` export ہٹے۔
- **`example-apps/firebase-backend/`۔** الگ Firebase Cloud Functions مثال ہٹی؛ `example-apps/node-express/`، `/v1/updates/check` معاہدے کی HTTP حوالہ جاتی مثال ہے۔

### تبدیلیاں
- Rollout، device-info اور update-check types، `src/types/rollout.ts` منتقل ہو کر package root سے export ہیں۔ `FirestoreTimestamp` کی جگہ `RolloutTimestamp` (`number | string | Date`) اور `toEpochMs()` helper۔
- Website auth-service سے Firestore user-profile mirror ہٹا؛ Laravel کا `ValidateFirebaseToken` middleware ہر مصدقہ درخواست پر token claims سے user record پہلے ہی upsert کرتا تھا۔

## [2.0.0] - 2026-04-18

### مقامی (Android اور iOS)
- **ہر آغاز پر بنڈل کی دوبارہ تصدیق۔** ہر cold start پر فعال OTA بنڈل کا hash تنصیب کے محفوظ checksum سے ملتا ہے۔ public key اور دستخط ہوں تو دستخط بھی جانچے جاتے ہیں۔ فرق پر فوراً پچھلے درست بنڈل کی طرف rollback اور `updateStateChanged` میں `status: 'ROLLBACK'`۔ rooted/jailbroken ڈیوائس پر disk چھیڑ چھاڑ کا خلا بند ہوا۔
- **بار بار crash پر خودکار rollback۔** بنڈل فعال ہونے پر تصدیق کا منتظر ہوتا ہے؛ `notifyAppReady()` سے پہلے ہر cold start شمار ہوتا ہے۔ دو ناکام آغاز پر پلگ اِن پچھلے بنڈل کو بحال کرتا ہے؛ وہ بنڈل بھی پکڑا جاتا ہے جو صحت مند آغاز بتانے سے پہلے ایپ گرا دے۔
- بنڈل metadata میں checksum کے ساتھ دستخط بھی محفوظ ہوتے ہیں، لہٰذا آغاز پر manifest یا دوبارہ ڈاؤن لوڈ کے بغیر تصدیق ہوتی ہے۔
- **iOS میں zip-slip اور zip-bomb تحفظ۔** extraction سے پہلے ہر ZIP اندراج جانچا جاتا ہے؛ symlink، مکمل راستہ یا منزل سے باہر جانے والا راستہ مسترد، مجموعی غیر compressed حجم 500 MB تک۔ خراب بنڈل sandbox سے باہر نہیں لکھ سکتا یا storage نہیں بھر سکتا۔ Android اس وقت پلگ اِن میں بنڈل extract نہیں کرتا؛ وہاں یہ سہولت آئے تو یہی جانچ درکار ہو گی۔
- **محفوظ اسٹوریج ہمیشہ فعال۔** Android خفیہ قدریں Keystore والے `EncryptedSharedPreferences` میں، iOS Keychain میں رکھتا ہے۔ `secureStorage: false` ہٹا اور نظر انداز ہوتا ہے۔ web پر `initialize()` کی ترتیب `localStorage` میں لکھنے سے پہلے صاف ہوتی ہے: `apiKey`، اوپری اور `liveUpdate.publicKey`، `security.publicKey` ہٹتے ہیں، تاکہ خراب script یا پرانی cache credential ظاہر نہ کرے۔ میزبان ایپ ہر `initialize()` میں apiKey/publicKey دے۔
- **Android پس منظر کی کوششیں محدود۔** periodic، one-shot اور notification-action تینوں `setBackoffCriteria(EXPONENTIAL, 30s)` استعمال کرتے ہیں؛ worker ہر چلنے میں زیادہ سے زیادہ 5 retries کرتا ہے۔ مستقل ناکام سرور بیٹری پر تیز retry loop نہیں چلا سکتا؛ ایک ناکام کام کا کل وقت تقریباً 15 منٹ، پھر اگلی طے شدہ کوشش۔
- **iOS پس منظر tasks کی تشخیص۔** `BGTaskScheduler.submit` کی `.notPermitted`، `.tooManyPendingTaskRequests` اور `.unavailable` غلطیوں کے مفید logs۔ `.notPermitted` عموماً میزبان ایپ کی `Info.plist` میں identifier نہ ہونے سے ہے؛ پہلے خاموش ناکامی تھی۔ دوبارہ درخواست سے پہلے پچھلی منتظر درخواست منسوخ ہوتی ہے تاکہ بعض iOS ورژنز کا "already-scheduled" مسئلہ نہ ہو۔ میزبان ایپ اپنی `Info.plist` میں `BGTaskSchedulerPermittedIdentifiers` اور `com.aoneahsan.nativeupdate.background` رکھے؛ framework plist خود ایپ میں نہیں آتی۔

### سلامتی (غیر مطابق تبدیلی)
- **دستخط کی تصدیق ناکامی پر بند ہوتی ہے۔** `publicKey`، `requireSignature` یا `enableSignatureValidation` ترتیب میں ہو تو غائب دستخط خاموشی سے قبول ہونے کے بجائے غلطی دیتے ہیں۔ پہلے manifest سے دستخط ہٹا دینے پر سالمیت کی جانچ گزر جاتی تھی۔
- **Checksum جانچ ناکامی پر بند ہوتی ہے۔** `verifyChecksum(data, '')` اب غلطی دیتا ہے۔ ہر OTA manifest میں SHA-256 checksum چاہیے؛ غائب قدر چھیڑ چھاڑ سمجھی جاتی ہے۔
- **بڑھتے ورژن کا اصول دوبارہ تنصیب کے بعد بھی محفوظ۔** پلگ اِن ہر چینل پر لاگو سب سے بڑا ورژن Preferences میں رکھتا ہے اور پرانا بنڈل مسترد کرتا ہے، چاہے فعال بنڈل کی حالت مٹ گئی ہو۔ downgrade حملے کا راستہ بند ہوا۔
- **`setUpdateUrl()` متروک اور runtime میں بے اثر۔** اپ ڈیٹ سرور URL، `initialize()` پر بندھتا ہے۔ runtime تبدیلی XSS حملے کا راستہ تھی؛ خراب WebView hostile host چن سکتی تھی۔ سرور بدلنے کے لیے `initialize()` دوبارہ کال کریں۔
- **`UpdateOptions` سے `allowDowngrade` حذف۔** downgrade debug یا recovery عمل ہے، پروڈکشن کی عام flag نہیں۔
- **public API سے `enableEncryption`، `encryptionKey`، `encryptionSalt` حذف۔** بنڈل encryption صرف web راستے میں تھی، Android یا iOS میں نہیں؛ اختیار غلط ضمانت دیتا تھا۔ بنڈلز پر دستخط (اس وقت کے RSA-PSS/ECDSA دعوے) اور HTTPS استعمال کریں؛ سالمیت کی اصل حفاظت پلگ اِن کی تصدیق ہے۔

### بیک اینڈ (`native-update/backend`)
- API key checksum کا موازنہ timing-safe `hash_equals` سے ہوتا ہے؛ چھوٹے suffix پر brute-force سے ہر byte کے جواب وقت کا اشارہ بند ہوا۔
- بنڈل ڈاؤن لوڈ signed URL کے علاوہ `build->app_id === authenticated app->id` بھی جانچتا ہے۔
- ڈیوائس شناخت `analytics_events` اور `device_activities` میں جانے سے پہلے Eloquent mutator سے `APP_KEY` والی HMAC-SHA256 hash ہوتی ہے؛ عام DB رسائی سے row کو مخصوص ڈیوائس سے ملانا مشکل ہے۔
- واضح rollback عمل کے بغیر build upload، موجودہ چینل کے ورژن سے برابر یا پرانا ورژن مسترد کرتا ہے؛ حادثاتی اور بدنیتی والے downgrade رکتے ہیں۔
- Hostinger uptime جانچ کے لیے بغیر توثیق `GET /api/health` شامل۔
- `/api/v1/*` پر middleware کی ہر key حد کے علاوہ route کی `throttle:600,15` حد۔
- `.env.example` میں پروڈکشن کے لیے `APP_ENV=production`، `APP_DEBUG=false`، `LOG_LEVEL=warning`، `LOG_CHANNEL=daily`، `DB_CONNECTION=mysql`۔
- **دستخط شدہ بنڈل URLs میں checksum اور app_id دستخطی payload کا حصہ ہیں**؛ `BundleController::download` stream سے پہلے دونوں کو `Build` row سے ملاتا ہے۔ archived build کا دوبارہ استعمال شدہ URL پرانا بنڈل دینے کے بجائے 403 دیتا ہے۔
- **Signed URL کی مدت 5 سے 30 منٹ** ہوئی اور `NATIVE_UPDATE_DOWNLOAD_TTL_MIN` سے قابل ترتیب؛ سست موبائل کنکشن پر 5 منٹ ڈاؤن لوڈ کے بیچ ختم ہو جاتے تھے۔
- **بنڈل ڈاؤن لوڈ Laravel سے stream** ہوتے ہیں، اصل storage URL پر redirect نہیں؛ توثیق، حد اور audit ایک راستے میں رہتے ہیں۔
- **Signing key کی decryption ہر درخواست میں ایک بار** `SigningKey::getPrivateKey()` میں؛ `rotate()` اور `revoke()` cache صاف کرتے ہیں تاکہ طویل worker پر پرانی key نہ رہے۔

### کارکردگی
- **رکے ڈاؤن لوڈ کی درست بحالی۔** `resumeDownload()` دیکھتا ہے کہ سرور نے واقعی HTTP 206 (جزوی متن) دیا یا مکمل HTTP 200، پھر پچھلا حصہ جوڑتا یا چھوڑتا ہے۔ پہلے Range نہ ماننے والے CDN کے مکمل جواب پر ابتدائی حصہ دو بار لکھ کر بنڈل خاموشی سے خراب ہو جاتا تھا۔
- **دوبارہ ڈاؤن لوڈ کی کوشش میں متغیر وقفہ۔** `downloadWithRetry` ہر بڑھتے وقفے میں ±25% اتفاقی فرق رکھتا ہے؛ مشترکہ ناکامی پر بہت سے clients ایک ہی وقت سرور پر دوبارہ بوجھ نہیں ڈالتے۔
- **خودکار صفائی ابتدائی رویہ۔** کامیاب بنڈل نفاذ کے بعد پلگ اِن حالیہ 3 (فعال + دو حالیہ) رکھتا اور باقی حذف کرتا ہے۔ تمام پرانے بنڈل رکھنا ہو تو میزبان ایپ `cleanupOldBundles: false` دے۔

### ادائیگیاں (غیر مطابق تبدیلی)
- **Stripe اور Cashier ہٹے؛ PayPal (`srmklive/paypal`) آیا۔** نئے `SubscriptionController` میں PayPal approval URL کے ساتھ `subscribe → activate → cancel / resume / changePlan`۔ Webhook `/api/webhooks/stripe` سے `/api/webhooks/paypal` گیا؛ نیا `PayPalWebhookController`، PayPal کی `verifyWebHook` API سے تصدیق کرتا ہے۔
- Migration `2026_04_18_000001_add_paypal_provider_to_subscriptions` نے `subscriptions`، `subscription_items` اور `users` میں provider سے آزاد `provider`، `provider_subscription_id`، `provider_status`، `provider_plan_id` فیلڈز دیں۔ پرانی `stripe_*` فیلڈز واپسی آسان رکھنے کے لیے ایک ریلیز nullable رہیں۔
- `.env.example` میں `STRIPE_*` کی جگہ `PAYPAL_MODE`، `PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`، `PAYPAL_PLAN_PRO`، `PAYPAL_PLAN_ENTERPRISE`، `PAYPAL_WEBHOOK_ID`۔
- `User` model سے Cashier کا `Billable` trait ہٹا؛ نئے schema کے لیے `activeSubscription()` helper شامل۔

### منتقلی
- `UpdateOptions` میں `allowDowngrade: true` پر انحصار کرنے والی ایپس پرانا بنڈل لاگو نہیں کر سکیں گی؛ flag ہٹا کر rollback الگ عمل رکھیں۔
- `initialize()` یا `configure()` میں `enableEncryption`، `encryptionKey` یا `encryptionSalt` خاموشی سے نظر انداز ہوں گے؛ سالمیت کے لیے دستخط اور checksum جانچیں۔
- runtime میں `setUpdateUrl()` پر متروک ہونے کا انتباہ آئے گا اور عمل نہیں ہو گا؛ `serverUrl`، `initialize()` کو دیں۔

## [1.4.9] - 2026-03-11

### اضافے
- `backendType: 'firestore'` سے Firestore پر محفوظ manifest پڑھنا۔
- `apiKeys/{apiKey}/manifests/{channel}` کے ذریعے محفوظ manifest تلاش۔
- `website + Firestore + Google Drive` سے بغیر اضافی خرچ بیک اینڈ بنانے کی عملی رہنمائی۔

### تبدیلیاں
- Website dashboard کی اشاعت Google Drive asset اپ لوڈ اور Firestore manifest اشاعت کے مطابق ہوئی۔
- Dashboard کی ترتیب اور docs اب پرانے `/api/updates` کے بجائے Firestore تجویز کرتے تھے۔
- پیکیج ترتیب کی اقسام میں پروڈکشن ایپ کے لیے Firestore اختیار ظاہر ہوا۔

### اصلاحات
- Manifest اشاعت اب مکمل ساخت محفوظ اور مطابقت والے دونوں Firestore راستوں میں لکھتی ہے۔
- Google Drive asset اپ لوڈ ZIP بنڈلز اور بنے ہوئے manifest کے اصل filenames برقرار رکھتے ہیں۔

## [1.4.5] - 2026-02-25

### تبدیلیاں
- تمام dependencies اس وقت کے تازہ ورژنز پر۔
- مکمل جانچ کامیاب: 81 tests، lint انتباہ صفر۔
- Android Gradle کا `assembleDebug` build کامیاب۔
- Website اور Firebase Functions builds جانچے گئے۔
- ریلیز کی تیاری کی تصدیق ہوئی۔

### دیکھ بھال
- پیکیج ورژن: Capacitor 8.x، TypeScript 5.9.3، Vitest 4.0.18، ESLint 9.39.2۔
- Node.js کی کم از کم شرط: >=24.13.0۔

## [1.0.7] - 2025-08-15

### اصلاحات
- **Android build کے اہم مسائل:**
  - Google Play app-update library کے لیے متغیر کے بجائے واضح ورژن 2.1.0۔
  - Gradle پلگ اِن میں Kotlin ورژن واضح رکھ کر `kotlinVersion` مسئلہ حل۔
  - Google Play Services dependencies کے واضح ورژن، resolution غلطیوں سے بچاؤ۔
  - متغیرات کے بہتر انتظام کے لیے `variables.gradle`۔
  - صارفین کی دستی مداخلت ختم۔

### تبدیلیاں
- پیکیج ورژن 1.0.7 ہوا۔
- Android `build.gradle` میں اہم dependency ورژن واضح رکھے تاکہ resolution غلطیاں نہ ہوں۔

## [1.0.6] - 2025-08-15

### اصلاحات
- **Android build مسائل:**
  - Google Play app-update library کا غیر موجود 18.2.0 بدل کر درست 2.1.0۔
  - buildscript کے ext block میں `kotlinVersion` دے کر MissingPropertyException حل۔
  - غائب Kotlin stdlib dependency شامل۔
  - متغیرات کا درست دائرہ رکھنے کے لیے `build.gradle` کی ترتیب بدلی۔

### دستاویزی اصلاحات
- تمام API method حوالے TypeScript definitions کے مطابق ہوئے۔
- تمام docs میں signatures اور پیرامیٹرز درست ہوئے۔
- event نام چار متعین events (`downloadProgress`، `updateStateChanged`، `backgroundUpdateProgress`، `backgroundUpdateNotification`) کے مطابق ہوئے۔
- غیر موجود methods کے حوالے ہٹے۔
- خراب دستاویزی روابط درست ہوئے۔

### Android ترتیب
- kotlinVersion: 1.9.22 (مستحکم ورژن)۔
- playAppUpdateVersion: 2.1.0 (درست Google Play ورژن)۔
- playReviewVersion: 2.0.1
- تمام dependencies مناسب ورژن متغیرات استعمال کرتی ہیں۔

## [1.4.0] - 2026-01-19

### اضافے

- سخت types کے ساتھ مکمل TypeScript نفاذ۔
- الگ حصوں والا مرکزی پلگ اِن ڈھانچا۔
- جامع غلطی سنبھالنے کا نظام۔
- سلامتی کی تصدیق کا ڈھانچا۔
- بنڈل انتظام۔
- دوبارہ کوشش والا ڈاؤن لوڈ manager۔
- ورژن انتظام کی سہولت۔
- ترتیب manager۔
- کئی سطحوں والا logging نظام۔
- cache انتظام۔
- پس منظر کی اپ ڈیٹس۔
- پلگ اِن initialization نظام۔

### تبدیلیاں

- class-based سے functional ڈھانچے پر منتقلی۔
- type definitions اور interfaces بہتر ہوئے۔
- input validation سے سلامتی بہتر ہوئی۔
- غلطی کے پیغامات اور codes واضح ہوئے۔

### اصلاحات

- ایک دوسرے پر چکر دار انحصار ہٹائے۔
- TypeScript compilation مسائل درست ہوئے۔
- `tsconfig` میں test فائلیں مناسب طور پر خارج ہوئیں۔
- `console.log` کی جگہ Logger آیا۔

## 0.0.2 ترقیاتی مسودہ (شائع نہیں ہوا)

### اضافے

- تمام خصوصیات کی جامع دستاویزات۔
- بنڈل دستخط اور سلامتی کے اوزار۔
- GitHub Actions والی CI/CD pipeline۔
- نمونہ اپ ڈیٹ سرور۔
- TypeScript strict mode۔
- ESLint v9 flat config کی سہولت۔

### اصلاحات

- اپ ڈیٹ عمل کی سلامتی کمزوریاں درست ہوئیں۔
- TypeScript compilation غلطیاں درست ہوئیں۔
- راستے سے باہر فائل تک پہنچنے کی روک تھام۔

### سلامتی

- تمام اپ ڈیٹ ڈاؤن لوڈز پر HTTPS لازمی۔
- RSA دستخط کی تصدیق۔
- checksum جانچ۔
- certificate pinning کی سہولت۔

## 0.0.1 ترقیاتی مسودہ (شائع نہیں ہوا)

### اضافے

- Capacitor Native Update پلگ اِن کی پہلی ریلیز۔
- Live/OTA اپ ڈیٹ خصوصیات:
  - بنڈل ڈاؤن لوڈ اور انتظام۔
  - فوری، پس منظر اور دستی حکمت عملیاں۔
  - Delta اپ ڈیٹس کی سہولت۔
  - ناکام اپ ڈیٹ پر خودکار rollback۔
  - `production`، `staging`، `development` چینلز۔
  - end-to-end encryption اور دستخط کی تصدیق کا ابتدائی دعویٰ۔
  - SHA-256/512 checksum سے بنڈل سالمیت کی جانچ۔
- مقامی ایپ اپ ڈیٹس:
  - ایپ اسٹور ورژن کی جانچ۔
  - Android پر فوری اور flexible اپ ڈیٹ طریقے۔
  - براہ راست ایپ اسٹور کھولنا۔
  - ورژن موازنہ اور اپ ڈیٹ اہمیت۔
- ایپ review خصوصیات:
  - مقامی API سے ایپ کے اندر review prompt۔
  - قابل ترتیب شرائط پر درخواست۔
  - پلیٹ فارم کی حد کے مطابق rate limit۔
- سلامتی کی خصوصیات:
  - پہلے سے HTTPS لازمی۔
  - certificate pinning۔
  - public key سے دستخط کی تصدیق۔
  - input جانچ اور صفائی۔
  - پلیٹ فارم keystore میں محفوظ اسٹوریج۔
- پلیٹ فارم:
  - Swift میں iOS نفاذ۔
  - Kotlin میں Android نفاذ۔
  - web متبادل نفاذ۔
- جامع TypeScript definitions۔
- تمام خصوصیات دکھانے والی مثال ایپ۔
- وسیع دستاویزات: API حوالہ، سلامتی، منتقلی اور خصوصیات کا تعارف۔

### سلامتی

- تمام اپ ڈیٹ اعمال میں پہلے سے HTTPS لازمی۔
- ہر بنڈل ڈاؤن لوڈ پر checksum جانچ لازمی۔
- راستے سے باہر جانے کی روک تھام۔
- حساس ترتیب کے لیے محفوظ اسٹوریج۔

### اس وقت کے معلوم مسائل

- ESLint v9 کے لیے ترتیب بدلنا درکار تھا۔
- certificate pinning کے لیے certificate کی دستی ترتیب درکار تھی۔
- Delta اپ ڈیٹس کے لیے سرور پر نفاذ درکار تھا۔
