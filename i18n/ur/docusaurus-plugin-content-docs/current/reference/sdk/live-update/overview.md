---
sidebar_position: 1
title: "Live Update — تعارف"
description: "Live Update API، نصب شدہ Capacitor ایپس تک JavaScript بنڈلز OTA پہنچاتی ہے۔ methods، اقسام، enums، events یا config کے حوالہ صفحات سے پہلے یہ تعارف پڑھیں۔"
keywords: [native-update live update, capacitor OTA api, live update overview, native-update sync, native-update bundle]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — تعارف

**`native-update` کی Live Update API، نصب شدہ Capacitor ایپس تک JavaScript بنڈلز OTA پہنچاتی ہے اور ایپ دوبارہ بنائے یا اسٹور میں جمع کرائے بغیر runtime پر ویب فائلیں بدلتی ہے۔** یہ پلگ اِن کے چار حصوں میں سے ایک ہے (App Update، App Review اور Background Updates کے ساتھ) اور سب سے بڑا حصہ ہے: 20 methods، 11 اقسام، 5 enums، 2 events اور ایک config object۔

پہلے اس صفحے سے بنیادی تصور سمجھیں، پھر مکمل حوالے کے لیے:

- [Methods](./methods.md) — ہر عوامی method کی TypeScript signature، parameters، نتیجہ، خرابیاں اور مثالیں
- [اقسام](./types.md) — `BundleInfo`، `SyncOptions`، `SyncResult`، `DownloadOptions` اور باقی
- [Enums](./enums.md) — `UpdateStrategy`، `UpdateMode`، `BundleStatus`، `SyncStatus`، `ChecksumAlgorithm`
- [Events](./events.md) — `downloadProgress`، `updateStateChanged`
- [ترتیب](./config.md) — `LiveUpdateConfig` کی ہر فیلڈ

## Live Update کب استعمال کریں

| آپ کا مقصد | کیا Live Update موزوں ہے؟ | وضاحت |
|---|---|---|
| App Store یا Play Store میں نئی ریلیز کے بغیر JS، CSS یا assets کی فوری درستگی | ✅ ہاں | اس کا بنیادی استعمال۔ |
| فوری درستگی ڈاؤن لوڈ مکمل ہونے کے بعد لگانا | ✅ ہاں | صارف کو دوبارہ لوڈ ہونے کا اندازہ ہو تو `applyUpdate()` کال کریں۔ |
| چینل کے ذریعے نئی خصوصیات کا A/B تجربہ | ✅ ہاں | چینل (`production`، `staging`، `beta` وغیرہ) اور `setChannel()` استعمال کریں۔ |
| صارفین کے ایک فیصد تک مرحلہ وار ریلیز | ✅ ہاں | بیک اینڈ کے rollout جواب کو اپ ڈیٹ flow میں استعمال کریں۔ |
| صارف کو اسٹور کی نئی binary نصب کرنے کا prompt دینا | ❌ نہیں | یہ App Update API کا کام ہے۔ |
| native (Kotlin یا Swift) کوڈ بدلنا | ❌ نہیں | اس کے لیے نئی اسٹور ریلیز ضروری ہے۔ |
| آف لائن صارف کی ایپ خاموشی سے اپ ڈیٹ کرنا | ❌ نہیں | اپ ڈیٹ کو HTTP سے فائل لینی ہوتی ہے۔ |

## بنیادی خاکہ

```mermaid
stateDiagram-v2
    [*] --> Active: bundle shipped with the binary
    Active --> Downloading: downloadUpdate() after an update check
    Downloading --> Ready: checksum + signature verify
    Downloading --> Failed: verification or network error
    Ready --> Active: applyUpdate() or a staged next cold start
    Active --> Active: notifyAppReady() locks in the new bundle
    Active --> [*]: reset() rolls back to the original
```

ڈیوائس پر ہر بنڈل پانچ حالتوں میں سے ایک میں ہوتا ہے؛ باقاعدہ تعریف [Enums](./enums.md#bundlestatus) میں ہے۔ Methods موجودہ حالت دیکھتے، اسے آگے بڑھاتے یا پچھلی حالت بحال کرتے ہیں۔

## سادہ الفاظ میں lifecycle

1. **ایپ شروع ہوتی ہے** اس بنڈل سے جو binary کے ساتھ آیا تھا، یا تازہ ترین فعال OTA بنڈل سے۔
2. **`checkForUpdate()` کال ہوتا ہے**، عموماً آغاز یا resume پر۔ پلگ اِن اس ڈیوائس کے چینل کا تازہ ورژن سرور سے پوچھتا ہے۔ Android اور iOS پر `sync()` بھی صرف چیک کرتا ہے؛ نصب نہیں کرتا۔
3. اپ ڈیٹ دستیاب ہو تو **آپ کا کوڈ `downloadUpdate()` کال کرتا ہے**۔ پلگ اِن ممکن ہو تو delta patch، ورنہ مکمل ZIP لیتا ہے؛ SHA-256 اور RSA-SHA256 دستخط چیک کرتا ہے، پھر بنڈل `READY` حالت میں رکھتا ہے۔
4. جب ایپ دوبارہ لوڈ کرنا مناسب ہو تو **آپ کا کوڈ `applyUpdate()` کال کرتا ہے**۔ بعد میں بدلنے کے لیے ڈاؤن لوڈ کے بعد `set({ ...bundle, applyOn: 'next-start' })` استعمال کریں۔
5. نیا بنڈل درست render ہو جائے تو **آپ کا کوڈ `notifyAppReady()` کال کرتا ہے**۔ اگر دو cold starts اس کال کے بغیر ختم ہوں تو اگلے cold start پر پلگ اِن پچھلے بنڈل پر واپس جاتا ہے۔
6. **`reset()`** ڈیوائس کو App Store یا Play Store binary کے ساتھ آئے بنڈل پر واپس لاتا ہے۔

## Methods کے گروپ

20 methods چھ کاموں میں تقسیم ہیں:

| گروپ | Methods | کام |
|---|---|---|
| **چیک** | `sync`، `getLatest`، `checkForUpdate` | سرور سے رابطہ، کارروائی کی ضرورت کا فیصلہ۔ |
| **ڈاؤن لوڈ** | `download`، `downloadUpdate`، `cancelDownload`، `cancelAllDownloads`، `isDownloading`، `getActiveDownloadCount` | بنڈل bytes حاصل کرنا؛ جاری ڈاؤن لوڈ دیکھنا یا منسوخ کرنا۔ |
| **نافذ کرنا اور واپسی** | `set`، `reload`، `applyUpdate`، `reset`، `notifyAppReady` | ڈاؤن لوڈ بنڈل فعال کرنا، درست آغاز نشان زد کرنا یا واپس جانا۔ |
| **معائنہ** | `current`، `list` | ڈیوائس پر موجود بنڈلز دیکھنا۔ |
| **ترتیب** | `setChannel`، `setUpdateUrl` | چینل بدلنا؛ `setUpdateUrl` deprecated no-op ہے کیونکہ سرور کی ترتیب مقفل ہے۔ |
| **دیکھ بھال** | `delete`، `validateUpdate` | پرانے بنڈلز صاف کرنا یا محفوظ بنڈل دوبارہ چیک کرنا۔ |

## ہر Live Update flow کی بنیادی ضرورتیں

production میں تین چیزیں لازمی ہیں:

1. **دستخط شدہ بنڈل۔** [ترتیب](./config.md) میں `requireSignature: true` رکھیں اور `publicKey` دیں۔ غیر دستخط شدہ بنڈل صرف development میں مناسب ہیں۔
2. **پہلے معنی خیز render کے بعد `notifyAppReady()`۔** اس کے بغیر نیا بنڈل ناکام آغاز سمجھا جا سکتا ہے اور مسلسل ناکام cold starts کے بعد واپس بدلا جا سکتا ہے۔
3. **`serverUrl` کے لیے HTTPS۔** سادہ HTTP آغاز پر مسترد ہوتا ہے۔ iOS App Transport Security بھی درخواست روکے گی؛ پلگ اِن مستقل رویے کے لیے ہر پلیٹ فارم پر یکساں خرابی دیتا ہے۔

## استعمال کی لاگت

SDK کی طرف سے کوئی فیس نہیں: npm پیکیج [Native Update License](/about) کے تحت آپ کی بنائی ایپس میں مفت استعمال ہوتا ہے۔ سرور کے لیے دو راستے ہیں:

- **ہوسٹڈ [Native Update سروس](https://nativeupdate.aoneahsan.com)** — چھوٹی ایپس کے لیے Free پلان؛ بامعاوضہ پلان اسی کی pricing پر ہیں۔
- **اپنا سرور** جو [API معاہدہ](/backend/api-contract) نافذ کرے۔

SDK میں کسی تیسرے فریق کو telemetry بھیجنے والے hooks نہیں۔

## عام سوالات

### بنڈل کتنا بڑا ہو سکتا ہے؟

پہلے سے مقرر `maxBundleSize` حد 100 MB اور `maxUncompressedBundleSize` حد 500 MB ہے۔ دونوں کو [Live Update ترتیب](./config.md) میں بدلا جا سکتا ہے۔ OTA ریلیز میں کیا شامل کرنا ہے، یہ طے کرتے وقت صارفین کے نیٹ ورک کی حالت بھی ذہن میں رکھیں۔

### کیا Live Update سے native کوڈ بھیجا جا سکتا ہے؟

نہیں۔ پلگ اِن صرف ویب حصہ بدلتا ہے: JavaScript، HTML، CSS، fonts، تصاویر، JSON اور ویب build کے ساتھ آئے assets۔ compiled Kotlin یا Swift کوڈ بدلنے کے لیے نئی اسٹور binary درکار ہے۔

### کس بنیاد پر بنڈل خراب سمجھا جاتا ہے؟

نئے بنڈل کا ہر cold start جو `notifyAppReady()` کے بغیر ختم ہو، ناکام آغاز شمار ہوتا ہے۔ مسلسل دو کے بعد اگلے cold start پر پلگ اِن پچھلا درست بنڈل بحال کرتا ہے۔ خراب ریلیز کی مزید ترسیل روکنے کے لیے سرور پر rollout بند کریں۔ جن ڈیوائسز نے بنڈل پہلے ہی نصب کر لیا ہے انہیں مقامی بحالی یا نئی درست ریلیز چاہیے۔

### کیا delta updates چلتی ہیں؟

ہاں۔ بیک اینڈ کے پاس ڈیوائس کے موجودہ بنڈل کے مطابق patch ہو تو v5 تصدیق شدہ `NUDELTA/1` copy/literal patch لیتا ہے۔ کلائنٹ patch checksum، source checksum، operations کی حدود، target size اور آخری checksum چیک کرتا ہے، پھر معمول کے بنڈل دستخط کی تصدیق کرتا ہے۔ patch ناکام ہو تو خود مکمل دستخط شدہ ZIP لیتا ہے۔ صرف مکمل ڈاؤن لوڈ چاہیں تو `enableDeltaUpdates: false` رکھیں۔

### پہلے سے کون سے چینل ہیں؟

SDK چینل ناموں کی کوئی لازمی فہرست نہیں رکھتا۔ عام نام `production`، `staging`، `beta` اور `dev` ہیں۔ بیک اینڈ عموماً اپنے نام لینے دیتا ہے؛ اپنے بیک اینڈ کی اجازت کے لیے ڈیش بورڈ میں چینلز دیکھیں۔

### Emulator یا simulator پر اپ ڈیٹ کر سکتے ہیں؟

[ترتیب](./config.md) میں `allowEmulator: true` رکھیں۔ پہلے سے یہ `false` ہے۔

---

<div className="nu-author-card">
Native Update ٹیم کے حوالہ صفحات۔ اصل تعریف پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> میں ہے۔ کوئی فرق نظر آئے؟ <a href="https://nativeupdate.aoneahsan.com/contact">ہمیں بتائیں</a>۔
</div>
