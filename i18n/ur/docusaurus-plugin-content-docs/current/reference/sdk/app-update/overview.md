---
sidebar_position: 1
title: "App Update — تعارف"
description: "native-update کی App Update API، Google Play In-App Updates اور iOS App Store version check کو ایک interface میں دیتی ہے۔"
keywords: [native-update app update, capacitor in-app updates, play in-app updates, ios app store version check, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — تعارف

**`native-update` کی App Update API، Google Play In-App Updates اور iOS App Store version check کو ایک interface میں دیتی ہے۔** Android پر ایپ کے اندر Play update شروع ہو سکتی ہے۔ iOS پر تنصیب کے لیے App Store کھلتا ہے۔ native code کی تبدیلی کے لیے نئی اسٹور binary چاہیے؛ Live Update اسے نہیں پہنچا سکتی۔

مکمل حوالہ یہاں پڑھیں:

- [Methods](./methods.md) — پانچوں methods اور TypeScript signatures
- [اقسام](./types.md) — `AppUpdateInfo`، `OpenAppStoreOptions`
- [Events](./events.md) — lifecycle کے سات events
- [ترتیب](./config.md) — `AppUpdateConfig` کی ہر فیلڈ

## App Update کب استعمال کریں

| آپ کا مقصد | کیا موزوں ہے؟ | وضاحت |
|---|---|---|
| native code کی فوری درستگی کے لیے صارف کو کہنا | ✅ ہاں | Android پر `immediateUpdateAllowed` ملے تو `performImmediateUpdate()`؛ iOS صارف کو App Store بھیجیں۔ |
| غیر فوری اپ ڈیٹ پس منظر میں ڈاؤن لوڈ کروانا | ✅ صرف Android | `startFlexibleUpdate()` استعمال کریں۔ |
| صارف کو اسٹور صفحے پر بھیجنا | ✅ سب پلیٹ فارم | `openAppStore()` ہر جگہ چلتا ہے۔ |
| صرف JavaScript یا ویب assets بدلنا | ❌ نہیں | اس کے لیے [Live Update](../live-update/overview.md) ہے۔ |
| اپ ڈیٹ فائل خود پہنچانا | ❌ نہیں | App Update صرف اسٹور کے update flows شروع کرتا ہے۔ |

## پلیٹ فارم کے لحاظ سے رویہ

| Method | Android (Play Core) | iOS (App Store) | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | دستیاب version، priority اور اجازت یافتہ Play flows دیتا ہے۔ | bundle ID سے App Store version دیکھتا ہے۔ | binary update دستیاب نہیں بتاتا۔ |
| `performImmediateUpdate()` | Play کا پوری اسکرین پر روکنے والا update شروع کرتا ہے۔ | **معاونت نہیں۔** `PLATFORM_NOT_SUPPORTED` دیتا ہے۔ | **معاونت نہیں۔** |
| `startFlexibleUpdate()` | Play کا پس منظر میں download اور سامنے prompt والا flow شروع کرتا ہے۔ | **معاونت نہیں۔** `PLATFORM_NOT_SUPPORTED` دیتا ہے۔ | **معاونت نہیں۔** |
| `completeFlexibleUpdate()` | مکمل download کے بعد ایپ دوبارہ کھول کر update لگاتا ہے۔ | **معاونت نہیں۔** | **معاونت نہیں۔** |
| `openAppStore()` | طے شدہ `packageName` کا Play Store deep link کھولتا ہے۔ | طے شدہ `appStoreId` کا App Store deep link کھولتا ہے۔ | نئے tab میں ویب اسٹور صفحہ کھولتا ہے۔ |

فوری native درستگی کا flow عموماً یوں ہوتا ہے:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## Android پر priority

Play In-App Updates، ہر ریلیز کے لیے 0 سے 5 تک priority دیتا ہے۔ بڑی قدر زیادہ فوری ہے۔ پلگ اِن اسے `AppUpdateInfo.updatePriority` میں واپس دیتا ہے؛ UI کا فیصلہ آپ کا ہے:

| Priority | عام استعمال | تجویز کردہ UI |
|---|---|---|
| 0 | فوری ضرورت نہیں | اگلی ریلیز تک prompt نہ دیں۔ |
| 1–2 | بہتری یا چھوٹی درستگی | ہلکا banner، جسے بند کیا جا سکے۔ |
| 3 | اہم درستگی | prompt، ایک بار مؤخر کرنے کی گنجائش۔ |
| 4 | نہایت اہم درستگی | مؤخر کیے بغیر prompt، flexible update۔ |
| 5 | سیکیورٹی یا data integrity | `performImmediateUpdate()`؛ update تک ایپ روکی جائے۔ |

Priority کو Play Console کی ریلیز میں یا [Play Developer API](https://developers.google.com/android-publisher/api-ref/edits/tracks#resource) سے دیں۔ iOS میں یہی field نہیں؛ وہاں `clientVersionStalenessDays` اور اپنے بیک اینڈ کی `minimumVersion` سے فیصلہ کریں۔

## بنیادی سلسلہ

```mermaid
sequenceDiagram
    participant App as آپ کی Capacitor ایپ
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: Play Core / iTunes میں تلاش
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android، فوری اپ ڈیٹ کی اجازت
        App->>SDK: performImmediateUpdate()
        SDK->>Store: پوری اسکرین والی اپ ڈیٹ کھولتا ہے
        Store-->>App: انسٹالیشن Play سنبھالتا ہے
    else کم اہم (Android، لچکدار)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: پس منظر میں ڈاؤن لوڈ
        SDK-->>App: appUpdateProgress ایونٹس
        Store-->>SDK: appUpdateReady ایونٹ
        App->>SDK: completeFlexibleUpdate()
    else iOS یا متبادل راستہ
        App->>SDK: openAppStore()
        SDK->>Store: اسٹور کا براہِ راست لنک
    end
```

## ہر App Update flow کی ضرورتیں

1. [ترتیب](./config.md) میں **`appStoreId` اور `packageName` دونوں دیں**، تاکہ `openAppStore()` دونوں پلیٹ فارم پر چلے۔
2. **`minimumVersion` کا معتبر ماخذ رکھیں۔** Android میں Play priority یا دونوں پلیٹ فارم کے لیے اپنے سرور کی ترتیب۔ پلگ اِن خود server-side version gate نہیں دیتا۔
3. **`openAppStore()` کا متبادل راستہ رکھیں۔** Immediate اور flexible flows صرف Android پر ہیں؛ iOS پر صارف کو App Store بھیجنا ہوتا ہے۔

## عام سوالات

### iOS پر immediate یا flexible update کیوں نہیں؟

پلگ اِن iOS پر App Store version چیک اور اسٹور صفحہ کھول سکتا ہے؛ Play جیسی binary installation شروع نہیں کر سکتا۔

### Android پر دونوں flows کا فرق؟

**Immediate** پوری اسکرین پر روکنے والا flow ہے؛ صارف update قبول یا منسوخ کرے، تب تک ایپ استعمال نہیں ہوتی۔ اہم حفاظتی درستگیوں کے لیے موزوں ہے۔ **Flexible** پس منظر میں download کرتا ہے؛ صارف ایپ استعمال کرتا رہتا ہے۔ download مکمل ہو تو `completeFlexibleUpdate()` سے مختصر restart کی درخواست کریں۔

### Play Store موجود ہونے کا پتا چل سکتا ہے؟

Play کے بغیر ڈیوائس (مثلاً GMS کے بغیر Huawei یا F-Droid install) پر `getAppUpdateInfo()` عموماً `updateAvailable: false` اور دونوں allowed flags `false` دیتا ہے۔ flow سے پہلے flags ضرور چیک کریں۔

### tvOS، watchOS یا wearOS؟

نہیں۔ پلگ اِن iOS، iPadOS، Android فون اور tablet کے لیے ہے۔

### production میں شائع کیے بغیر test کیسے کریں؟

زیادہ version والی Play test release کے ساتھ Play سے نصب build حقیقی ڈیوائس پر چلائیں۔ iOS کا اسٹور link الگ چیک کریں۔ صرف mocked metadata کو کامیاب native update کا ثبوت نہ سمجھیں۔

### کیا یہ Apple کے review prompt limit میں شمار ہوتا ہے؟

نہیں۔ App Update اور App Review prompts الگ ہیں؛ [App Review کا تعارف](../app-review/overview.md) دیکھیں۔

---

<div className="nu-author-card">
Native Update ٹیم کے حوالہ صفحات۔ اصل تعریف پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> میں ہے۔ کوئی فرق نظر آئے؟ <a href="https://nativeupdate.aoneahsan.com/contact">ہمیں بتائیں</a>۔
</div>
