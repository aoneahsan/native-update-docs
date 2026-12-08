---
sidebar_position: 2
title: تحديث التطبيق — الدوال
description: مرجع دوال تحديث التطبيق الخمس مع التوقيعات والوسيطات والأخطاء والأمثلة القابلة للتشغيل.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-12-03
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

**النتيجة:** [`AppUpdateInfo`](./types.md#appupdateinfo) مع `updateAvailable` و`currentVersion` وحقول اختيارية بحسب المنصة. يعيد Android **رمز** إصدار Play في `availableVersion`، بينما يعيد iOS سلسلة إصدار من قائمة Apple.

**الأخطاء:** `UPDATE_CHECK_FAILED` عند فشل البحث في Google Play أو App Store. إذا لم يتوفر تحديث عبر Play على Android، تُعاد القيمة `updateAvailable: false`.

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

تبدأ تدفق **التنزيل الخلفي** في Google Play. يوافق المستخدم على نافذة Play صغيرة، ثم يستمر التنزيل في الخلفية أثناء استخدام التطبيق. عند اكتماله، تصدر SDK حدث [`appUpdateReady`](./events.md#appupdateready)، وعندها تستدعي [`completeFlexibleUpdate()`](#completeflexibleupdate).

اشترك في [`appUpdateProgress`](./events.md#appupdateprogress) لعرض تقدم التنزيل.

يرفض جسر iOS الأصلي الدالة لأن تنزيلات App Store لا تستخدم تدفق Play المرن. يختلف سلوك الويب عن مسار المتجر الأصلي؛ فلا تستخدمها لتحديث ملفات موقع منشور.

**تناسب:** التحسينات وإصلاحات الأخطاء غير العاجلة ذات الأولوية 1–4.

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

تكمل التحديث المرن بتثبيت APK المنزّل وإعادة فتح التطبيق. لا تستدعها إلا بعد حدث [`appUpdateReady`](./events.md#appupdateready).

**الأخطاء:** `PLATFORM_NOT_SUPPORTED` على iOS والويب، و`UPDATE_NOT_AVAILABLE` إذا لم يكتمل تنزيل تحديث مرن، و`UPDATE_FAILED` إذا عجز Google Play عن إتمام التثبيت.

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

تفتح صفحة المتجر على المنصات الأصلية. يستخدم Android اسم حزمة التطبيق المثبت افتراضيًا. يحتاج iOS معرّف App Store صالحًا من `options.appId` أو `storeUrl.ios` المضبوط أو `AppStoreId` في Info.plist. تختلف وظائف حقول [الإعدادات](./config.md) بحسب المنصة.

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
| `UPDATE_CHECK_FAILED` | فشل الاستعلام من Play أو App Store | أعِد المحاولة عند عودة التطبيق إلى الواجهة، وأبقِ نسخته الحالية قابلة للاستخدام. |
| `UPDATE_NOT_ALLOWED` | لا يسمح Play بنوع التحديث الفوري أو المرن المطلوب | افحص العلم المقابل في `getAppUpdateInfo()` قبل بدء التحديث. |
| `UPDATE_NOT_AVAILABLE` | استُدعيت `completeFlexibleUpdate()` قبل اكتمال التنزيل في Play | انتظر حدث `appUpdateReady`. |
| `UPDATE_FAILED` | تعذّر بدء تحديث Play أو إتمامه | سجّل الخطأ وأتِح للمستخدم فتح صفحة المتجر عبر `openAppStore()`. |
| `PLATFORM_NOT_SUPPORTED` | استدعاء `startFlexibleUpdate()` أو `completeFlexibleUpdate()` على iOS | استخدم `openAppStore()` لتثبيت تحديث iOS. |
| `APP_ID_REQUIRED` | محاولة فتح App Store على iOS بلا معرّف للتطبيق | اضبط `appStoreId` في [الإعدادات](./config.md). |
| `OPEN_STORE_FAILED` | عجز الجهاز عن فتح صفحة التطبيق في المتجر | اعرض رابط المتجر بديلًا. |

يسرد [مرجع رموز الأخطاء](../security/error-codes.md) تعداد SDK العام. وقد تستخدم أخطاء الجسر الأصلي أيضًا الرموز الواردة في هذا الجدول.

---

<div className="nu-author-card">
تحقق الفريق من مرجع الدوال مقابل الجسر الأصلي و<code>src/definitions.ts</code> بتاريخ <strong>3 ديسمبر 2026</strong>. وثقه فريق Native Update.
</div>
