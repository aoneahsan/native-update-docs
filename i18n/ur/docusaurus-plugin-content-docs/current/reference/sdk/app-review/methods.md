---
sidebar_position: 2
title: "App Review — Methods"
description: "native-update کی App Review API کے دو methods، requestReview اور canRequestReview، کا حوالہ؛ signatures، ReviewResult اور CanRequestReviewResult کی صورتیں اور مکمل استعمال۔"
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update app review methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Methods

دو methods اور دو جواب کی اقسام۔ Signatures، `src/definitions.ts` کے مطابق ہیں۔

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

یہ ابتدائی ہلکی جانچ بتاتی ہے کہ پلگ اِن کے **تمام** وقفے ([ترتیب](./config.md)) فی الحال review prompt کی اجازت دیتے ہیں یا نہیں۔ یہ پلیٹ فارم کو کال **نہیں** کرتی، اس لیے Apple کی خاموش 365 دن میں 3 والی حد نہیں جان سکتی۔

**جواب:** [`CanRequestReviewResult`](#canrequestreviewresult)۔

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

`canRequest`، `false` ہو تو `reason` ناکام شرط بتاتا ہے:

- `'minimumDaysSinceInstall'` — پہلی تنصیب کو کافی وقت نہیں گزرا
- `'minimumDaysSinceLastPrompt'` — پچھلے prompt کو کافی وقت نہیں گزرا
- `'minimumLaunchCount'` — ایپ بہت کم بار کھولی گئی
- `'platformNotSupported'` — پلیٹ فارم native prompt نہیں دکھا سکتا، مثلاً desktop web

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

native review sheet کی درخواست کرتا ہے۔ iOS پر `SKStoreReviewController.requestReview` اور Android پر `ReviewManager.launchReviewFlow` کال کرتا ہے۔ sheet واقعی دکھانی ہے یا نہیں، پلیٹ فارم طے کرتا ہے؛ دونوں APIs یہ اطلاع نہیں دیتیں۔

**جواب:** [`ReviewResult`](#reviewresult)۔ native پلیٹ فارم پر `shown` بتاتا ہے کہ پلیٹ فارم کال مکمل ہوئی؛ `displayed` اس کا مطابقتی نام ہے۔ کوئی بھی فیلڈ sheet کے دکھنے کی تصدیق نہیں کرتی۔

**خرابیاں:** `REVIEW_NOT_SUPPORTED` (Android پر Play Services نہیں، یا StoreKit کے بغیر jailbroken iOS)، `CONDITIONS_NOT_MET` (پلگ اِن کے وقفے نے روکا؛ وہی وجوہ جو `canRequestReview()` پر `false` دیتی ہیں)۔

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

### مناسب جگہ

کسی غیر جانبدار مرحلے، مثلاً کام مکمل ہونے کے بعد، تمام اہل صارفین کے لیے یکساں اصول سے کال کریں۔ درجہ بندی یا مثبت survey جواب کی بنیاد پر کسی کو منتخب نہ کریں:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// کام مکمل ہونے کے بعد، صارف کی درجہ بندی سے قطع نظر:
void maybeAskForReview().catch(() => {}); // درخواست کام کو نہیں روکتی
```

اہم صارف flow کے اندر review کال کا انتظار نہ کریں؛ خرابیاں سنبھالتے ہوئے اسے الگ چلائیں تاکہ مکمل شدہ کام نہ رکے۔

---

## جواب کی اقسام

### `ReviewResult` {#reviewresult}

| فیلڈ | قسم | لازمی | وضاحت |
|---|---|---|---|
| `displayed` | `boolean` | ہاں | پلیٹ فارم کال بغیر خرابی لوٹی تو اندازاً `true`؛ صارف نے sheet دیکھی، اس کی **تصدیق نہیں**۔ Apple اور Google یہ اطلاع نہیں دیتے۔ |
| `shown` | `boolean` | native | native جواب میں یہی اندازاً معنی؛ موجود ہو تو پہلے اسے پڑھیں۔ |
| `error` | `string` | نہیں | پلیٹ فارم کال ناکام ہونے پر قابلِ فہم خرابی۔ |
| `reason` | `string` | نہیں | `displayed: false` ہو تو وجہ؛ [`CanRequestReviewResult.reason`](#canrequestreviewresult) جیسی قدریں۔ |

### `CanRequestReviewResult` {#canrequestreviewresult}

| فیلڈ | قسم | لازمی | وضاحت |
|---|---|---|---|
| `canRequest` | `boolean` | ہاں | تمام پلگ اِن وقفے ابھی `requestReview()` کی اجازت دیں تو `true`۔ |
| `allowed` | `boolean` | native | native جواب میں اسی اجازت کی فیلڈ؛ موجود ہو تو پہلے اسے پڑھیں۔ |
| `reason` | `string` | نہیں | `canRequest: false` ہو تو ناکام شرط۔ |

---

## عام خرابیاں

| کوڈ | کب | کیا کریں |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Services نہیں، StoreKit کے بغیر iOS، یا `webReviewUrl` کے بغیر web | متبادل کے طور پر براؤزر میں `webReviewUrl` کھولیں۔ |
| `CONDITIONS_NOT_MET` | پلگ اِن کے وقفے نے روکا | خاموشی سے چھوڑ دیں؛ وقفے کا احترام کریں۔ |
| `QUOTA_EXCEEDED` | بعض پلیٹ فارم اپنی اندرونی حد پوری ہونے پر دیتے ہیں | خاموشی سے چھوڑ دیں؛ حد وقت کے ساتھ دوبارہ دستیاب ہوگی۔ |

تمام کوڈز [خرابیوں کے حوالے](../security/error-codes.md) میں ہیں۔

---

<div className="nu-author-card">
Methods کی تعریفیں پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو ملائی گئیں۔ دستاویز: Native Update ٹیم۔
</div>
