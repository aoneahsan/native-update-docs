---
sidebar_position: 3
title: "keys generate — دستخطی کلیدوں کا جوڑا بنائیں"
description: "native-update keys generate، RSA-SHA256 بنڈل دستخط کے لیے RSA-2048 یا RSA-4096 کلیدوں کا جوڑا بناتا ہے۔ نجی کلید chmod 600 سے محفوظ ہوتی ہے؛ عوامی کلید ایپ کی native-update ترتیب میں جاتی ہے۔"
keywords: [native-update keys generate, ota bundle signing keys, rsa 4096 capacitor, native-update private key]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — بنڈل دستخط کی کلیدیں بنائیں

**`native-update keys generate`، OTA بنڈلز پر دستخط کے لیے نیا RSA کلید جوڑا disk پر لکھتا ہے۔** build pipeline، نجی کلید سے [`bundle sign`](./bundle-sign.md) کے ذریعے ہر ریلیز پر دستخط کرتی ہے۔ عوامی کلید ایپ کے اندر جاتی ہے؛ SDK بنڈل نافذ کرنے سے پہلے اس سے دستخط چیک کرتا ہے۔

پروجیکٹ کے آغاز میں ایک بار چلائیں، پھر کلید بدلنے کی ضرورت پر؛ نیچے «کلید کی تبدیلی» دیکھیں۔

## استعمال

```bash
npx native-update keys generate [options]
```

## Flags

| Flag | ابتدائی قدر | وضاحت |
|---|---|---|
| `-o, --output <dir>` | `./keys` | output ڈائریکٹری؛ نہ ہو تو اندرونی فولڈرز سمیت بنے گی۔ |
| `-t, --type <type>` | `rsa` | کلید کا algorithm؛ صرف `rsa` قبول ہے۔ |
| `-s, --size <size>` | `2048` | RSA modulus کا سائز: `2048` یا `4096`۔ |
| `-h, --help` | — | مدد دکھا کر بند ہو۔ |

## بننے والی فائلیں

دو PEM فائلیں لکھی جاتی ہیں۔ دونوں کے نام میں millisecond Unix timestamp ہوتا ہے، تاکہ دوبارہ چلانے پر پرانی فائل نہ بدلے۔

| فائل | صورت | اجازتیں | استعمال |
|---|---|---|---|
| `private-<timestamp>.pem` | PKCS#8 PEM | `chmod 600`، صرف مالک پڑھ اور لکھ سکتا ہے | **خفیہ۔** `bundle sign --key …` سے دستخط کریں۔ **کبھی commit نہ کریں۔** |
| `public-<timestamp>.pem` | SPKI PEM | پہلے سے طے شدہ | عوامی؛ `native-update.config.js` میں شامل کرکے ایپ کے ساتھ بھیجیں۔ |

CLI نجی کلید پر خود `chmod 0o600` لگاتا ہے۔ Windows پر chmod بے اثر ہے؛ NTFS ACLs یا secret manager سے فائل محفوظ کریں۔

## Algorithm کا انتخاب

| انتخاب | کب | فرق |
|---|---|---|
| `rsa --size 4096` | **Production کے لیے تجویز کردہ۔** عام استعمال میں زیادہ مضبوط۔ | دستخط تقریباً 512 bytes؛ RSA-2048 سے سست۔ |
| `rsa --size 2048` | لائبریری کی ابتدائی قدر؛ زیادہ تر ایپس کے لیے کافی۔ | قدرے تیز، مگر آئندہ cryptanalysis کے مقابلے میں 4096 سے کم گنجائش۔ |

شک ہو تو `rsa --size 4096` چنیں۔ اس کا دستخط RSA-2048 سے 256 bytes بڑا ہے، جو کئی MB کے JS بنڈل کے مقابلے میں معمولی ہے۔

## مثالیں

### ابتدائی RSA 2048-bit جوڑا

```bash
npx native-update keys generate
```

`./keys/private-1715450000000.pem` اور `./keys/public-1715450000000.pem` بناتا ہے؛ timestamp مختلف ہوگا۔ CLI دونوں پتے اور حفاظتی ہدایات دکھاتا ہے۔

### Production کے لیے RSA 4096-bit جوڑا

```bash
npx native-update keys generate --type rsa --size 4096
```

ہر production تعیناتی کے لیے تجویز کردہ۔ بنانے میں چند سیکنڈ لگتے ہیں۔

### دوسری ڈائریکٹری میں RSA جوڑا

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

نجی کلید ریپوزٹری سے باہر رکھیں۔ ریلیز بناتے وقت `bundle sign --key` میں اسی فائل کا پتہ دیں۔

## بننے کے بعد: عوامی کلید شامل کریں

CLI «اگلے مراحل» دکھاتا ہے۔ دو کام لازم ہیں:

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… paste the contents of public-<timestamp>.pem here …
-----END PUBLIC KEY-----`,
};
```

اور نجی کلید `.gitignore` میں شامل کریں:

```bash
echo "keys/private-*.pem" >> .gitignore
echo ".secrets/" >> .gitignore
```

Production میں نجی کلید کہاں محفوظ ہو، یہ آپ طے کریں: secret manager (1Password، Doppler، AWS Secrets Manager)، صرف CI کے environment variable، یا encrypted فائل جو `bundle sign` سے پہلے CI میں کھلے۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `RSA key size must be 2048 or 4096` | `--type rsa` کے ساتھ `--size 1024` یا غیر معاونت یافتہ قدر۔ | `2048` یا `4096` استعمال کریں؛ RSA-1024 موجودہ حفاظتی معیار سے کم ہے۔ |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | `--type ec` یا دوسرا algorithm دیا۔ | `--type rsa` دیں۔ |
| `Failed to generate keys: EACCES …` | output ڈائریکٹری میں لکھنے کی اجازت نہیں۔ | لکھنے کی اجازت والی `--output` ڈائریکٹری دیں یا موجودہ پر `chmod +w` کریں۔ |

ان صورتوں میں کمانڈ exit `1`، ورنہ `0` دیتی ہے۔

## کلید کی تبدیلی

**عام معمول کے تحت گھبراہٹ میں کلید نہ بدلیں۔** فعال ڈیوائسز کی binary میں موجودہ عوامی کلید شامل ہے؛ دستخطی کلید فوراً بدلنے سے وہ بعد کے بنڈلز چیک نہیں کر پائیں گی۔ کلید تب بدلیں جب:

1. **نجی کلید افشا ہو جائے۔** اسے سیکیورٹی واقعہ سمجھیں: نیا جوڑا بنائیں، نئی عوامی کلید والی اسٹور build جاری کریں، اور جانیں کہ پرانی اسٹور تنصیبات اسٹور اپ ڈیٹ تک OTA نہیں لے سکیں گی۔
2. **Algorithm اپ گریڈ کرنا ہو۔** یہی شرط ہے؛ پرانی binaries نئے دستخط نہیں چیک کر سکتیں، اس لیے کلید تبدیلی کے ساتھ عام اسٹور ریلیز کا منصوبہ بنائیں۔

نسبتاً محفوظ طریقہ کئی عوامی کلیدیں ایپ کے ساتھ بھیجنا اور SDK سے کسی بھی درست دستخط کو قبول کروانا ہے۔ آپ کے `native-update` ورژن میں یہ سہولت نہ ہو اور درکار ہو تو issue درج کریں۔

## یہ کمانڈ کیا نہیں کرتی

- عوامی کلید کہیں اپ لوڈ نہیں کرتی؛ اسے `native-update.config.js` میں خود شامل کریں۔
- کلید بنانے کے بعد اس کی تصدیق نہیں کرتی؛ مختصر test bundle سے `bundle sign` اور `bundle verify` چلا سکتے ہیں۔
- نجی کلید passphrase سے encrypt نہیں کرتی۔ PKCS#8 فائل غیر encrypted ہے؛ اسے file system کی سطح پر محفوظ کریں۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
