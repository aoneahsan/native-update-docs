---
sidebar_position: 6
title: "خرابیاں سنبھالنے کا اصول"
description: "غیر مصدقہ بنڈل لگائے یا ایپ کا عام آغاز روکے بغیر اپ ڈیٹ کی خرابی سنبھالیں۔"
keywords: [native-update error handling, ota signature failure, capacitor ota resilience]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# خرابیاں سنبھالنے کا اصول

اپ ڈیٹ چیک ناکام ہونے سے نصب شدہ ایپ ناقابل استعمال نہیں ہونی چاہیے۔ عام آغاز میں OTA کو اختیاری راستہ سمجھیں: موجودہ بنڈل چلتا رہے، صارف نے خود چیک مانگا ہو تو مفید پیغام دیں، اور تشخیص کے لیے کافی تفصیل محفوظ کریں۔

## غیر معتبر بنڈل مسترد کریں

دستخط کی پابندی مقرر ہو تو SDK نفاذ سے پہلے ڈاؤن لوڈ شدہ بنڈل کی سالمیت اور دستخط چیک کرتا ہے۔ checksum مختلف ہو یا دستخط، آغاز میں دی گئی public key سے نہ ملیں تو وہ اپ ڈیٹ روکیں۔ ریلیز چلانے کے لیے دستخط کی پابندی بند نہ کریں۔ دستخط شدہ فائل، ترتیب میں دی گئی key یا بیک اینڈ کا بنڈل انتخاب درست کریں؛ پھر test channel پر دوبارہ آزمائیں۔

اپ ڈیٹ سرور کا URL HTTPS ہونا چاہیے۔ localhost پر development CLI inspection server، v5 ڈیوائس update contract نافذ نہیں کرتا اور test backend کی جگہ نہیں لے سکتا۔

## ہر غیر ہم وقت مرحلہ سنبھالیں

Native `sync()` صرف دستیابی چیک کرتا ہے؛ بنڈل ڈاؤن لوڈ، محفوظ یا نافذ نہیں کرتا۔ مکمل foreground flow پہلے چیک کرتا، پھر بنڈل ڈاؤن لوڈ اور منتخب بنڈل نافذ کرتا ہے؛ نئی ایپ render ہونے پر `notifyAppReady()` کال کرتا ہے۔ ہر مرحلے کی خرابی سنبھالیں۔ check ناکام ہو تو موجودہ ایپ دستیاب رہے۔ download یا دستخط ناکام ہوں تو موجودہ بنڈل فعال رہے۔ کامیابی بتانے سے پہلے واقعی نصب version کی تصدیق کریں۔

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // Continue showing the installed app.
}
```

`reportUpdateFailure` اور `showAvailableUpdate` آپ کی ایپ کے UI اور reporting functions ہیں۔ error details میں URLs یا identifiers ہو سکتے ہیں؛ انہیں عوامی UI میں نہ دکھائیں۔ جہاں method مقررہ error codes دے وہاں استعمال کریں، مگر native rejections اور web errors کی شکل ہمیشہ ایک جیسی نہیں ہوتی۔ جانچے بغیر ہر خرابی میں `code` موجود ہونے کا فرض نہ کریں۔

## Background checks موقع ملنے پر چلتے ہیں

Android WorkManager اور iOS BGTaskScheduler طے کرتے ہیں کہ scheduled check کب چلے گا۔ موجودہ native workers صرف دستیابی دیکھتے اور اختیاری update-available notification دے سکتے ہیں؛ بنڈل ڈاؤن لوڈ یا نصب نہیں کرتے۔ بند ایپ میں JavaScript bridge موجود نہ ہو، اس لیے JS event listener کو نتیجے کا مستقل ریکارڈ نہ بنائیں۔ تازہ جواب چاہیے تو launch یا resume پر دوبارہ چیک کریں۔

## چلتے ہوئے بنڈل کی تصدیق کریں

نیا بنڈل لگنے کے بعد ایپ کامیابی سے render ہو جائے، تبھی `notifyAppReady()` کال کریں۔ ایپ نہ کھل سکے تو native rollback پچھلے تصدیق شدہ بنڈل پر جا سکتا ہے۔ production میں اس پر انحصار سے پہلے test binary اور channel سے آزمائیں۔ CLI پر دستخط کی کامیاب جانچ، ڈیوائس پر تنصیب یا rollback کا ثبوت نہیں۔

## متعلقہ صفحات

- [Live Update methods](/reference/sdk/live-update/methods)
- [Security error codes](/reference/sdk/security/error-codes)
- [ریلیز سے پہلے بنڈل آزمائیں](/how-to/test-bundles-locally)

## دیکھ بھال

[Native Update ٹیم](/about) اس صفحے کی دیکھ بھال کرتی ہے۔
