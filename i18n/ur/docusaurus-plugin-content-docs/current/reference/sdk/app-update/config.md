---
sidebar_position: 5
title: "App Update — ترتیب"
description: "v5 میں App Update کی ترتیب Android، iOS اور web تک کیسے پہنچتی ہے۔"
keywords: [AppUpdateConfig, native-update config, appStoreId, packageName, in-app update config]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# App Update — ترتیب

`AppUpdateConfig`، `UpdateConfig` کا `appUpdate` حصہ ہے۔ اسے SDK کے دوسرے طریقے چلانے **سے پہلے** `NativeUpdate.configure()` میں دیں۔ Android اور iOS کے native bridges کو اندرونی `appUpdate` حصہ ملتا ہے۔ web implementation اسے flat ترتیب میں بدلتا ہے اور صرف `appStoreId` اور `packageName` رکھتا ہے۔

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` الگ `PluginInitConfig` type لیتا ہے جس میں `appStoreId` اور `packageName` اوپری سطح پر ہیں؛ اس type میں `appUpdate` حصہ نہیں۔ native platforms پر App Update sub-plugin کو صرف `configure()` سے دیا گیا اندرونی حصہ ملتا ہے۔ flat شناختوں کو native اسٹور کے رویے کی ترتیب نہ سمجھیں۔ initialization کے بعد دوبارہ ترتیب کے لیے پہلے `reset()` چلائیں۔

## ہر فیلڈ کا اثر

| فیلڈ | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | Play update check پر اثر نہیں۔ | اسٹور کھولنے کے لیے Info.plist کا `AppStoreId` یا واضح `openAppStore({ appId })` استعمال ہوتا ہے؛ اندرونی فیلڈ نہیں پڑھی جاتی۔ version check installed app کے bundle identifier کو دیکھتا ہے۔ | flat initialization تک پہنچتی ہے، مگر موجودہ update manager اسے version check میں استعمال نہیں کرتا۔ |
| `packageName` | اسٹور کھولتے وقت installed package خود لیا جاتا ہے؛ `openAppStore({ appId })` سے بدل سکتے ہیں۔ Play installed app کو چیک کرتا ہے۔ | استعمال نہیں۔ | flat initialization تک پہنچتی ہے، مگر موجودہ manager اسے version check میں استعمال نہیں کرتا۔ |
| `minimumVersion` | Play check میں استعمال نہیں۔ | installed version کم ہو تو `getAppUpdateInfo()` priority 5 بتاتا ہے، مگر App Store میں غیر موجود release دستیاب نہیں ہو جاتا۔ | `configure()` اسے آگے نہیں پہنچاتا۔ |
| `updatePriority` | priority Play دیتا ہے؛ یہ قدر استعمال نہیں۔ | یہ قدر استعمال نہیں؛ priority 5، `minimumVersion` سے آ سکتی ہے۔ | آگے نہیں پہنچتی۔ |
| `storeUrl.ios` | استعمال نہیں۔ | native store opener URL سے App Store ID نکال سکتا ہے۔ | آگے نہیں پہنچتی۔ |
| `storeUrl.android` | native store opener استعمال نہیں کرتا۔ | استعمال نہیں۔ | آگے نہیں پہنچتی۔ |
| `checkOnAppStart` | خودکار check نافذ نہیں۔ | خودکار check نافذ نہیں۔ | آگے نہیں پہنچتی۔ |
| `allowDowngrade` | Play check پر اثر نہیں۔ | App Store lookup پر اثر نہیں۔ | آگے نہیں پہنچتی۔ |

Android bridge اندرونی ترتیب محفوظ کرتا ہے، مگر update کی دستیابی، اجازت یافتہ flows اور priority کا فیصلہ Google Play کرتا ہے۔ iOS bridge installed app کے bundle identifier سے Apple catalogue چیک کرتا ہے۔

## اپنی ایپ میں release policy لگائیں

ایپ کھلنے یا دوبارہ سامنے آنے پر `getAppUpdateInfo()` خود چلائیں۔ نئی binary لازمی ہو تو اپنی ایپ میں یہ شرط نافذ کریں اور Play اجازت دے تو `performImmediateUpdate()`، ورنہ درست اسٹور ID کے ساتھ `openAppStore({ appId })` دکھائیں۔ صرف اوپر کی فیلڈز لازمی اپ ڈیٹ کی پابندی نہیں بناتیں۔

[App Update طریقے](./methods.md) اور [update strategies](../../../concepts/update-strategies-compared.md) دیکھیں۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
