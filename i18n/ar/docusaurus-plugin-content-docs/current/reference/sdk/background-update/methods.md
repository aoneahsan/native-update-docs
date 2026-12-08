---
sidebar_position: 2
title: تحديث الخلفية — الدوال
description: مرجع الدوال الثماني لتحديث الخلفية، من التفعيل والجدولة والفحص إلى إعدادات الإشعارات وأذوناتها.
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update background methods]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# تحديث الخلفية — الدوال

جميع الدوال العامة لواجهة تحديث الخلفية. نُقلت التوقيعات حرفيًا من `src/definitions.ts` في مستودع الإضافة.

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

تعيد كل دالة `Promise<T>`. تعامل مع الرفض وافحص بنيته قبل قراءة رمز الخطأ؛ قد تختلف أخطاء الجسر الأصلي عن أخطاء الويب. راجع [الأمان — رموز الأخطاء](../security/error-codes.md).

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

تسجّل مهمة تحديث الخلفية في مجدول النظام وتحفظ `config` كي لا تحتاج جلسات التطبيق التالية إلى التفعيل مجددًا. تكرار الاستدعاء بالإعدادات نفسها بلا أثر؛ أما إعدادات مختلفة فتستبدل الجدولة.

**الوسيطات:** راجع حقول [`BackgroundUpdateConfig`](./config.md).

قد ترفض المنصة إعدادات غير صالحة. عمل WorkManager الدوري غير دقيق وله حد أدنى للفاصل؛ لا تتطلب هذه الواجهة `SCHEDULE_EXACT_ALARM` للفواصل المطلوبة القصيرة.

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip معرّف مهمة iOS
تسجّل إضافة iOS الحالية المعرّف الثابت `com.aoneahsan.nativeupdate.background`. أضفه إلى `BGTaskSchedulerPermittedIdentifiers` في التطبيق المضيف؛ لا يغير حقل `taskIdentifier` هذا المعرّف.
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

تلغي المهمة المسجلة. لاستئنافها، استدعِ `enableBackgroundUpdates(config)` بإعدادات كاملة.

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

استخدمها لزر «إيقاف تحديثات الخلفية» في إعدادات التطبيق أو مؤقتًا خلال الاختبارات الآلية.

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

تعيد معلومات عن المهمة المسجلة: آخر تشغيل، والتشغيل المجدول التالي، وعدد النجاحات والإخفاقات، وآخر خطأ. تفيد شاشة تشخيص تحديثات الخلفية.

**النتيجة:** [`BackgroundUpdateStatus`](#backgroundupdatestatus).

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| الحقل | النوع | الوصف |
|---|---|---|
| `enabled` | `boolean` | هل المهمة مسجلة حاليًا؟ |
| `lastCheckTime` | `number?` | وقت أحدث فحص بالمللي ثانية منذ Unix epoch، مهما كانت نتيجته. |
| `nextCheckTime` | `number?` | وقت الفحص *المجدول* التالي؛ قد يشغله النظام أبكر أو لاحقًا. |
| `lastUpdateTime` | `number?` | وقت آخر فحص وجد تحديثًا؛ لا يعني تطبيق حزمة. |
| `currentTaskId` | `string?` | معرّف مهمة النظام أثناء تشغيلها فقط. |
| `isRunning` | `boolean` | `true` إذا كان الفحص جاريًا. |
| `checkCount` | `number` | إجمالي فحوص الخلفية منذ أول تفعيل. |
| `failureCount` | `number` | إجمالي الفحوص الفاشلة. |
| `lastError` | `UpdateError?` | أحدث فشل إن وجد. |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

تغيّر فاصل مهمة الخلفية دون إعادة إرسال بقية الإعدادات. تعادل `enableBackgroundUpdates()` بالإعدادات نفسها مع `checkInterval` جديد.

**الوسيطات:**

| الوسيط | النوع | الوصف |
|---|---|---|
| `interval` | `number` | الفاصل المطلوب **بالمللي ثانية**، وقد يزيده النظام. |

تعيد التطبيقات الأصلية جدولة المهمة ولا تشترط تفعيلًا سابقًا.

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

تطلب فحص توفر فوريًا. على Android تضع مهمة WorkManager لمرة واحدة وتكتمل قبل انتهاء الفحص؛ راقب سجلات المهمة أو إشعارًا لاحقًا لمعرفة النتيجة. على iOS تنتظر الفحص وتعيد نتيجته. لا تعتبر اكتمال وعد Android دليلًا على انتهاء الفحص.

**النتيجة:** [`BackgroundCheckResult`](#backgroundcheckresult).

**الأخطاء:** `NETWORK_ERROR` و`NOT_CONFIGURED`.

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

لزر «افحص الآن» في الواجهة يحتاج نتيجة فورية على المنصتين، استدعِ `checkForUpdate()` مباشرة.

### `BackgroundCheckResult` {#backgroundcheckresult}

| الحقل | النوع | الوصف |
|---|---|---|
| `success` | `boolean` | `true` إذا انتهى الفحص دون خطأ. |
| `updatesFound` | `boolean` | `true` إذا أعاد أحد أنواع `updateTypes` المضبوطة تحديثًا. |
| `appUpdate` | `AppUpdateInfo?` | معلومات تحديث المتجر عندما تشمل الأنواع `APP_UPDATE`. |
| `liveUpdate` | `LatestVersion?` | معلومات Live Update عندما تشمل الأنواع `LIVE_UPDATE`. |
| `notificationSent` | `boolean` | `true` إذا نُشر إشعار نظام لهذا الفحص. |
| `error` | `UpdateError?` | الخطأ إذا كانت `success` بقيمة `false`. |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

تحدّث إعدادات الإشعارات دون إعادة تشغيل مهمة الخلفية. استخدمها عند تغيير المستخدم تفضيلاته في إعدادات التطبيق.

تفاصيل الحقول في [`NotificationPreferences`](./config.md#notificationpreferences).

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

تعيد حالة إذن الإشعارات الحالية، دون مطالبة المستخدم.

**النتيجة:** [`NotificationPermissionStatus`](#notificationpermissionstatus).

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| الحقل | النوع | الوصف |
|---|---|---|
| `granted` | `boolean` | `true` إذا منح المستخدم إذن الإشعارات. |
| `canRequest` | `boolean` | `true` إذا سمح النظام بعرض الطلب، و`false` بعد رفض دائم على Android أو بلوغ الحد على iOS. |
| `shouldShowRationale` | `boolean?` | على Android فقط؛ `true` إذا رفض المستخدم مرة دون اختيار «لا تسأل ثانية». اعرض تفسيرًا قبل إعادة الطلب. |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

تطلب إذن الإشعارات من المستخدم. على Android 13+ تظهر ورقة النظام لإذن `POST_NOTIFICATIONS`، وعلى الإصدارات الأقدم يكون الإذن ممنوحًا عند التثبيت وتعيد `true` دون طلب. على iOS تستدعي `UNUserNotificationCenter.requestAuthorization`.

**النتيجة:** `true` إذا مُنح الإذن، وإلا `false`.

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Degrade gracefully — disable notifications in the background config:
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning اشرح سبب طلب الإذن قبل تكراره
قد تؤثر المطالبة الفورية المتكررة بعد الرفض في تقييم التطبيق لدى المتجرين. افحص `shouldShowRationale` عبر `getNotificationPermissions()` واشرح سبب الحاجة إلى الإذن قبل استدعاء الدالة مجددًا.
:::

---

<div className="nu-author-card">
تم التحقق من مرجع الدوال مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-11</strong>. وثّقه فريق Native Update.
</div>
