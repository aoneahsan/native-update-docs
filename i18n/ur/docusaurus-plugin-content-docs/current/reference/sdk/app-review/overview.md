---
sidebar_position: 1
title: "App Review — تعارف"
description: "native-update کی App Review API، Google Play In-App Review اور Apple SKStoreReviewController کو ایک interface میں لاتی ہے، ساتھ پہلے سے مناسب وقفے رکھتی ہے تاکہ صارف کی محدود review درخواستیں ضائع نہ ہوں۔"
keywords: [native-update app review, capacitor in-app review, SKStoreReviewController, play in-app review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — تعارف

**`native-update` کی App Review API مناسب وقت پر native review prompt دکھانے کی درخواست کرتی ہے: Android پر Google Play In-App Review اور iOS پر `SKStoreReviewController`۔ اس میں پلیٹ فارم کی حدوں کے علاوہ اپنے مناسب وقفے بھی ہیں۔** یہ چار حصوں میں سب سے مختصر ہے، صرف دو methods، مگر وقت کا درست انتخاب ضروری ہے: دونوں اسٹور بار بار prompt دکھانے کی اجازت نہیں دیتے۔

یہ بنیادی تصور کا صفحہ ہے؛ مکمل حوالے کے لیے:

- [Methods](./methods.md) — `requestReview()` اور `canRequestReview()`
- [ترتیب](./config.md) — `AppReviewConfig` کی ہر فیلڈ

## App Review کب استعمال کریں

| آپ کا مقصد | کیا App Review موزوں ہے؟ | وضاحت |
|---|---|---|
| صارف سے ایپ کے اندر rating مانگنا | ✅ ہاں | بنیادی استعمال؛ مکمل native، براؤزر کی طرف نہیں جاتا۔ |
| اسٹور صفحے پر review لکھنے بھیجنا | ⚠️ کبھی | in-app prompt دستیاب نہ ہو تو متبادل کے لیے [ترتیب](./config.md) میں `webReviewUrl` دیں۔ |
| ایپ شروع ہوتے ہی 5 ستارے مانگنا | ❌ نہیں | دونوں اسٹور بہت جلد prompt دینے کو ناپسند کرتے ہیں۔ پہلے سے 7 دن اور 3 launches کی شرط اسی لیے ہے۔ |
| ہر اپ ڈیٹ کے بعد پوچھنا | ❌ نہیں | Apple ہر صارف کو **365 دن میں 3 prompts** تک محدود کرتا ہے۔ انہیں بے وقت نہ خرچ کریں۔ |
| کسی مثبت لمحے کے بعد ہی prompt مانگنا | ✅ ہاں | معنی خیز کام مکمل ہونے کے بعد اپنی ایپ کے کوڈ میں `requestReview()` کال کریں۔ native پلگ اِن `customTriggers` نافذ نہیں کرتا۔ |

## پلیٹ فارم کے رویے کا موازنہ

| پہلو | Android (Play In-App Review) | iOS (`SKStoreReviewController`) |
|---|---|---|
| Native prompt UI | ہاں، ایپ کے اندر sheet | ہاں، ایپ کے اندر modal sheet |
| پلیٹ فارم کی حد | کئی دنوں کی حد؛ Google صحیح تعداد نہیں بتاتا | **فی صارف 365 دن کی چلتی مدت میں 3 prompts** |
| کیا prompt واقعی دکھا | **معلوم نہیں ہو سکتا**؛ Play API نہیں بتاتی | یہی صورت؛ Apple API بھی نہیں بتاتی |
| Dev میں جانچ | Play سے تقسیم شدہ test build، حقیقی ڈیوائس پر | development build، حقیقی ڈیوائس پر؛ دکھانا پھر بھی OS طے کرتا ہے |
| Web متبادل | `webReviewUrl` نئے tab میں کھلتا ہے | `webReviewUrl` نئے tab میں کھلتا ہے |

«کیا واقعی دکھا؟» سب سے عام الجھن ہے۔ دونوں پلیٹ فارم یہ بات چھپاتے ہیں۔ native نتیجے میں `shown` (`displayed` اس کا پرانا مطابقتی نام ہے) کا مطلب پلیٹ فارم کی درخواست مکمل ہوئی؛ یہ sheet کے ظاہر ہونے کا ثبوت نہیں۔

## Apple کا 365 دن میں 3 کا اصول

خود iOS، `SKStoreReviewController.requestReview` کو محدود کرتا ہے: صارف کو ایک ایپ کے زیادہ سے زیادہ **3 review prompts، 365 دن کی چلتی مدت میں** دکھتے ہیں۔ سال میں تین بار کال ہونے کے بعد مزید کالز خاموشی سے بے اثر رہتی ہیں، جب تک پرانا prompt مدت سے باہر نہ ہو۔ اس کا پتہ دینے والی API نہیں؛ کوڈ نہیں جان سکتا کہ «صارف نے دیکھا» یا «iOS نے نظرانداز کیا»۔

اس لیے **`requestReview()` بغیر سوچے کال نہ کریں**۔ کامیاب خریداری، level مکمل ہونے، مثبت NPS یا onboarding مکمل ہونے جیسے حقیقی مثبت لمحے کے بعد ہی کال کریں۔

## پلگ اِن کے اضافی وقفے

پلیٹ فارم کی اپنی حد کے باوجود پلگ اِن اپنے وقفے بھی لگاتا ہے۔ [ترتیب](./config.md) سے بدلنے والے پہلے سے مقرر defaults:

| شرط | ابتدائی قدر | وجہ |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | Apple پہلے ہفتے میں prompt نہ دینے کی تجویز دیتا ہے۔ |
| `minimumDaysSinceLastPrompt` | `90` | Apple کی سہ ماہی حد کے قریب؛ iOS نے حالیہ درخواست نظرانداز کی ہو تب بھی ایک مناسب وقفہ رہتا ہے۔ |
| `minimumLaunchCount` | `3` | صرف نصب کرکے فوراً چھوڑنے والے صارفین کو الگ کرتا ہے۔ |

native شرط پوری نہ ہو تو [`canRequestReview()`](./methods.md#canrequestreview)، `allowed: false` اور `canRequest: false` والا object لوٹاتا ہے۔ `requestReview()` سے پہلے اس کا نتیجہ چیک کریں۔

## طریقے کا خاکہ

```mermaid
sequenceDiagram
    participant App as آپ کی Capacitor ایپ
    participant SDK as native-update SDK
    participant Plat as Play / iOS
    Note over App: صارف ایک عام مرحلہ مکمل کرتا ہے
    App->>SDK: canRequestReview()
    alt تمام شرطیں پوری
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: نیٹو ریویو ونڈو کھولتا ہے
        Plat-->>SDK: صرف "OK" (دکھائی دی یا نہیں، معلوم نہیں)
        SDK-->>App: { shown: true, displayed: true }
    else ابھی حد لاگو ہے
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## ہر App Review flow کی ضرورتیں

1. **صارف کی خوشی کا حقیقی اشارہ۔** ایپ کھلنے، route بدلنے یا بے ترتیب timer پر کال نہ کریں۔ ایسا لمحہ چنیں جب صارف خوش ہونے کا امکان ہو: ادائیگی کامیاب، level مکمل، sync ختم یا NPS-9 جواب۔
2. **پہلے `canRequestReview()`۔** اس کا `allowed` (یا مطابقتی `canRequest`) چیک کریں اور `false` ہو تو native کال نہ کریں۔
3. **Web متبادل (`webReviewUrl`)۔** ایسے پلیٹ فارم یا حالات میں جہاں in-app prompt دستیاب نہ ہو، مثلاً web، kiosk ایپس یا Play Services کے بغیر ڈیوائسز۔

## عام سوالات

### Development میں کیسے جانچیں؟

**Android:** Play سے تقسیم شدہ test build، حقیقی ڈیوائس پر استعمال کریں۔ **iOS:** development build حقیقی ڈیوائس پر؛ کامیاب درخواست بھی sheet ظاہر ہونے کی تصدیق نہیں۔ [ترتیب](./config.md) میں `debugMode: true`، development میں پلگ اِن کے اپنے وقفے ہٹاتا ہے، پلیٹ فارم کے اصول نہیں۔

### میری ڈیوائس پر prompt کیوں نہیں دکھتا؟

عام وجوہ:

1. تنصیب کے پہلے 7 دن میں کال ہوئی؛ ابتدائی `minimumDaysSinceInstall`۔
2. ڈیوائس پر Apple کی خاموش 365 دن میں 3 والی حد پوری ہو گئی۔
3. Play Services نصب نہیں؛ GMS کے بغیر Android emulator، Huawei یا F-Droid۔
4. صارف نے ڈیوائس ترتیبات میں in-app review بند کیا ہے۔

native کال کامیاب ہونے پر پلگ اِن `shown: true` دے سکتا ہے، مگر sheet ظاہر ہونے کا پتہ نہیں لگا سکتا۔

### کیا native prompt سے پہلے اپنی rating UI دکھا سکتا ہوں؟

ہاں، بہت سی ایپس کو ایسا کرنا چاہیے۔ thumbs-up/thumbs-down یا NPS UI بنائیں؛ مثبت جواب کے بعد ہی `requestReview()` کال کریں۔ اس سے غیر مطمئن صارفین الگ ہوتے اور محدود اسٹور prompts مناسب وقت کے لیے بچتے ہیں۔

### کیا اس سے اسٹور listing کے reviews کی تعداد بدلتی ہے؟

native prompt اسی اسٹور listing پر review بھیجتا ہے۔ صارف prompt میں rating یا review دے تو وہ listing پر جاتا ہے۔

### App Update API سے کیا تعلق ہے؟

دونوں آزاد ہیں۔ App Review صارف سے موجودہ binary کو **درجہ دینے** کو کہتا ہے؛ App Update نئی binary پر **اپ ڈیٹ کرنے** کو۔ مناسب ہو تو دونوں ایک سیشن میں آ سکتے ہیں؛ ان کی مشترک حالت نہیں۔

### کیا prompt کا ترجمہ کر سکتا ہوں؟

native prompt UI کو OS، ڈیوائس کی بنیادی زبان کے مطابق ترجمہ کرتا ہے؛ آپ کو الگ ترجمہ فراہم نہیں کرنا پڑتا۔

---

<div className="nu-author-card">
Native Update ٹیم کے حوالہ صفحات۔ اصل تعریف پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> میں ہے۔
</div>
