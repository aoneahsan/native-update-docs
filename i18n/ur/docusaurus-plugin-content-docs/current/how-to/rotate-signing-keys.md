---
sidebar_position: 2
title: "بنڈل کی signing keys بدلیں"
description: "ہر نصب شدہ ایپ binary کی واحد معتبر public key کے مطابق signing-key rotation کی منصوبہ بندی کریں۔"
keywords: [native-update key rotation, ota signing key, rotate rsa key capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# بنڈل کی signing keys بدلیں

ہر نصب شدہ ایپ binary، `NativeUpdate.initialize()` کے `publicKey` میں دی گئی **واحد** RSA public key پر بھروسا کرتی ہے۔ SDK public keys کا array قبول نہیں کرتا، نہ update server سے نئی قابل اعتماد key لیتا ہے۔ ایک بنڈل کا ایک دستخط ہوتا ہے۔ **Signing key بدلنے کے لیے نئی ایپ binary ضروری ہے۔**

## طے شدہ تبدیلی

1. Repository سے باہر نیا keypair بنائیں:

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. پرانی binary والی ڈیوائسز کو پرانی private key سے دستخط شدہ بنڈلز دیتے رہیں۔ نئی public key والی binary تیار کرکے app store سے جاری کریں۔
3. نئی binary دستیاب ہو تو اس کے بنڈلز پر نئی private key سے دستخط کریں۔ پرانی اور نئی ڈیوائسز کو الگ app، channel یا version گروپ میں رکھیں، تاکہ ہر ایک کو اپنی key سے قابل تصدیق بنڈل ہی ملے۔ شائع کرنے سے پہلے دونوں binaries کی test ڈیوائسز سے بیک اینڈ کا انتخاب چیک کریں۔
4. پرانی binary استعمال ہونے تک پرانی signing key محفوظ رکھیں۔ پرانا گروپ OTA نہ لے رہا ہو تو ہی key ریٹائر کریں۔ پرانی binary نئی key سے دستخط شدہ بنڈل نہیں مان سکتی؛ پہلے نئی binary چاہیے۔

نئی key کا بنڈل ایسے channel میں شائع نہ کریں جو پرانی binaries بھی استعمال کرتی ہیں؛ SDK signature error دے گا۔ `min_native_version` ڈیوائسز الگ کرنے میں مدد دیتا ہے، مگر test ماحول میں سرور کا حقیقی channel اور گروپ انتخاب ضرور دیکھیں۔

## Private key افشا ہو جائے

متاثرہ app/channel کی OTA ترسیل بیک اینڈ پر فوراً روکیں۔ صرف نئی key بنانے سے نصب شدہ ڈیوائسز کا بھروسا ختم نہیں ہوتا؛ ان کے پاس پرانی public key ہے۔ بنڈل storage اور upload credentials محفوظ کریں، نئی public key والی binary تیار کریں، پھر نئی binary اور سرور انتخاب آزمائش کے بعد OTA بحال کریں۔ پرانی binaries کو دوبارہ OTA لینے کے لیے binary update درکار ہوگا۔

Dashboard کا revoke بٹن ڈیوائس کے اعتماد کو بدل دینے کا دعویٰ نہ کریں؛ binary میں شامل public key وہیں رہتی ہے۔ ہوسٹڈ بیک اینڈ controls سے متاثرہ بنڈلز کی نئی ترسیل روکیں، پھر check endpoint اور حقیقی ڈیوائس سے تصدیق کریں۔ درج رکھیں کہ کون سی binary کس key پر بھروسا کرتی ہے۔

## دونوں گروپ آزمائیں

ہر binary کے لیے متعلقہ private key سے test بنڈل پر دستخط کرکے مقامی تصدیق کریں:

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

پھر test channel اور اس binary والی ڈیوائس پر بنڈل چیک، ڈاؤن لوڈ اور نافذ کریں۔ دیکھیں کہ پرانی binary کو نئی key کا بنڈل کبھی پیش نہ ہو۔ [Development میں بنڈل آزمائیں](./test-bundles-locally.md) اور [سیکیورٹی تعارف](/reference/sdk/security/overview) دیکھیں۔

## دیکھ بھال

[Native Update ٹیم](/about) اس رہنما کی دیکھ بھال کرتی ہے۔
