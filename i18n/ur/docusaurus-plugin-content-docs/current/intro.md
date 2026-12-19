---
sidebar_position: 1
title: "تعارف"
description: "native-update، Capacitor پلگ اِن ہے جو ایپ دوبارہ بنائے یا اسٹور میں جمع کرائے بغیر موبائل ایپس کو JavaScript بنڈل کی OTA اپ ڈیٹس، اسٹور اپ ڈیٹ prompts اور native review prompts دیتا ہے۔"
keywords: [capacitor, native-update, OTA, live updates, hot reload, app updates, in-app updates, app review, code-push alternative]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# تعارف

**`native-update`، Capacitor پلگ اِن ہے جو ویب بنڈل کی OTA اپ ڈیٹس، اسٹور اپ ڈیٹ کی جانچ، native review prompts اور پس منظر کی جانچ فراہم کرتا ہے۔** موجودہ native ایپ کے مطابق ویب assets نئی binary کے بغیر پہنچ سکتے ہیں۔ native code بدلنے کے لیے نئی اسٹور ریلیز چاہیے۔ SDK ہوسٹڈ Native Update سروس یا دستاویزی HTTP معاہدے والے آپ کے سرور سے رابطہ کرتا ہے۔

پیکیج npm پر [`native-update`](https://www.npmjs.com/package/native-update) کے نام سے ہے، اور Native Update کی ٹیم اسے بناتی اور سنبھالتی ہے۔ 4.1.2 سے یہ ملکیتی Native Update License کے تحت جاری ہوتا ہے؛ پرانے ورژن اپنے اشاعت کے وقت کے لائسنس پر رہتے ہیں۔

Capacitor استعمال نہیں کرتے؟ یہی اکاؤنٹ، پلان اور ڈیش بورڈ [React Native SDK](/frameworks/react-native)، [Flutter SDK](/frameworks/flutter) اور [Android](/frameworks/native-android) اور [iOS](/frameworks/native-ios) کے مقامی SDK کے لیے بھی ہیں۔ ہر گائیڈ بتاتی ہے کہ کس پلیٹ فارم پر کیا اپ ڈیٹ ہوتا ہے۔

## یہ کیا کرتا ہے

| صلاحیت | کس کی جگہ لیتا ہے | مختصر وضاحت |
|---|---|---|
| **لائیو OTA اپ ڈیٹس** | CodePush / EAS Update / cap-go.com | نصب ایپس کو JS اور assets بنڈلز؛ چینل، دستخط اور خرابی پر واپسی سمیت۔ |
| **ایپ کے اندر اسٹور اپ ڈیٹس** | `itunes.apple.com` اور `play.google.com` سے خود بنائی گئی ورژن جانچ | Google Play In-App Updates اور iOS App Store ورژن جانچ کو ایک API میں لاتا ہے۔ |
| **ایپ review prompts** | خود بنائے `SKStoreReviewController` اور Play Core wrappers | مناسب وقت پر native review sheet دکھاتا ہے، پہلے سے احتیاطی وقفوں کے ساتھ۔ |
| **Background updates** | خود بنائے WorkManager اور BGTaskScheduler schedules | بیٹری اور نیٹ ورک کا خیال رکھنے والی خاموش اپ ڈیٹ چیکس، اختیاری اطلاعات کے ساتھ۔ |

یہ صلاحیتیں ایک عوامی API سے ملتی ہیں۔ Android، iOS اور web میں بعض settings اور رویے الگ ہیں؛ ریلیز سے پہلے متعلقہ platform اور [ترتیب کا حوالہ](/reference/sdk/core/config) دیکھیں۔

## کن کے لیے ہے

- **Capacitor ایپ ٹیمیں** جو Microsoft کے پرانے AppCenter پر انحصار کے بغیر Capacitor 9 پر CodePush جیسی OTA چاہتی ہیں۔
- **React، Vue، Angular اور عام JavaScript والی Capacitor ایپس**؛ SDK کسی مخصوص framework کا پابند نہیں، مگر مثالیں مختلف frameworks کے لیے ہیں۔
- **اپنا اپ ڈیٹ سرور چلانے والی ٹیمیں**؛ HTTP معاہدہ مکمل دستاویزی ہے اور CLI ایک چھوٹا Express سرور لکھتا ہے جو اس معاہدے کا جواب دیتا ہے۔
- **ہوسٹڈ سروس چاہنے والی ٹیمیں**؛ ایک config تبدیلی سے یہی SDK [Native Update سروس](https://nativeupdate.aoneahsan.com) سے رابطہ کرتا ہے۔

## اس کی حدود

چند باتیں واضح رہیں:

- **CodePush کی بالکل وہی API نہیں۔** HTTP معاہدہ الگ ہے۔ [منتقلی کی رہنمائی](/how-to/migrate-from-codepush) موجود ہے۔
- **اکیلا مکمل نظام نہیں۔** SDK ایک حصہ ہے، دوسرا حصہ سرور ہے: ہوسٹڈ Native Update سروس یا دستاویزی معاہدے پر عمل کرنے والا آپ کا سرور۔
- **native binary اپ ڈیٹس کا installer نہیں۔** یہاں «App update» کا مطلب OS سے App Store یا Play Store کے ذریعے binary اپ ڈیٹ کروانا ہے؛ صارف کی طرف سے APK ڈاؤن لوڈ اور نصب کرنا نہیں۔
- **App Store یا Play Store کے جائزے کا متبادل نہیں۔** OTA موجودہ ایپ کے مطابق ویب assets کے لیے ہے۔ native code بدلنے کے لیے نئی اسٹور ریلیز چاہیے۔ اپنی ایپ کی خصوصیات اور مواد کے لیے اسٹورز کے موجودہ قواعد دیکھیں۔

## 60 سیکنڈ میں ساخت

```mermaid
flowchart LR
    A[Your Capacitor app] -- check --> B[Update server]
    B -- bundle URL --> A
    A -- download + verify signature --> A
    A -- reload web view --> A
    C[CLI: bundle / sign / publish] --> B
    D[Dashboard] --> B
```

1. CLI تیار ویب ایپ (`dist/`، `build/` وغیرہ) سے بنڈل بناتا، development کی غیر ضروری فائلیں ہٹاتا، آپ کی نجی کلید سے دستخط کرکے اپ لوڈ کرتا ہے۔
2. ایپ کھلنے یا resume ہونے پر `NativeUpdate.checkForUpdate()` سے بنڈل کی دستیابی چیک کرتی ہے۔ Native background workers بھی نظام کے طے کردہ وقت پر دستیابی دیکھ سکتے ہیں، مگر ایپ بند ہو تو آپ کا JavaScript flow نہیں چلاتے۔
3. دستیاب بنڈل نصب کرنے کے لیے `checkForUpdate()`، پھر `downloadUpdate()`، پھر `applyUpdate()` کال کریں۔ پلگ اِن اسے HTTPS پر لیتا اور لگانے سے پہلے ڈیوائس پر عوامی کلید سے checksum اور دستخط چیک کرتا ہے۔

## آگے کہاں جائیں

- **پہلی بار؟** → [تنصیب](/getting-started/installation)، پھر [فوری آغاز](/getting-started/quick-start) (5 منٹ)۔
- **پہلے سے نصب ہے؟** → [Live Update](/reference/sdk/live-update/overview)، [App Update](/reference/sdk/app-update/overview)، [App Review](/reference/sdk/app-review/overview) اور [Background Updates](/reference/sdk/background-update/overview) کے حوالہ صفحات۔
- **بیک اینڈ چن رہے ہیں؟** → [بیک اینڈ کا تعارف](/backend/overview)۔

---

## عام سوالات

### کیا `native-update`، CodePush کا متبادل ہے؟

ہاں۔ Microsoft AppCenter کے تحت maintenance mode میں موجود CodePush بھی JavaScript بنڈل ڈاؤن لوڈ، تصدیق اور تبدیلی کا نمونہ استعمال کرتا تھا۔ `native-update`، Capacitor 9 پر یہی flow دیتا ہے، آپ کے اختیار والے دستاویزی HTTP معاہدے کے ساتھ۔

### کیا یہ Capacitor 7 یا 6 پر چلتا ہے؟

موجودہ major (`v5.x`) کے لیے Capacitor 9 چاہیے۔ `package.json` میں پلگ اِن کی peer dependency `@capacitor/core ^9.0.0` ہے۔ v5 پرانے Capacitor majors کو معاونت نہیں دیتا؛ native shell اپ گریڈ ہونے تک متعلقہ پرانا Native Update major استعمال کریں۔ Capacitor 8 کے لیے `native-update@^4.4.7` استعمال کریں (npm ٹیگ `capacitor8`)۔

native-update 4.x (Capacitor 8) کو صرف 14 فروری 2027 تک سیکیورٹی اصلاحات ملیں گی۔ اس کے بعد کوئی ریلیز نہیں آئے گی؛ Capacitor 9 کے ساتھ native-update 5 استعمال کریں۔

### قیمت کیا ہے؟

npm پیکیج Native Update License کے تحت آپ کی بنائی ایپس میں مفت نصب اور استعمال ہوتا ہے۔ [ہوسٹڈ سروس](https://nativeupdate.aoneahsan.com) کا Free پلان اور قیمتوں کے صفحے پر بامعاوضہ پلان ہیں۔ پلگ اِن کو دستاویزی معاہدے والے اپنے سرور کی طرف بھی بھیج سکتے ہیں؛ ایک config تبدیلی کافی ہے۔

### کیا Apple اور Google ایسی ایپس منظور کرتے ہیں؟

ہر ایپ اور ریلیز کی منظوری Apple یا Google خود طے کرتے ہیں۔ SDK موجودہ ایپ میں ہم آہنگ ویب assets بدلنے کے لیے بنایا گیا ہے، مگر منظوری کی ضمانت نہیں۔ نئی native صلاحیتوں کے لیے نئی binary جاری کریں۔ اپنے استعمال کے لیے [App Store کی رہنمائی](https://developer.apple.com/app-store/review/guidelines/) اور [Google Play کی پالیسیاں](https://play.google.com/about/developer-content-policy/) دیکھیں۔

### کیا بنڈلز پر دستخط کیے جا سکتے ہیں؟

ہاں، اور v5 میں دستخط شدہ اپ ڈیٹس پہلے سے ضروری ہیں۔ CLI میں `keys generate`، `bundle sign` اور `bundle verify` ہیں۔ تمام signers اور verifiers، RSA-SHA256 (SHA-256 کے ساتھ RSASSA-PKCS1-v1_5) استعمال کرتے ہیں؛ RSA 2048 اور 4096-bit کلیدیں معاونت یافتہ ہیں۔ بنڈل چلنے سے پہلے ڈیوائس پر دستخط چیک ہوتے ہیں۔

### خراب اپ ڈیٹ سے واپسی کیسے ہوگی؟

`NativeUpdate.reset()` ڈیوائس کو App Store یا Play Store binary کے ساتھ آئے بنڈل پر واپس لاتا ہے۔ ڈیش بورڈ یا API میں بنڈل غیر فعال کرنے سے نئے ڈاؤن لوڈ رکتے ہیں؛ پہلے سے نصب ڈیوائسز ری سیٹ نہیں ہوتیں۔ انہیں مقامی `reset()` یا نئی درست ریلیز چاہیے۔ آغاز ناکام ہونے پر خودکار واپسی بھی پچھلا درست بنڈل بحال کر سکتی ہے۔

### سورس کوڈ کہاں ہے؟

Native Update ایک SaaS پروڈکٹ ہے، اوپن سورس نہیں۔ شائع شدہ پیکیج، compiled code اور type definitions سمیت، [npm](https://www.npmjs.com/package/native-update) پر ہے؛ پروڈکٹ کا سورس نجی ہے۔ یہ دستاویزات کی سائٹ عوامی حوالہ ہے۔

---

<div className="nu-author-card">
<strong>Native Update کے بارے میں</strong>

Native Update اور یہ دستاویزات اس کی ٹیم بناتی اور برقرار رکھتی ہے۔ سوال ہو یا دستاویزات میں کوئی کمی نظر آئے؟ <a href="https://nativeupdate.aoneahsan.com/contact">رابطہ کریں</a>۔
</div>
