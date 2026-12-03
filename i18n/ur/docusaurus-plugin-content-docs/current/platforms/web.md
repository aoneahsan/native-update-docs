---
sidebar_position: 3
title: "ویب پلیٹ فارم کی رہنمائی"
description: "براؤزر میں Native Update کا رویہ اور نئی ویب build کی deployed ایپ تک رسائی کا طریقہ۔"
keywords: [native-update web, capacitor web, service worker updates, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# ویب پلیٹ فارم کی رہنمائی

براؤزر، Android یا iOS bridge کے بجائے پلگ اِن کا web implementation استعمال کرتا ہے۔ اس سے development اور deployment کے دوران مشترک ایپ code کال ہو سکتا ہے، مگر اپ ڈیٹ کا راستہ native OTA سے الگ ہے۔

## اپ ڈیٹ چیکس

ویب پر `getLatest()`، موجودہ service worker registration میں منتظر worker چیک کرتا ہے۔ `checkForUpdate()` اس نتیجے کو معمول کی دستیابی کی صورت میں دیتا ہے۔ `sync()` registration سے اپ ڈیٹ مانگتا ہے؛ منتظر worker ہو تو اسے `SKIP_WAITING` بھیج کر `UPDATE_AVAILABLE` لوٹاتا ہے۔ یہ native بنڈل ZIP نہ لیتا ہے، نہ کھولتا ہے۔

براؤزر کی نئی فائلوں کا ذریعہ ویب deployment ہے۔ نئی build تیار ہونے پر no-cache PWA worker کھلے tabs سنبھال سکتا ہے؛ ایپ کو صفحہ زبردستی reload کیے بغیر تازہ ڈیٹا لینا چاہیے۔ worker کو اپنی ویب ایپ کے startup flow میں register کریں۔ `setInterval` سے اپ ڈیٹس کی مسلسل polling نہ کریں، اور براؤزر میں native بنڈل نصب کرنے کے لیے `sync()` پر انحصار نہ کریں۔

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // The app's service worker handles takeover; refresh data as needed.
}
```

## براؤزر کے دوسرے methods

`current()`، `list()`، `set()` اور `delete()`، SDK مطابقت کے لیے براؤزر میں بنڈلز کی مقامی فہرست رکھتے ہیں۔ اس سے deployed ویب فائلیں نہیں بدلتی۔ `notifyAppReady()` موجودہ simulated بنڈل کو درست نشان زد کرتا ہے۔ `reload()` صرف میزبان ایپ کی واضح کال پر براؤزر صفحہ دوبارہ لوڈ کرتا ہے۔

ویب پر `getAppUpdateInfo()` اسٹور binary کی نئی اپ ڈیٹ نہیں بتاتا۔ `performImmediateUpdate()`، `startFlexibleUpdate()` اور `completeFlexibleUpdate()` وہاں دستیاب نہیں۔ `requestReview()` native اسٹور sheet نہیں دکھا سکتا؛ اس کا جواب `shown: false` اور `displayed: false` دیتا ہے۔ ویب review راستہ چاہیے تو اپنی ایپ کا اسٹور لنک استعمال کریں۔

`configure({ config })` پلگ اِن کی ترتیب قبول کرتا ہے۔ اپ ڈیٹ سرور URL استعمال ہو تو HTTPS لازم ہے۔ حساس کلیدیں براؤزر سیشنز کے درمیان محفوظ نہیں رہتیں؛ ہر initialization پر دیں۔ `getSecurityInfo()` سیکیورٹی ترتیبات بتاتا ہے، کلید کا fingerprint نہیں۔

## درست راستے کی جانچ

ویب کے لیے اصل build بنا کر serve کریں، پھر نئی deployment کے service worker اور network جواب کو چیک کریں۔ Android یا iOS میں بنڈل ڈاؤن لوڈ، دستخط کی تصدیق، نفاذ اور ناکام آغاز پر واپسی native build پر آزمائیں۔ مقامی CLI کی `server start` کمانڈ metadata کے معائنے کے لیے ہے؛ v5 ڈیوائس اپ ڈیٹ بیک اینڈ نہیں۔

پلیٹ فارم کے معاہدوں کے لیے [Live Update methods](/reference/sdk/live-update/methods) اور [Background Update تعارف](/reference/sdk/background-update/overview) دیکھیں۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
