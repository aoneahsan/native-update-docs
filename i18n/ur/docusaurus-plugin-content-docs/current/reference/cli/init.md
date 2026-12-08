---
sidebar_position: 2
title: "init — native-update ترتیب کی ابتدائی فائل بنائیں"
description: "native-update init، ایپ ID، سرور URL، ایپ API کلید اور پہلے سے طے شدہ چینل پوچھ کر native-update.config.js بناتا ہے۔ اختیاری --example سے کام کرنے والی مثال بھی بنتی ہے۔"
keywords: [native-update init, capacitor ota config, native-update.config.js, native-update setup]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — native-update ترتیب کی ابتدائی فائل بنائیں

**`native-update init` آغاز کی interactive کمانڈ ہے۔ یہ چار سوال پوچھتی ہے، `native-update.config.js` لکھتی ہے، اور `--example` کے ساتھ درآمد کے لیے تیار integration مثال بھی ساتھ رکھتی ہے۔** پلگ اِن نصب کرنے کے بعد اسے ہر پروجیکٹ میں ایک بار چلائیں۔

## استعمال

```bash
npx native-update init [options]
```

## Flags

| Flag | پہلے سے طے شدہ قدر | وضاحت |
|---|---|---|
| `--example` | `false` | کام کرنے والی check، download اور stage ترتیب کے ساتھ `native-update-example.js` بھی بناتا ہے۔ |
| `--backend <type>` | `custom` | صرف آخر کی «اگلے مراحل» فہرست بدلتا ہے۔ `express` پر `backend create express` چلانے کا ایک مرحلہ شامل ہوتا ہے؛ `custom` پر کچھ شامل نہیں ہوتا۔ `firebase` اور `vercel` پر اطلاع دکھائی جاتی ہے کہ یہ templates 5.0.4 میں ہٹا دیے گئے۔ |
| `-h, --help` | — | مدد دکھا کر بند ہوتا ہے۔ |

## پوچھے جانے والے سوالات

کمانڈ ہمیشہ یہ چار قدریں پوچھتی ہے؛ فی الحال بغیر سوالات کے چلانے کا طریقہ نہیں۔ `--example` سے ابتدائی integration فائل بھی لکھیں۔

| سوال | قسم | جانچ / ابتدائی قدر | وضاحت |
|---|---|---|---|
| **App ID** | عبارت | لازمی، خالی نہیں | ہوسٹڈ ڈیش بورڈ کا جاری کردہ `app_id` UUID دیں، مثلاً `550e8400-e29b-41d4-a716-446655440000`۔ یہ `config.appId` میں جاتا ہے؛ CLI صرف غیر خالی ہونے کی جانچ کرتا ہے۔ |
| **Update server URL** | عبارت | `https://nativeupdatebe.aoneahsan.com/api` | `config.serverUrl` میں جاتا ہے۔ خود میزبانی کے لیے اپنا HTTPS بیک اینڈ دیں۔ |
| **App API key** | عبارت | لازمی، خالی نہیں | `config.apiKey` میں جاتی ہے۔ ڈیش بورڈ سے ایپ کی کلید نقل کرکے اسے اپنے کلائنٹ تک محدود کریں۔ |
| **Default update channel** | انتخاب | `production` / `staging` / `development` | `config.channel` میں جاتا ہے۔ ڈیوائس پہلے سے اسی چینل سے اپ ڈیٹس چیک کرتی ہے۔ |

## مثالیں

### بنیادی آغاز

```bash
npx native-update init
```

اوپر کی چار قدریں پوچھی جائیں گی اور کمانڈ `./native-update.config.js` لکھے گی۔ ترتیب کی فائل پہلے سے ہو تو CLI اسے بدلنے سے پہلے پوچھتا ہے۔ دوبارہ لکھی ہوئی فائل کے ساتھ مثال بھی چاہیے تو `--example` دیں۔

### Integration مثال کے ساتھ آغاز

```bash
npx native-update init --example
```

یہ `native-update.config.js` اور `native-update-example.js` دونوں لکھتا ہے۔ مثال درست ترتیب دکھاتی ہے: initialize → موجودہ آغاز کی تصدیق → اپ ڈیٹ چیک → ڈاؤن لوڈ → اگلے cold start کے لیے stage۔

### Express بیک اینڈ کے لیے آغاز

```bash
npx native-update init --backend express --example
```

یہ `init --example` جیسا ہی ہے، مگر آخر میں «اگلے مراحل» کی تجویز `npx native-update backend create express` چلانے کو کہتی ہے۔ `--backend` صرف تجویز بدلتا ہے؛ بیک اینڈ خود نہیں بناتا۔

## ترتیب کی فائل کی صورت

کامیاب `init`، `native-update.config.js` اس طرح لکھتا ہے (قدریں آپ کے جوابات سے آتی ہیں):

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

`publicKey` جان بوجھ کر خالی نمونے کے طور پر رہتا ہے؛ `keys generate` چلانے کے بعد اصل عوامی کلید بھریں۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `Initialization cancelled.` | موجودہ `native-update.config.js` بدلنے کے سوال پر `No` کہا گیا۔ | `init` دوبارہ چلائیں اور `Yes` کہیں، یا پہلے موجودہ فائل حذف کریں۔ |
| `Initialization failed: <message>` | فائل لکھنے میں ناکامی؛ اجازت نہیں، read-only mount یا ڈسک بھری ہوئی ہے۔ | لکھنے کی اجازت والی ڈائریکٹری سے چلائیں۔ موجودہ ڈائریکٹری پر `ls -l` دیکھیں۔ |

## اس کے بعد

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

`--backend express` دینے پر CLI، `npx native-update backend create express` کی تجویز بھی دیتا ہے، جو چلتا ہوا اپنا اپ ڈیٹ سرور لکھتا ہے۔ اس کا سیٹ اپ [backend create](./backend-create.md) کے صفحے پر ہے۔

## نوٹس اور حدود

- `init` فی الحال **صرف interactive** ہے۔ `--app-id`، `--server-url` یا `--channel` flag نہیں؛ automation pipelines کو سوالات خود چلانے کے بجائے `native-update.config.js` براہِ راست لکھنی چاہیے۔
- بننے والی ترتیب ESM (`export default { … }`) استعمال کرتی ہے۔ پروجیکٹ CommonJS پر ہو تو export مناسب صورت میں بدلیں یا فائل کو `"type": "module"` والے پیکیج میں رکھیں۔
- `init`، `AndroidManifest.xml`، `Info.plist` یا `capacitor.config.ts` نہیں بدلتا۔ پلیٹ فارم کی ترتیب Platform Guides میں ہے۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
