---
sidebar_position: 2
title: "وائٹ لیبل لائسنس میں کیا ملتا ہے"
description: "لائسنس کے دو حصے: ڈیش بورڈ اور اپ ڈیٹ سرور، اور صارفین کی ایپس میں native-update پلگ اِن اور CLI۔ جانیں کہ ہر حصے کو کون چلاتا ہے۔"
keywords: [white label ota dashboard, white label update server, native-update plugin license, capacitor ota for agencies]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# وائٹ لیبل لائسنس میں کیا ملتا ہے

لائسنس میں وہ حصے شامل ہوتے ہیں جو آپ [قیمتوں کے صفحے](https://nativeupdate.aoneahsan.com/white-label/pricing) پر منتخب کرتے ہیں۔ اس وقت دو حصے دستیاب ہیں۔

## ڈیش بورڈ اور اپ ڈیٹ سرور {#dashboard-and-update-server}

Native Update کا وہ حصہ جس کی ہم آپ کے نام سے میزبانی کرتے ہیں:

- **آپ کے ڈومین۔** ڈیش بورڈ اور اپ ڈیٹ API آپ کے منتخب کردہ ڈومین پر چلتے ہیں، مثلاً `releases.your-company.com` اور `updates.your-company.com`۔ دونوں HTTPS استعمال کرتے ہیں۔
- **آپ کا نام اور رنگ۔** ڈیش بورڈ، سائن اِن صفحے اور اس کی ای میلز پر آپ کا لوگو، پروڈکٹ کا نام اور رنگ ہوتے ہیں۔
- **آپ کے صارفین کے اکاؤنٹس۔** وہ سائن اِن کرتے ہیں، ایپس بناتے ہیں، دستخط شدہ بنڈل اپ لوڈ کرتے ہیں، فیصد کے حساب سے نئی ریلیز پہنچاتے ہیں اور ناکام آغاز دیکھتے ہیں۔ ضرورت پڑنے پر نئی ترسیل روک سکتے ہیں؛ جن ڈیوائسز پر ریلیز پہلے سے چل رہی ہے، وہاں وہ درست اپ ڈیٹ یا مقامی ری سیٹ تک برقرار رہتی ہے۔ ان کی ایپس اور ریلیز آپ کی تعیناتی میں رہتی ہیں۔
- **میزبانی اور ریلیز۔** ہم سرور کی میزبانی کرتے ہیں، Native Update کی ہر ریلیز اس پر لگاتے ہیں اور اس کی نگرانی کرتے ہیں۔

## پلگ اِن اور CLI {#plugin-and-cli}

وہ حصہ جو آپ کے صارفین کی ایپس میں ہوتا ہے:

- وہ npm سے وہی `native-update` پیکیج نصب کرکے اسے آپ کے سرور کی طرف موڑتے ہیں:

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- CLI، `--server` یا `NATIVE_UPDATE_SERVER` کے ذریعے، CI سے ریلیز آپ کے سرور پر بھیجتا ہے:

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- ہم پیکیج اسی کے اصل نام سے شائع کرتے رہتے ہیں۔ لائسنس اسے نیا نام نہیں دیتا اور نہ اس کی الگ نقل شائع کرتا ہے۔

لائیو اپ ڈیٹس ویب والے حصے کی تبدیلیاں پہنچاتی ہیں؛ مقامی/native تبدیلیاں اب بھی اسٹور کے ذریعے جاری ہوتی ہیں۔ نام بدلنے سے یہ اصول نہیں بدلتا۔

## کیا شامل نہیں {#not-included}

- سورس کوڈ۔ یہ صرف [مکمل خریداری](https://nativeupdate.aoneahsan.com/white-label/buyout) کے ساتھ ملتا ہے۔
- صرف آپ کے لیے کی گئی تبدیلیاں۔ یہ [خصوصی کام](https://nativeupdate.aoneahsan.com/white-label/custom-work) ہے، جس کی قیمت الگ طے ہوتی ہے۔
- آپ کے اپنے منتخب کردہ اخراجات، جیسے ڈومین یا کوئی اضافی بامعاوضہ سروس۔
