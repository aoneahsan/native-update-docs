---
sidebar_position: 4
title: تحديث التطبيق — الأحداث
description: مرجع أحداث تحديث التطبيق السبعة، وحمولاتها، ومتى تُطلق، وقيم InstallStatus.
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update events]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تحديث التطبيق — الأحداث

تعرّف واجهة تحديث التطبيق سبعة أسماء للأحداث. يطلق Android أحداث توفر التحديث والتثبيت خلال مسارات Play. ويطلق iOS `appUpdateAvailable` عندما يجد فحص App Store إصدارًا أحدث. يعتمد سلوك الويب على تنفيذ التحديث فيه؛ لا تعدّ هذه الأحداث دليلًا على تثبيت نشر المتصفح أو ثنائية التطبيق الأصلي.

اشترك عبر `addListener()`؛ وتحتوي القيمة المعادة على دالة `remove()`.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `appUpdateStateChanged`

يُطلق كلما تغيّرت حالة تثبيت تحديث مرن جارٍ.

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | حالة التثبيت الجديدة. |
| `installErrorCode` | `number` | رمز خطأ Play Core الأصلي عندما تكون `status === FAILED`. راجع [مرجع Google](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode). |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| العضو | القيمة المنقولة | المعنى |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | حالة أولية؛ لا يوجد مسار تحديث نشط. |
| `PENDING` | `'PENDING'` | قبل المستخدم الطلب ولم يبدأ التنزيل. |
| `DOWNLOADING` | `'DOWNLOADING'` | يجلب Play البيانات. |
| `DOWNLOADED` | `'DOWNLOADED'` | اكتمل التنزيل ولم يبدأ التثبيت. |
| `INSTALLING` | `'INSTALLING'` | يثبت Play ملف APK. |
| `INSTALLED` | `'INSTALLED'` | اكتمل؛ سيُعاد تشغيل التطبيق. |
| `FAILED` | `'FAILED'` | فشل التنزيل أو التثبيت. |
| `CANCELED` | `'CANCELED'` | ألغى المستخدم العملية. |

---

## `appUpdateProgress`

يُطلق مرارًا أثناء تنزيل تحديث مرن.

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `percent` | `number` | النسبة من 0 إلى 100. |
| `bytesDownloaded` | `number` | عدد البايتات المستلمة حتى الآن. |
| `totalBytes` | `number` | الحجم الكلي لملف APK. |

يتحكم Play في توقيت الأحداث وعددها. حدّث واجهة التقدم عند وصول الحدث دون افتراض تكرار ثابت.

---

## `appUpdateAvailable`

يُطلق عندما يكتشف `getAppUpdateInfo()` تحديثًا. يفيد للاشتراك في إشعار توفر التحديث بدل الاستعلام المتكرر.

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `currentVersion` | `string` | الإصدار المثبت. |
| `availableVersion` | `string` | الإصدار الجديد المتاح. |
| `updatePriority` | `number` | أولوية Play من 0 إلى 5. |
| `updateSize` | `number` | اختياري في نوع TypeScript؛ لا تملؤه أحداث توفر Play الأصلية حاليًا. |
| `releaseNotes` | `string[]` | اختياري في النوع؛ لا تملؤه أحداث Play الأصلية حاليًا. |
| `storeUrl` | `string` | اختياري في النوع؛ لا تملؤه أحداث Play الأصلية حاليًا. |

---

## `appUpdateReady`

يُطلق بعد اكتمال تنزيل التحديث المرن واستعداده لـ`completeFlexibleUpdate()`.

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `message` | `string` | رسالة مفهومة من SDK. رسالة Android الحالية بالإنجليزية؛ استخدم نص واجهتك المترجم. |

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed`

يُطلق عند فشل تحديث فوري أو مرن لأي سبب.

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `error` | `string` | ملخص الفشل المقروء. |
| `code` | `string` | رمز خطأ ثابت من تعداد `UpdateErrorCode`. |

---

## `appUpdateNotificationClicked`

يُطلق عند نقر المستخدم إشعار نظام نشره SDK، إذا فعّلت [تحديثات الخلفية](../background-update/overview.md) وإشعارات التحديث. لا توجد حمولة؛ الحدث نفسه هو الإشارة.

---

## `appUpdateInstallClicked`

يُطلق عند نقر إجراء «تثبيت» أو «إعادة تشغيل» في إشعار أعلن حالة `appUpdateReady`. لا توجد حمولة. يستدعي المستمع عادة `NativeUpdate.completeFlexibleUpdate()` مباشرة.

---

## تنظيف المستمعين

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
تم التحقق من مرجع الأحداث مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثّقه فريق Native Update.
</div>
