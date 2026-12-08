---
sidebar_position: 3
title: "App Review — ترتیب"
description: "AppReviewConfig کی ہر فیلڈ کا حوالہ؛ review prompts کے وقفے، custom triggers، debug mode اور web متبادل URL کی ترتیب۔"
keywords: [AppReviewConfig, native-update review config, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — ترتیب

`AppReviewConfig`، پلیٹ فارم کی اپنی حدوں کے علاوہ پلگ اِن کے وقفے طے کرتا ہے۔ `NativeUpdate.initialize()` کال کرتے وقت اسے `appReview` کے تحت دیں۔

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## مکمل قسم

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

---

## فیلڈز کا حوالہ

### `minimumDaysSinceInstall`

| | |
|---|---|
| قسم | `number` (دن) |
| لازمی | نہیں |
| ابتدائی قدر | `7` |

پہلی تنصیب اور پہلے review prompt کے درمیان کم از کم وقفہ۔ Apple کی [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews) پہلے ہفتے میں prompt نہ دینے کو کہتی ہیں؛ یہ قدر اسی کے مطابق ہے۔ بہت مختصر استعمال والی utility ایپس میں کم، اور عادت یا fitness ایپس میں جہاں 7 دن جلدی ہوں، زیادہ رکھیں۔

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| قسم | `number` (دن) |
| لازمی | نہیں |
| ابتدائی قدر | `90` |

پلگ اِن کی دو review درخواستوں کے درمیان کم از کم وقفہ۔ پہلے سے 90 دن ہیں۔ یہ Apple کی الگ display حد کے تحت sheet ظاہر ہونے کی ضمانت نہیں دیتا۔

---

### `minimumLaunchCount`

| | |
|---|---|
| قسم | `number` |
| لازمی | نہیں |
| ابتدائی قدر | `3` |

prompt مانگنے سے پہلے ایپ کم از کم کتنی بار کھلی ہو۔ صرف ایک بار نصب کرکے واپس نہ آنے والے صارفین کو الگ کرتا ہے۔

---

### `customTriggers`

| | |
|---|---|
| قسم | `string[]` |
| لازمی | نہیں |
| ابتدائی قدر | `[]` |

ترتیب کی قسم trigger نام قبول کرتی ہے، مگر موجودہ native review gate انہیں ریکارڈ یا نافذ نہیں کرتا۔ اس کے بجائے اپنی ایپ میں حقیقی مثبت واقعے کے بعد `requestReview()` کال کرنے کی شرط رکھیں۔ مثلاً مکمل workflow کے بعد:

```typescript
customTriggers: ['completed_workflow']
```

پھر آپ کا کوڈ ہر trigger مناسب لمحے پر ریکارڈ کرے:

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

موجودہ native implementation میں صرف `customTriggers` دینے سے [`canRequestReview()`](./methods.md#canrequestreview) ان واقعات کا انتظار نہیں کرتا۔

---

### `debugMode`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| ابتدائی قدر | `false` |

`true` ہو تو پلگ اِن کے تمام وقفے نظرانداز ہوتے ہیں۔ پلیٹ فارم کی اپنی حدیں، Apple کی 365 دن میں 3 اور Google کی غیر اعلانیہ حد، پھر بھی لاگو ہوتی ہیں؛ `debugMode` انہیں نہیں ہٹا سکتا۔

صرف development builds میں `true` کریں، production میں نہیں:

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| قسم | `string` |
| لازمی | کئی پلیٹ فارم کے لیے تجویز کردہ |
| ابتدائی قدر | — |

جہاں native prompt دستیاب نہ ہو (web، GMS کے بغیر Huawei، StoreKit کے بغیر jailbroken iOS، kiosk-mode ڈیوائسز)، وہاں کا متبادل URL۔ [`requestReview()`](./methods.md#requestreview) native sheet نہ دکھا سکے تو پلگ اِن یہ URL نئے tab یا Safari View Controller میں کھولتا ہے۔

اپنے اسٹور کے review صفحے کا گہرا لنک دیں:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## production کے لیے تجویز کردہ ترتیب

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // صارف کے عام کام مکمل کرنے کے بعد کال کریں۔
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## development کے لیے ترتیب

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning جائزے کی شیٹ کا فیصلہ iOS کرتا ہے
`debugMode: true` صرف **پلگ اِن** کی پابندیاں ہٹاتا ہے۔ development build میں جانچ کے لیے شیٹ دکھائی جا سکتی ہے؛ TestFlight میں درخواست کا کوئی اثر نہیں۔ production میں پلیٹ فارم طے کرتا ہے کہ شیٹ دکھائی جائے یا نہیں۔ کامیاب درخواست اس کے دکھائی دینے کا ثبوت نہیں۔
:::

---

<div className="nu-author-card">
ترتیب کی تعریفیں پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو ملائی گئیں۔ دستاویز: Native Update ٹیم۔
</div>
