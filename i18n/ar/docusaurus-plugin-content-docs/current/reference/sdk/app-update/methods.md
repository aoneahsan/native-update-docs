---
sidebar_position: 2
title: تحديث التطبيق — الدوال
description: مرجع دوال تحديث التطبيق الخمس مع التوقيعات والوسيطات والأخطاء والأمثلة القابلة للتشغيل.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تحديث التطبيق — الدوال

جميع الدوال العامة لواجهة تحديث التطبيق. نُقلت التوقيعات حرفيًا من `src/definitions.ts` في مستودع الإضافة.

```typescript
import { NativeUpdate } from 'native-update';
```

تعيد كل دالة `Promise<T>` وترمي `UpdateError` محدد النوع عند الفشل. تظهر الرموز الأكثر صلة في قسم [الأخطاء الشائعة](#common-errors) أدناه.

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

دالة القراءة الوحيدة. تعيد توفر التحديث والتدفقات المسموحة له وتقدم التنزيل الذي يديره المتجر عندما يكون تحديث مرن جاريًا.

**النتيجة:** [`AppUpdateInfo`](./types#appupdateinfo) مع `updateAvailable` و`currentVersion` وحقول اختيارية بحسب المنصة. يعيد Android **رمز** إصدار Play في `availableVersion`، بينما يعيد iOS سلسلة إصدار من قائمة Apple.

**الأخطاء:** `NETWORK_ERROR` عند انقطاع الاتصال بنقطة البحث، أو `PLATFORM_NOT_SUPPORTED` مثل جهاز Android بلا Play Services.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

استدعِ الدالة عند التشغيل البارد أو عودة التطبيق إلى الواجهة إذا احتجت قرارًا بشأن الإصدار. تجنب مؤقت الفحص المتكرر.

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

تطلب تدفق التحديث الفوري من Google Play على Android إذا سمح به، وتفتح App Store عبر الجسر الأصلي على iOS. احفظ عمل المستخدم قبل بدء تدفق قد يقطع الشاشة الحالية.

ليست هذه دالة لتحديث ثنائي المتجر على الويب. افحص `immediateUpdateAllowed` على Android وتعامل مع خطأ المنصة عند عدم توفر التدفق.

**تناسب:** إصلاحات الأمان، وتغييرات عقد الخادم غير المتوافقة، وإصلاحات سلامة البيانات ذات الأولوية 5.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning احفظ العمل الجاري
قد يقطع التدفق الفوري الشاشة الحالية. احفظ التعديلات قبل بدئه وتعامل مع الإلغاء عندما يعود المستخدم.
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

تبدأ تدفق **التنزيل الخلفي** في Google Play. يوافق المستخدم على نافذة Play صغيرة، ثم يستمر التنزيل في الخلفية أثناء استخدام التطبيق. عند اكتماله، تصدر SDK حدث [`appUpdateReady`](./events#appupdateready)، وعندها تستدعي [`completeFlexibleUpdate()`](#completeflexibleupdate).

اشترك في [`appUpdateProgress`](./events#appupdateprogress) لعرض تقدم التنزيل.

يرفض جسر iOS الأصلي الدالة لأن تنزيلات App Store لا تستخدم تدفق Play المرن. يختلف سلوك الويب عن مسار المتجر الأصلي؛ فلا تستخدمها لتحديث ملفات موقع منشور.

**تناسب:** التحسينات وإصلاحات الأخطاء غير العاجلة ذات الأولوية 1–4.

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

تكمل التحديث المرن بتثبيت APK المنزّل وإعادة فتح التطبيق. لا تستدعها إلا بعد حدث [`appUpdateReady`](./events#appupdateready).

**الأخطاء:** `PLATFORM_NOT_SUPPORTED` على iOS والويب، و`UPDATE_NOT_AVAILABLE` إذا لم يُجهز تحديث مرن، و`INSTALL_ERROR` عند فشل التثبيت في المنصة.

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

تفتح صفحة المتجر على المنصات الأصلية. يستخدم Android اسم حزمة التطبيق المثبت افتراضيًا. يحتاج iOS معرّف App Store صالحًا من `options.appId` أو `storeUrl.ios` المضبوط أو `AppStoreId` في Info.plist. تختلف وظائف حقول [الإعدادات](./config) بحسب المنصة.

| الوسيط | النوع | مطلوب | الوصف |
|---|---|---|---|
| `options.appId` | `string` | لا | يتجاوز المعرّف المضبوط. يتوقع iOS معرّف App Store الرقمي، ويتوقع Android اسم حزمة Java. |

يفشل الاستدعاء على iOS إذا لم يتوفر معرّف App Store. يستطيع Android فتح صفحة التطبيق المثبت في Play بلا معرّف صريح.

```typescript
// Explicit iOS App Store ID, or Android package name:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

يفتح iOS رابط `itms-apps://` مع بديل HTTPS إلى App Store. ويفتح Android `market://details?id=<packageName>` مع بديل رابط Play على الويب. يستخدم تنفيذ الويب رابط التحديث المضبوط أو الأصل الحالي؛ فاستخدم في المتصفح رابط متجر مخصصًا لتطبيقك.

---

## الأخطاء الشائعة {#common-errors}

| الرمز | متى يظهر | الإجراء |
|---|---|---|
| `NETWORK_ERROR` | لا اتصال بنقطة البحث | احفظ آخر `AppUpdateInfo` مؤقتًا وأعد الفحص عند عودة التطبيق للواجهة. |
| `PLATFORM_NOT_SUPPORTED` | استدعاء `startFlexibleUpdate` أو `completeFlexibleUpdate` على iOS | افحص `Capacitor.getPlatform()` واستخدم `openAppStore()` لتثبيت iOS. |
| `UPDATE_NOT_AVAILABLE` | طلب الإكمال أو التحديث الفوري قبل توفر تنزيل | اربط القرار بنتيجة `getAppUpdateInfo()` وحدث `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | بدء تدفق ثانٍ قبل اكتمال الأول | افحص `info.installStatus` وانتظر `INSTALLED` أو `FAILED`. |
| `UPDATE_CANCELLED` | رفض المستخدم نافذة Play | اعرض شريطًا غير حاجز واحترم قراره في هذه الجلسة. |
| `INSTALL_ERROR` | فشل تثبيت Play | سجله في المراقبة وأعد المحاولة بعد مهلة قصيرة أو افتح `openAppStore()`. |
| `INVALID_CONFIG` | استدعاء `openAppStore()` بلا معرّف | اضبط `appStoreId` و`packageName` في [الإعدادات](./config). |

القائمة الكاملة في [مرجع رموز الأخطاء](../security/error-codes).

---

<div className="nu-author-card">
تحقق الفريق من مرجع الدوال مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثقه فريق Native Update.
</div>
