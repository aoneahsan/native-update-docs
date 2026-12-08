---
sidebar_position: 5
title: Live Update — الأحداث
description: مرجع حدثي downloadProgress وupdateStateChanged، وحمولاتهما وتوقيت إطلاقهما وتنظيف المستمعين.
keywords: [native-update events, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — الأحداث

يُطلق حدثان خلال دورة Live Update. اشترك عبر `addListener()`؛ تعيد الدالة مقبضًا يحمل `remove()` لاستدعائه عند انتهاء الحاجة إلى المستمع، عادة عند إزالة المكوّن أو إغلاق التطبيق.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

يُطلق أثناء تنزيل الحزمة. تتحكم المنصة في توقيت الأحداث وعددها؛ حدّث واجهة التقدم بالقيم المستلمة دون افتراض فاصل ثابت.

### الحمولة

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `percent` | `number` | حاصل `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | البايتات المستلمة حتى الآن. |
| `totalBytes` | `number` | حجم الحزمة الكلي، يُعرف عند وصول ترويسات الاستجابة. |
| `bundleId` | `string` | معرّف ثابت للحزمة الجاري تنزيلها، يفيد عند تعدد التنزيلات. |

### توقيت إطلاقه

- عند كل تقدم في تنزيل الحزمة عبر `download()` أو`downloadUpdate()`.
- لا تعدّ التقدم، حتى 100%، دليلًا على اكتمال التحقق واستعداد الحزمة. انتظر اكتمال دالة التنزيل وافحص حالة الحزمة قبل تطبيقها.

### مثال

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

يُطلق كلما تغيرت [`BundleStatus`](./enums.md#bundlestatus) لحزمة؛ وهو أبرز مؤشر على تنشيط حزمة جديدة.

### الحمولة

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | الحالة الجديدة. |
| `bundleId` | `string` | معرّف الحزمة. |
| `version` | `string` | إصدار SemVer للحزمة التي تغيّرت حالتها. |

### تسلسل نموذجي للحالات

```
PENDING → DOWNLOADING → READY → ACTIVE (an illustrative successful path; error, cancellation, and platform differences can change the observed sequence)
```

يظهر فشل التحقق أو إلغاء التنزيل في انتقال واحد إلى `FAILED`.

### توقيت إطلاقه

| الانتقال | السبب |
|---|---|
| `→ PENDING` | أعاد الخادم إصدارًا جديدًا ولم يبدأ التنزيل. |
| `→ DOWNLOADING` | بدأ التنزيل عبر `download()` أو`downloadUpdate()`. |
| `→ READY` | اكتمل التنزيل **والتحقق**. |
| `→ ACTIVE` | استدعاء `applyUpdate()` أو تنشيط حزمة جُهزت عبر `set()` عند بدء التطبيق المحدد. |
| `→ FAILED` | فشل التحقق أو أُلغي التنزيل أو بدأ التراجع التلقائي لغياب `notifyAppReady()` في الإقلاع السابق. |

### مثال: عرض رسالة «أعِد التشغيل للتطبيق»

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## تنظيف المستمعين

يحمل مقبض `addListener()` دالة `remove()`؛ استدعِها عند انتهاء الحاجة إليه:

```typescript
await handle.remove();
```

ولإزالة جميع المستمعين مرة واحدة، مثلًا عند تسجيل الخروج أو في الاختبارات:

```typescript
await NativeUpdate.removeAllListeners();
```

يزيل ذلك جميع المستمعين المضافين عبر `addListener()` لكل أحداث الإضافة، لا أحداث Live Update وحدها.

---

## أخطاء شائعة

- **نسيان `remove()` عند إزالة مكوّن React.** تضيف كل إعادة تسجيل مستمعًا جديدًا؛ أزله في تنظيف `useEffect`.
- **تحديث الحالة بعد إزالة المكوّن.** تحقق من استمرار تركيب المكوّن قبل تحديث الحالة، أو استخدم مرجعًا.
- **الاشتراك بعد بدء التنزيل.** سجّل المستمعين قبل `download()` أو`downloadUpdate()` حتى لا يفوتك أول حدث تقدم.

---

<div className="nu-author-card">
تم التحقق من مرجع الأحداث مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثّقه فريق Native Update.
</div>
