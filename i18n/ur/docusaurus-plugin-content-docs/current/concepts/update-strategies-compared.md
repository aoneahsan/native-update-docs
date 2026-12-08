---
sidebar_position: 3
title: "اپ ڈیٹ کب لگائیں"
description: "Native Update بنڈل کو ابھی یا اگلے آغاز پر نصب کرنے کے واضح طریقوں کا موازنہ، اور background checks کی حدود۔"
keywords: [native-update update timing, capacitor OTA next start, applyUpdate, downloadUpdate, background update checks]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# اپ ڈیٹ کب لگائیں

Native Update، بنڈل چیک، ڈاؤن لوڈ اور نافذ کرنے کو الگ رکھتا ہے۔ Android اور iOS پر `sync()` دستیاب ریلیز صرف چیک کرتا ہے؛ اسے ڈاؤن لوڈ یا نافذ نہیں کرتا۔ `checkForUpdate()` کے دستیاب اپ ڈیٹ بتانے کے بعد نصب کرنے کا وقت آپ کی ایپ چنتی ہے۔

## تنصیب کے دو طریقے

| طریقہ | اپ ڈیٹ دستیاب ہونے کے بعد SDK کالز | صارف کو کیا دکھتا ہے |
|---|---|---|
| ابھی لگائیں | `downloadUpdate()`، پھر `applyUpdate(bundle.bundleId)` | WebView نئے بنڈل کے ساتھ دوبارہ لوڈ ہوتا ہے؛ memory میں موجود سیشن کی حالت ختم ہوتی ہے۔ |
| اگلے آغاز پر لگائیں | `downloadUpdate()`، پھر `set({ ...bundle, applyOn: 'next-start' })` | موجودہ سیشن جاری رہتا ہے؛ نیا بنڈل اگلے cold start پر کھلتا ہے۔ |

زیادہ تر ایپس کے لیے اگلا آغاز پرسکون انتخاب ہے۔ ڈاؤن لوڈ کے دوران پیش رفت دکھائیں اور واضح کریں کہ نیا بنڈل اگلی بار ایپ کھلنے پر چلے گا۔ صارف کے اپنے «ابھی اپ ڈیٹ کریں» عمل یا فوری درستگی کے لیے ڈاؤن لوڈ اور تصدیق کے بعد فوراً نافذ کریں۔ reload سے ضائع ہونے والا کام پہلے محفوظ کریں۔

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

موجودہ سیشن میں لگانے کے لیے، صارف کو نتیجہ بتانے کے بعد، `set()` کی جگہ `await NativeUpdate.applyUpdate(bundle.bundleId)` کال کریں۔

## `updateStrategy` کا کام

ترتیب کی قسم میں `updateStrategy` ہے، اور پرانی مثالوں میں `on-app-resume` یا `manual` مل سکتے ہیں۔ Android اور iOS کے موجودہ `sync()` نفاذ میں یہ دونوں پلیٹ فارم پر خودکار تنصیب کی پالیسی نہیں۔ ریلیز ڈاؤن لوڈ، stage یا نافذ کرنے کے لیے `updateStrategy` پر انحصار نہ کریں۔ اوپر کی واضح کالز استعمال کریں اور اپنی ایپ میں منتخب وقت آزمائیں۔

## Background checks

`enableBackgroundUpdates()`، OS کی حدود میں اپ ڈیٹ چیکس مقرر کرتا ہے۔ موجودہ Android اور iOS background workers دستیابی بتاتے ہیں؛ `autoInstall` ترتیب کے باوجود Live Update بنڈل پہلے سے ڈاؤن لوڈ نہیں کرتے۔ آغاز یا resume پر foreground check، پھر ایپ کے ڈاؤن لوڈ اور نفاذ کا فیصلہ اب بھی مفید ہے۔

## عملی انتخاب

1. آغاز یا resume پر `checkForUpdate()` کال کریں۔
2. ریلیز دستیاب ہو تو مناسب prompt یا پیش رفت دکھائیں۔
3. `downloadUpdate()` سے ڈاؤن لوڈ کریں۔
4. بعد میں بدلنے کے لیے `set({ ...bundle, applyOn: 'next-start' })`، یا متوقع فوری reload کے لیے `applyUpdate()` استعمال کریں۔
5. نئی ایپ درست render ہو تو `notifyAppReady()` کال کریں، تاکہ ناکام آغاز پر خودکار واپسی صحت مند آغاز اور crash میں فرق کر سکے۔

مکمل lifecycle کے لیے [OTA اپ ڈیٹس کیسے کام کرتی ہیں](./how-ota-updates-work.md)، [Live Update methods](/reference/sdk/live-update/methods) اور [Background Update تعارف](/reference/sdk/background-update/overview) دیکھیں۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
