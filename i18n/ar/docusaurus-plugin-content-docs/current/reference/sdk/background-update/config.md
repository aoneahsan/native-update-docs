---
sidebar_position: 3
title: تحديث الخلفية — الإعدادات
description: مرجع حقول BackgroundUpdateConfig وNotificationPreferences لفحوص التوفر المجدولة والإشعارات.
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# تحديث الخلفية — الإعدادات

`BackgroundUpdateConfig` هو كائن الإعدادات الممرر إلى [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). يتحكم `NotificationPreferences` في الإشعارات عند العثور على تحديث خلال فحص الخلفية.

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### النوع الكامل

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### مرجع الحقول

#### `enabled`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | **نعم** |
| الافتراضي | — |

مفتاح التفعيل. اضبط `false` لتسجيل الإعدادات دون تشغيل المهمة، مثل إطلاق فحوص الخلفية تدريجيًا لمجموعة مستخدمين عبر علم ميزة.

---

#### `checkInterval`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | **نعم** |
| الافتراضي | — |

الفاصل المطلوب بين الفحوص. تعتبره المنصتان هدفًا؛ يحدد النظام الوتيرة الفعلية. قيم مقترحة:

| الاستخدام | الفاصل |
|---|---|
| فحص أكثر تكرارًا | `3_600_000` (ساعة) |
| معظم التطبيقات | `21_600_000` (6 ساعات) |
| فحص أقل تكرارًا | `86_400_000` (24 ساعة) |

يرفع Android الفواصل الأقل من 15 دقيقة بصمت إلى الحد الأدنى لـWorkManager؛ وقد يمدد iOS أي فاصل.

---

#### `updateTypes`

| | |
|---|---|
| النوع | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| مطلوب | **نعم** |
| الافتراضي | — |

واجهات التحديث التي تفحصها المهمة؛ يلزم عنصر واحد على الأقل.

---

#### `autoInstall`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

الحقل موجود في النوع، لكن مهام Android وiOS الحالية **تفحص التوفر فقط**؛ لا تنزّل حزمة Live Update أو تجهزها حتى مع `true`. يجب أن ينزّل تطبيقك الحزمة ويطبقها في الواجهة بعد النتيجة. ولا تثبّت تحديثات المتجر تلقائيًا أيًا كانت القيمة، لأن Play يتطلب واجهة أمامية قبل التطبيق.

---

#### `notificationPreferences`

| | |
|---|---|
| النوع | [`NotificationPreferences`](#notificationpreferences) |
| مطلوب | لا |
| الافتراضي | `undefined`؛ بلا إشعارات |

عند ضبطه، يستطيع SDK نشر إشعار نظام عند العثور على تحديث. لا ينزّل فحص الخلفية التحديث أو يثبّته. راجع [تفاصيل الحقول](#notificationpreferences).

---

#### `respectBatteryOptimization`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

لـAndroid فقط. يضيف `true` قيد `requiresBatteryNotLow` في WorkManager؛ يزيله `false`. يظل WorkManager مسؤولًا عن موعد التشغيل، ولا تطلب هذه الواجهة إذن استثناء من تحسين البطارية.

---

#### `allowMeteredConnection`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

يوجد الحقل في النوع، لكن عامل Android الحالي يحدد قيد الشبكة بحسب `requireWifi`؛ لا يغيره `allowMeteredConnection`. اضبط `requireWifi: true` للفحص على اتصال غير محدود. مع `false` قد يستخدم الفحص البيانات الخلوية. لا ينزّل العامل حزمًا.

---

#### `minimumBatteryLevel`

| | |
|---|---|
| النوع | `number` من 0 إلى 100 |
| مطلوب | لا |
| الافتراضي | `20` في الإعدادات الأصلية |

تُقبل القيمة في إعدادات المنصة، لكن مهام Android وiOS الحالية لا تقارن نسبة البطارية بها. يستخدم Android قيد `requiresBatteryNotLow` عندما تكون `respectBatteryOptimization` مفعلة.

---

#### `requireWifi`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

يشترط اتصالًا غير محدود لفحص Android. يقابل `true` `NetworkType.UNMETERED`، و`false` `NetworkType.CONNECTED`. لا يفرض مجدول iOS الحالي هذا الإعداد. القيد للفحص لا لتنزيل الحزم.

---

#### `maxRetries`

| | |
|---|---|
| النوع | `number` |
| مطلوب | لا |
| الافتراضي | `3` |

مقبول في النوع لكنه غير مستخدم في المجدولات الأصلية الحالية. لـWorkManager سياسة إعادة محاولة أسية ثابتة، ويعيد iOS الجدولة عبر BGTaskScheduler.

---

#### `retryDelay`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | لا |
| الافتراضي | `5_000`، أي 5 ثوانٍ، في الإعدادات الأصلية |

مقبول في النوع لكنه غير مستخدم في المجدولات الحالية. لا يغيّره تعديل سياسة WorkManager الثابتة أو توقيت BGTaskScheduler.

---

#### `taskIdentifier`

| | |
|---|---|
| النوع | `string` |
| مطلوب | لا |
| الافتراضي | يستخدم iOS `com.aoneahsan.nativeupdate.background`، ولـAndroid اسم عمل ثابت |

يُقبل الحقل لكنه لا يحدد اسم المهمة الأصلية في SDK الحالي. أضف معرّف الإضافة الثابت `com.aoneahsan.nativeupdate.background` إلى `BGTaskSchedulerPermittedIdentifiers` في `Info.plist` للتطبيق المضيف.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| العضو | القيمة المنقولة | السلوك |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | تستدعي المهمة `getAppUpdateInfo()` فقط. |
| `LIVE_UPDATE` | `'live_update'` | تفحص المهمة توفر Live Update. |
| `BOTH` | `'both'` | تفحص تحديث التطبيق ثم Live Update. |

مرّر القيم في مصفوفة. `[BackgroundUpdateType.BOTH]` اختصار لـ`[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]`.

---

## `NotificationPreferences` {#notificationpreferences}

تضبط إشعار النظام الذي تنشره فحوص الخلفية. مرّرها في `BackgroundUpdateConfig.notificationPreferences` أو حدثها لاحقًا عبر [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

### النوع الكامل

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### مرجع الحقول

| الحقل | النوع | الافتراضي | الوصف |
|---|---|---|---|
| `title` | `string` | `'Update available'` | عنوان الإشعار؛ ترجمه عبر نظام اللغات في تطبيقك. |
| `description` | `string` | `'A new version is ready.'` | متن الإشعار. |
| `iconName` | `string` | افتراضي المنصة | لـAndroid فقط؛ اسم مورد drawable مثل `'ic_notification'`. يستخدم iOS أيقونة التطبيق. |
| `soundEnabled` | `boolean` | `false` | تشغيل صوت الإشعار؛ الافتراضي معطل لتجنب مقاطعة الوسائط. |
| `vibrationEnabled` | `boolean` | `false` | لـAndroid فقط؛ تشغيل الاهتزاز. |
| `showActions` | `boolean` | `true` | عرض أزرار «حدّث الآن» و«لاحقًا» و«تجاهل». |
| `actionLabels` | `object` | تسميات إنجليزية | تسميات مخصصة لكل إجراء؛ مرّر الثلاثة لتعريب كامل. |
| `channelId` | `string` | `'native-update'` | معرّف قناة إشعارات Android؛ ينشئها SDK عند أول إشعار. |
| `channelName` | `string` | `'App updates'` | اسم قناة Android في إعدادات النظام. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | أهمية قناة Android؛ يتبع iOS إعدادات النظام. |

---

## `NotificationPriority` {#notificationpriority}

| العضو | القيمة المنقولة | أهمية Android | السلوك |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | صامت، بلا شارة، مخفي من شاشة القفل. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | صامت، شارة في لوحة الإشعارات، دون تنبيه عائم. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | صوت عادي وتنبيه عائم قصير. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | تنبيه عائم مع صوت واهتزاز. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (الحد الأقصى) | مثل HIGH على Android؛ أزيل `IMPORTANCE_MAX` في Android 8+. |

لا يتيح iOS أولوية على مستوى القناة؛ تتبع إشعاراته إعدادات النظام التي اختارها المستخدم.

---

## إعدادات موصى بها للإنتاج

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
تم التحقق من مرجع الإعدادات مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-11</strong>. وثّقه فريق Native Update.
</div>
