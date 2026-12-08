---
sidebar_position: 3
title: تحديث التطبيق — الأنواع
description: مرجع أنواع TypeScript لواجهة تحديث التطبيق، بما يشمل AppUpdateInfo وOpenAppStoreOptions مع الحقول والأمثلة.
keywords: [AppUpdateInfo, OpenAppStoreOptions, Native Update, أنواع تحديث التطبيق]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# تحديث التطبيق — الأنواع

تحدد واجهتان في TypeScript أنواع واجهة تحديث التطبيق، وتُصدّران من جذر الحزمة:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

نتيجة [`getAppUpdateInfo()`](./methods.md#getappupdateinfo). معظم الحقول اختيارية لأن واجهات Play Core والبحث في iTunes لا تملؤها إلا في ظروف معينة.

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `updateAvailable` | `boolean` | نعم | `true` عند توفر إصدار ثنائي أحدث في المتجر. |
| `currentVersion` | `string` | نعم | إصدار الثنائي المثبت كما تعيده المنصة. |
| `availableVersion` | `string` | لا | يعيد Android **رمز** الإصدار المتاح في Play كسلسلة؛ ويعيد iOS سلسلة إصدار App Store إن توفرت. |
| `updatePriority` | `number` | لا | يعيد Android أولوية Play بين 0 و5. قد يعيد iOS القيمة 5 إذا كان الإصدار المثبت أدنى من `minimumVersion` المتداخلة؛ وإلا يغيب الحقل. راجع [الإعدادات](./config.md). |
| `immediateUpdateAllowed` | `boolean` | لا | على Android، `true` إذا سمحت قواعد الأولوية وعمر الإصدار بـ `performImmediateUpdate()`. تكون دائمًا `false` على iOS والويب. |
| `flexibleUpdateAllowed` | `boolean` | لا | على Android، `true` إذا سُمح بـ `startFlexibleUpdate()`. تكون دائمًا `false` على iOS والويب. |
| `clientVersionStalenessDays` | `number` | لا | عدد الأيام منذ أن كان إصدار المستخدم الأحدث؛ يصلح لرسالة تأخر النسخة. |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | لا | يُملأ أثناء التحديث المرن الجاري. |
| `bytesDownloaded` | `number` | لا | إجمالي البايتات المنزّلة للتحديث المرن الجاري. |
| `totalBytesToDownload` | `number` | لا | إجمالي بايتات التحديث المرن الجاري. |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### اختيار التدفق

اختر تجربة التحديث المناسبة بناءً على `AppUpdateInfo`:

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';                     // iOS / web fallback
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

---

## `OpenAppStoreOptions`

وسيط اختياري لـ [`openAppStore()`](./methods.md#openappstore) لتحديد صفحة المتجر المقصودة، مثل صفحة تطبيق شقيق. تختلف القيم الافتراضية والإعدادات بين المنصات؛ راجع [الإعدادات](./config.md).

| الحقل | النوع | مطلوب | الوصف |
|---|---|---|---|
| `appId` | `string` | لا | يتوقع iOS معرّف App Store الرقمي مثل `'1234567890'`، ويتوقع Android اسم حزمة Java مثل `'com.yourcompany.yourapp'`. |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

إذا احتاج Android وiOS معرّفين مختلفين، فمرر `appId` المناسب لكل منصة. يمكن لـ Android إغفال الحقل عند فتح صفحة التطبيق المثبت في Play. ويمكن لـ iOS استخدام `AppStoreId` من Info.plist أو استخراج المعرّف من `storeUrl.ios` المضبوط.

---

<div className="nu-author-card">
تحقق الفريق من تعريفات الأنواع مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-10</strong>. وثقها فريق Native Update.
</div>
