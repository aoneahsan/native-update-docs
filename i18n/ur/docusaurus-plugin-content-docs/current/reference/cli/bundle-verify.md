---
sidebar_position: 6
title: "bundle verify — public key سے دستخط شدہ بنڈل چیک کریں"
description: "native-update bundle verify، OTA بنڈل کے RSA-SHA256 دستخط کی public key سے تصدیق کرتا ہے۔ اپ لوڈ سے پہلے CI میں چلائیں؛ غلط دستخط پر exit code 1 ملتا ہے۔"
keywords: [native-update bundle verify, ota signature verification, capacitor bundle integrity, native-update ci safety net]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — public key سے دستخط شدہ بنڈل چیک کریں

**`native-update bundle verify <bundlePath> --key <public-key>` بنڈل کے RSA-SHA256 دستخط اسی طرح دوبارہ چیک کرتا ہے جیسے ڈیوائس کا SDK کرتا ہے۔** اپ لوڈ سے پہلے اسے CI حفاظتی مرحلے میں چلائیں۔ غلط دستخط والا بنڈل ڈیوائس بھی مسترد کرے گی؛ build machine پر خرابی پکڑنے سے بعد کی تشخیص بچتی ہے۔

یہ کمانڈ صرف مقامی فائلوں پر چلتی ہے؛ **نیٹ ورک استعمال نہیں کرتی**۔

## کمانڈ کی شکل

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## Argument

| Argument | ضروری؟ | وضاحت |
|---|---|---|
| `<bundlePath>` | ہاں | بنڈل ZIP کا راستہ۔ اسی نام کی `.sig` فائل خود پڑھی جاتی ہے۔ |

## Flags

| Flag | ضروری؟ | پہلے سے قدر | وضاحت |
|---|---|---|---|
| `-k, --key <path>` | **ہاں** | — | PEM میں محفوظ **public** key کا راستہ (SPKI؛ یہی فارمیٹ `keys generate` لکھتا ہے)۔ |
| `-h, --help` | — | — | مدد دکھا کر بند کریں۔ |

## دستخط فائل کہاں ملتی ہے

کمانڈ `<bundlePath>` کے آخر میں `.zip` کی جگہ `.sig` لگاتی ہے۔ مثالیں:

| بنڈل کا راستہ | متوقع دستخط فائل |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

فائل نہ ہو تو `No signature file found at <path>` کے ساتھ exit code `1` آتا ہے۔ تلاش کا راستہ بدلنے والا flag نہیں؛ `.sig` فائل کو بنڈل کے مطابق نام دیں۔

## مثالیں

### نئے دستخط شدہ بنڈل کی تصدیق

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

درست دستخط پر:

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

غلط دستخط پر:

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

اس صورت میں exit code `1` ہوتا ہے۔

### CI ریلیز گیٹ میں استعمال

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

اس سے ڈیوائس تک پہنچنے سے پہلے تین خرابیاں سامنے آتی ہیں:

1. نجی signing key، ایپ میں شامل public key سے مختلف ہے۔
2. دستخط اور اپ لوڈ کے درمیان بنڈل bytes بدل گئے یا خراب ہوئے۔
3. `.sig` فائل غائب ہے یا دوسرے بنڈل کی ہے۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `No signature file found at <path>` | بنڈل کے ساتھ `.sig` نہیں۔ | `bundle sign` چلائیں یا فائل کا نام بنڈل سے ملائیں۔ |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | بنڈل کا راستہ غلط ہے۔ | `bundle create` یا `bundle sign` کا بتایا ہوا درست راستہ دیں۔ |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | `--key` فائل PEM نہیں، یا public کے بجائے private key ہے۔ | `keys generate` کی بنائی متعلقہ `public-*.pem` دیں۔ |
| `Failed to verify bundle: <other>` | فائل نظام یا OpenSSL کی خرابی۔ | اصل پیغام پڑھیں؛ عموماً راستہ یا اجازت درست کرنی ہوتی ہے۔ |
| `Bundle signature is INVALID` (exit 1) | دستخط، دی گئی public key اور بنڈل bytes سے نہیں ملتے۔ | متعلقہ private key سے دوبارہ دستخط کریں؛ دستخط کے بعد bytes بدلنے کی بھی جانچ کریں۔ |

## تصدیق کیسے ہوتی ہے

1. `<bundlePath>` کی خام bytes میموری میں پڑھی جاتی ہیں۔
2. ساتھ والی `.sig` فائل کے JSON سے base64 RSA-SHA256 `signature` لیا جاتا ہے۔
3. `--key` سے PEM public key پڑھی جاتی ہے۔
4. بنڈل bytes پر `crypto.createVerify('RSA-SHA256')` اور پھر `.verify(publicKey, signature, 'base64')` چلتا ہے۔
5. نتیجہ دکھایا جاتا ہے: درست پر exit code `0`، غلط پر `1`۔

ڈیوائس کا SDK بھی بنڈل فائل اور ایپ میں شامل public key سے یہی تصدیق کرتا ہے۔ اگر اسی public key کے ساتھ یہاں exit code `0` ملے، تو ڈیوائس پر بھی دستخط کی جانچ کامیاب ہونی چاہیے۔

## حدود اور نوٹس

- **public key، signing private key سے متعلق ہونی چاہیے۔** غیر متعلق keypair، `INVALID` کی عام وجہ ہے؛ `private-X.pem` اور `public-X.pem` کے ناموں میں timestamp ملائیں۔
- **حصوں میں تصدیق نہیں۔** پورا بنڈل میموری میں پڑھا جاتا ہے۔ build machine پر 100 MB سے بڑے بنڈل کے لیے بھی یہ عموماً ممکن ہے، مگر میموری کا حساب رکھیں۔
- **بنڈل کے ٹکڑوں پر الگ دستخط نہیں۔** دستخط پورے ZIP کا ہے۔ بہت بڑے بنڈل کے لیے ٹکڑوں کی تصدیق چاہیے تو issue درج کریں۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
