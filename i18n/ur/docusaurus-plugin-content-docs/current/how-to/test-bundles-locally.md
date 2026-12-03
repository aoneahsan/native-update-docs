---
sidebar_position: 6
title: "ریلیز سے پہلے OTA بنڈل آزمائیں"
description: "دستخط شدہ بنڈل کی مقامی تصدیق، metadata کا معائنہ، اور test channel پر ڈیوائس کا check، download اور apply سلسلہ آزمائیں۔"
keywords: [native-update local testing, bundle verify, ota test channel, capacitor bundle testing]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# ریلیز سے پہلے OTA بنڈل آزمائیں

CLI سے پہلے مقامی دستخط چیک کریں، پھر ہوسٹڈ test channel اور نصب شدہ ایپ سے ڈیوائس کا راستہ آزمائیں۔ `native-update server start` معائنہ server ہے؛ اس کا `/api/latest` جواب SDK کے `/v1/updates/check` معاہدے جیسا **نہیں**۔ `serverUrl` اس کی طرف کرکے OTA تنصیب نہیں آزمائی جا سکتی۔

## 1. دستخط شدہ ZIP چیک کریں

ویب build سے بنڈل بنا کر دستخط کریں، پھر ایپ binary کی public key سے تصدیق کریں:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

کامیاب verify، archive کے دستخط کو اس public key سے ملاتا ہے۔ یہ JavaScript کے چلنے، سرور کے درست بنڈل منتخب کرنے یا ڈیوائس پر تنصیب کا ثبوت نہیں۔

## 2. مقامی بنڈل ڈائریکٹری دیکھیں

CLI کی فہرست اور metadata routes دیکھنے ہوں تو:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

مقامی HTTP client سے `GET /health`، `GET /api/bundles`، `GET /api/latest?channel=test` اور `GET /bundles/<filename>` دیکھیں۔ یہ server مستند v5 update check یا ڈیوائس سے متعلق دستخط شدہ download flow نافذ نہیں کرتا۔ اسے localhost تک رکھیں؛ ڈیوائس update backend نہ بنائیں۔

## 3. حقیقی ڈیوائس flow آزمائیں

دستخط شدہ بنڈل کو ہوسٹڈ سروس یا موجودہ [API contract](/backend/api-contract) نافذ کرنے والے بیک اینڈ کے **test channel** پر شائع کریں۔ اسی channel، server URL، app ID، API key اور signing public key والی test build نصب کریں۔ Update server کو HTTPS پر رکھیں۔

ڈیوائس پر foreground methods اس ترتیب میں کال کریں:

1. `checkForUpdate()` سے test بنڈل کی دستیابی دیکھیں۔
2. دستیاب بنڈل کے لیے `downloadUpdate()` کال کرکے نتیجہ چیک کریں۔
3. منتخب ڈاؤن لوڈ شدہ بنڈل ID کے ساتھ `applyUpdate()` کال کریں۔
4. نیا بنڈل render ہو تو ایپ کے معمول کے readiness مقام پر `notifyAppReady()` کال کریں۔

Native `sync()` صرف دستیابی چیک کرتا ہے؛ بنڈل download، stage، apply یا confirm نہیں کرتا۔ کامیاب update کے ساتھ غلط دستخط والے بنڈل کا مسترد ہونا بھی آزمائیں؛ غلط بنڈل production channel میں نہ ڈالیں۔

Android پر `adb logcat` اور ایپ UI، iOS پر Xcode device logs دیکھیں۔ Apply/restart کے بعد ایپ میں چلتا بنڈل version دیکھیں اور دستیاب ہو تو سرور کا install record ملائیں۔ Native apply اور rollback کے لیے ڈیوائس آزمائش ضروری ہے؛ CLI signature check یا web preview اسے ثابت نہیں کرتے۔

## متعلقہ صفحات

- [CLI `server start`](/reference/cli/server-start)
- [آپ کی پہلی OTA اپ ڈیٹ](/tutorials/first-ota-update)
- [Live Update methods](/reference/sdk/live-update/methods)

## دیکھ بھال

[Native Update ٹیم](/about) اس رہنما کی دیکھ بھال کرتی ہے۔
