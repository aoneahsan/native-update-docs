---
sidebar_position: 2
title: تقييم التطبيق — الدوال
description: مرجع دالتي تقييم التطبيق requestReview وcanRequestReview، مع التوقيعات والنتائج ونمط استخدام كامل.
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تقييم التطبيق — الدوال

دالتان ونوعا نتيجة. التوقيعات من `src/definitions.ts` كما هي.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

فحص أولي سريع يحدد إن كانت حدود الإضافة المحلية في [الإعدادات](./config.md) تسمح بطلب التقييم الآن. لا تسأل الدالة المنصة إن كانت ستعرض النافذة بالفعل.

**النتيجة:** [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

عندما تكون `canRequest` بقيمة `false`، يحدد `reason` الشرط غير المستوفى:

- `'minimumDaysSinceInstall'`: لم تمر مدة كافية منذ أول تثبيت.
- `'minimumDaysSinceLastPrompt'`: لم تمر مدة كافية منذ الطلب السابق.
- `'minimumLaunchCount'`: لم يُفتح التطبيق مرات كافية.
- `'platformNotSupported'`: لا تستطيع المنصة عرض نافذة أصلية، مثل الويب على سطح المكتب.

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

تطلب نافذة التقييم الأصلية باستدعاء `SKStoreReviewController.requestReview` على iOS أو `ReviewManager.launchReviewFlow` على Android. تقرر المنصة إن كانت ستعرضها؛ ولا تكشف أي من الواجهتين هذه المعلومة.

**النتيجة:** [`ReviewResult`](#reviewresult). في المنصات الأصلية، تسجل `shown` اكتمال استدعاء المنصة؛ و`displayed` اسم توافقي. لا تؤكد أي منهما رؤية النافذة.

**الأخطاء:** `REVIEW_NOT_SUPPORTED` إذا غابت Play Services على Android أو StoreKit في حالة iOS غير مدعومة، و`CONDITIONS_NOT_MET` إذا منع حد الإضافة الطلب، للأسباب نفسها التي تعيد بها `canRequestReview()` القيمة `false`.

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### موضع الاستدعاء المقترح

اطلب التقييم بعد إنجاز محايد ينطبق على كل مستخدم مؤهل، مثل إتمام مهمة:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// After a completed task, regardless of the user's rating or sentiment:
void maybeAskForReview().catch(() => {}); // review never blocks the task UI
```

لا تنتظر استدعاء التقييم داخل مسار مهم للمستخدم. التقط الأخطاء حتى لا يعيق فشل الطلب المهمة المكتملة.

---

## أنواع النتائج

### `ReviewResult` {#reviewresult}

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `displayed` | `boolean` | نعم | تقدير بأفضل جهد؛ تكون `true` عندما ينتهي استدعاء المنصة بلا خطأ. **ليست** تأكيدًا لرؤية المستخدم النافذة؛ فلا توفر Apple أو Google هذه الإشارة. |
| `shown` | `boolean` | في التنفيذ الأصلي | حقل الاستجابة الأصلية بالمعنى نفسه؛ استخدمه أولًا عند وجوده. |
| `error` | `string` | لا | خطأ مقروء عند فشل استدعاء المنصة. |
| `reason` | `string` | لا | سبب `displayed: false`، من مجموعة أسباب [`CanRequestReviewResult.reason`](#canrequestreviewresult) نفسها. |

### `CanRequestReviewResult` {#canrequestreviewresult}

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `canRequest` | `boolean` | نعم | `true` إذا سمحت كل حدود الإضافة المحلية باستدعاء `requestReview()`. |
| `allowed` | `boolean` | في التنفيذ الأصلي | حقل الاستجابة الأصلية للشرط نفسه؛ استخدمه أولًا عند وجوده. |
| `reason` | `string` | لا | يحدد الشرط الفاشل عندما تكون `canRequest: false`. |

---

## أخطاء شائعة

| الرمز | متى يحدث | الإجراء |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | غياب Play Services، مثل Huawei أو F-Droid أو Android بلا GMS، أو غياب StoreKit على iOS، أو عدم ضبط `webReviewUrl` على الويب | افتح `webReviewUrl` في المتصفح كبديل. |
| `CONDITIONS_NOT_MET` | منع حد الإضافة المحلي الطلب | تجاوز الطلب بهدوء واحترم الحد. |
| `QUOTA_EXCEEDED` | تكشف بعض المنصات استنفاد حدها الداخلي | تجاوز الطلب بهدوء حتى تتجدد الحصة. |

القائمة الكاملة في [مرجع رموز الأخطاء](../security/error-codes.md).

---

<div className="nu-author-card">
تحقق الفريق من مرجع الدوال مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثقه فريق Native Update.
</div>
