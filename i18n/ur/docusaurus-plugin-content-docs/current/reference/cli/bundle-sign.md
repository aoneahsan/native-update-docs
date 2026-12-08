---
sidebar_position: 5
title: "bundle sign — نجی کلید سے OTA بنڈل پر دستخط کریں"
description: "native-update bundle sign، OTA بنڈل کے RSA-SHA256 دستخط بنا کر ساتھ والی .sig JSON فائل میں لکھتا ہے۔ ڈیوائس نفاذ سے پہلے دستخط کی تصدیق کرتی ہے۔"
keywords: [native-update bundle sign, rsa sha256 ota signing, capacitor bundle signature, native-update sig sidecar]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — نجی کلید سے بنڈل پر دستخط کریں

**`native-update bundle sign <bundlePath> --key <private-key>`، بنڈل ZIP کے RSA-SHA256 دستخط بنا کر ساتھ والی `.sig` JSON فائل لکھتا ہے۔** `bundle create` کے بعد ریلیز کا یہ دوسرا مرحلہ ہے۔ ڈیوائس کا SDK، ایپ میں شامل public key سے دستخط نہ ملنے پر بنڈل مسترد کرتا ہے۔

کمانڈ صرف مقامی فائلوں پر چلتی ہے؛ **نیٹ ورک استعمال نہیں کرتی**۔

## کمانڈ کی شکل

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## Argument

| Argument | ضروری؟ | وضاحت |
|---|---|---|
| `<bundlePath>` | ہاں | `bundle create` کے بنائے بنڈل ZIP کا راستہ۔ |

## Flags

| Flag | ضروری؟ | پہلے سے قدر | وضاحت |
|---|---|---|---|
| `-k, --key <path>` | **ہاں** | — | PEM **private** key کا راستہ (PKCS#8؛ یہی فارمیٹ `keys generate` لکھتا ہے)۔ |
| `-o, --output <path>` | نہیں | `<bundlePath>` میں `.zip` کی جگہ `.signed.zip` | دستخط شدہ بنڈل کا راستہ؛ `.sig` بھی وہیں لکھی جاتی ہے۔ |
| `-h, --help` | — | — | مدد دکھا کر بند کریں۔ |

## مثالیں

### private key سے دستخط

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

یہ دو فائلیں لکھتا ہے:

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip` — اصل بنڈل کی یکساں bytes والی نقل
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig` — JSON دستخط فائل

### اپنی output جگہ

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

اس سے `./releases/bundle-v1.2.0.zip` اور `./releases/bundle-v1.2.0.sig` بنتی ہیں۔

### CI میں دستخط

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## `.sig` فائل میں کیا ہوتا ہے

بنڈل کے ساتھ یہ عام JSON فائل بنتی ہے:

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

دستخط، ZIP کی خام bytes پر RSA-SHA256 سے بنتے اور base64 میں لکھے جاتے ہیں۔ checksum سے CLI اپ لوڈ سے پہلے پرانے دستخط پکڑ سکتا ہے۔ ڈیوائس `.sig` فائل نہیں پڑھتی؛ وہ update-check کے جواب سے دستخط لیتی ہے اور میزبان ایپ کی فراہم کردہ public key سے ڈاؤن لوڈ شدہ ZIP کی تصدیق کرتی ہے۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | بنڈل کا راستہ غلط، یا ابھی بنڈل بنا ہی نہیں۔ | پہلے `bundle create` چلائیں اور اس کا بتایا درست راستہ استعمال کریں۔ |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | `--key` کا راستہ موجود نہیں۔ | پہلے `keys generate` چلائیں یا راستہ درست کریں۔ |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | فائل PEM نہیں؛ غلط فائل، binary key یا PKCS#1 اور PKCS#8 کا فرق۔ | `keys generate` کی بنائی PKCS#8 PEM private key دیں۔ |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | private key نامکمل یا خراب ہے۔ | key دوبارہ export کریں یا محفوظ backup سے بحال کریں۔ |
| `Failed to sign bundle: <other>` | نظام کی خرابی، مثلاً اجازت یا disk space۔ | اصل پیغام دیکھ کر اجازت درست کریں یا جگہ خالی کریں۔ |

خرابی پر exit code `1`، کامیابی پر `0` ہوتا ہے۔

## کامیابی کا پیغام

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI reads the sibling .sig and uploads its signature value.
```

## دستخط کو build metadata میں شامل کریں

`native-update deploy` چلاتے وقت `.sig` کو دستخط شدہ ZIP کے ساتھ رکھیں، یا `--signature` سے اس کا راستہ دیں۔ CLI دستخط کی **قدر** ZIP کے ساتھ اپ لوڈ کرتا ہے۔ ہوسٹڈ سروس اسے build metadata میں رکھتی اور update-check کے جواب میں واپس کرتی ہے۔ اپنا بیک اینڈ بھی یہی قدر واپس دے؛ الگ `.sig` فائل پیش کرنا ضروری نہیں۔ [`backend create`](./backend-create.md) سے بننے والا سرور ہر اپ لوڈ پر خود دستخط کرتا ہے اور check کے جواب میں وہ دستخط لوٹاتا ہے۔

اگر دستخط کی تصدیق لازم ہو اور update metadata میں درست دستخط نہ ہوں تو SDK بنڈل مسترد کرتا ہے۔

## تجویز کردہ سلسلہ

دستخط کے بعد متعلقہ **public** key سے [`bundle verify`](./bundle-verify.md) چلائیں۔ CI میں اس سے مختلف private/public keys کی غلطی ڈیوائس تک پہنچنے سے پہلے سامنے آتی ہے:

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## حدود اور نوٹس

- **Algorithm مقرر ہے۔** v5.x میں صرف `RSA-SHA256` چلتا ہے۔ RSA 2048 اور 4096-bit keys معاون ہیں؛ CLI، backend، web، Android اور iOS، EC keys مسترد کرتے ہیں۔
- **بنڈل کی bytes نہیں بدلتی۔** دستخط شدہ ZIP، اصل کی byte-for-byte نقل ہے (یا نام ایک ہو تو اصل ہی)؛ نئی چیز صرف signature ہے۔
- **نتیجہ دہرایا جا سکتا ہے۔** ایک بنڈل پر ایک key سے دو بار دستخط، Node `crypto` کے deterministic RSA-SHA256 کی وجہ سے یکساں signature بناتے ہیں۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
