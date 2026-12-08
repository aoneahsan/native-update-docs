---
sidebar_position: 3
title: تقييم التطبيق — الإعدادات
description: حقول AppReviewConfig لضبط حدود طلب التقييم والمحفزات المخصصة ووضع التصحيح ورابط الويب الاحتياطي.
keywords: [AppReviewConfig, native-update review config, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تقييم التطبيق — الإعدادات

تضبط `AppReviewConfig` حدود الطلبات في الإضافة فوق حدود المنصة. مررها ضمن `appReview` عند استدعاء `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## النوع الكامل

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

## مرجع الحقول

### `minimumDaysSinceInstall`

| | |
|---|---|
| النوع | `number` بالأيام |
| مطلوب | لا |
| الافتراضي | `7` |

أقل مدة بين تثبيت التطبيق وطلب التقييم الأول من الإضافة. الافتراضي سبعة أيام؛ اضبطها وفق نمط استخدام تطبيقك. يبقى قرار عرض النافذة بيد المتجر.

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| النوع | `number` بالأيام |
| مطلوب | لا |
| الافتراضي | `90` |

أقل مدة بين طلبين من الإضافة؛ الافتراضي 90 يومًا. لا تضمن هذه المدة سماح حد Apple المستقل بظهور النافذة.

---

### `minimumLaunchCount`

| | |
|---|---|
| النوع | `number` |
| مطلوب | لا |
| الافتراضي | `3` |

أقل عدد مرات تشغيل قبل السماح بالطلب؛ ويستبعد من ثبت التطبيق مرة واحدة ولم يعد.

---

### `customTriggers`

| | |
|---|---|
| النوع | `string[]` |
| مطلوب | لا |
| الافتراضي | `[]` |

يقبل نوع الإعداد أسماء المحفزات، لكن حاجز التقييم الأصلي الحالي لا يسجلها ولا يفرضها. استدعِ `requestReview()` بعد إنجاز محايد لكل مستخدم مؤهل، من دون فرز بحسب درجة تقييمه أو رأيه. مثال:

```typescript
customTriggers: ['completed_workflow']
```

تسجل شيفرتك كل محفز مرة واحدة في الوقت المناسب:

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

لا تجعل `customTriggers` وحدها [`canRequestReview()`](./methods.md#canrequestreview) تنتظر هذه الأحداث في التنفيذ الأصلي الحالي.

---

### `debugMode`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

عند `true`، تُتجاوز حدود الإضافة المحلية كاملةً. تبقى حصة المنصة مطبقة، بما فيها حد Apple بثلاث مرات في 365 يومًا وحد Google غير المعلن؛ ولا تتجاوزها `debugMode`.

اضبطها على `true` في نسخ التطوير فقط:

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| النوع | `string` |
| مطلوب | موصى به لتغطية المنصات المختلفة |
| الافتراضي | — |

رابط احتياطي عند عدم توفر النافذة الأصلية، مثل تطبيق الويب أو Huawei بلا GMS أو iOS بلا StoreKit أو أجهزة وضع الكشك. عندما يتعذر على [`requestReview()`](./methods.md#requestreview) عرض النافذة الأصلية، تفتح الإضافة الرابط في تبويب جديد أو Safari View Controller.

استخدم الرابط المباشر لشاشة كتابة المراجعة في المتجر:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## إعدادات مقترحة للإنتاج

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // Call after a neutral completed task for each eligible user.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## إعدادات مقترحة للتطوير

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning يتحكم iOS في نافذة التقييم
تتجاوز `debugMode: true` حدود **الإضافة** فقط. قد تعرض نسخ التطوير نافذة التقييم للاختبار، بينما لا تؤثر الطلبات في نسخ TestFlight. في الإنتاج، تقرر المنصة عرض النافذة. لا تعد نجاح الطلب دليلًا على ظهورها.
:::

---

<div className="nu-author-card">
تحقق الفريق من مرجع الإعدادات مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثقه فريق Native Update.
</div>
