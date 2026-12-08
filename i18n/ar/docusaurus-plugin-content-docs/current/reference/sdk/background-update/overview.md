---
sidebar_position: 1
title: تحديث الخلفية — نظرة عامة
description: تفحص واجهة تحديث الخلفية توفر التحديثات وفق جدول عندما يكون تطبيق Capacitor مغلقًا، مع إشعارات اختيارية.
keywords: [native-update background update, capacitor background updates, WorkManager, BGTaskScheduler, silent updates, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# تحديث الخلفية — نظرة عامة

**تفحص واجهة Background Update في `native-update` توفر التحديثات بينما يكون تطبيق Capacitor في الخلفية أو مغلقًا، باستخدام `WorkManager` على Android و`BGTaskScheduler` على iOS، مع إشعارات اختيارية عند العثور على تحديث.** تجمع [Live Update](../live-update/overview.md) و[App Update](../app-update/overview.md) في مهمة مجدولة تخضع للشبكة والبطارية وقيود نظام التشغيل.

هذه الصفحة لفهم المسار. راجع المراجع التفصيلية:

- [الدوال](./methods.md): الدوال الثماني وتوقيعات TypeScript.
- [الإعدادات](./config.md): حقول `BackgroundUpdateConfig` و`NotificationPreferences`.
- [الأحداث](./events.md): `backgroundUpdateProgress` و`backgroundUpdateNotification`.

## متى تستخدم تحديث الخلفية

| ما تريد فعله | هل يناسبه؟ | ملاحظات |
|---|---|---|
| فحص التحديثات دوريًا حتى عند إغلاق التطبيق | ✅ نعم | يتولى WorkManager أوBGTaskScheduler الجدولة. |
| الفحص عبر Wi-Fi قبل فتح التطبيق | Android فقط | اضبط `requireWifi: true` على Android؛ لا يفرض iOS هذا الإعداد. نفّذ التنزيل والتطبيق في الواجهة. |
| إشعار أصلي عند توفر تحديث | ✅ نعم | اضبط `notificationPreferences` واطلب `POST_NOTIFICATIONS` على Android 13 وما بعده. |
| الفحص كل 30 ثانية | ❌ لا | تجمع المنصتان المهام؛ الحد الأدنى الفعلي نحو 15 دقيقة على Android وقد يبلغ ساعات على iOS، ويقرر النظام التوقيت. |
| ضمان وصول تحديث في وقت محدد | ❌ لا | الجدولة أفضل جهد. استخدم [`checkForUpdate()`](../live-update/methods.md#checkforupdate) عند فتح التطبيق أيضًا. |

## سلوك المنصات

| الجانب | Android | iOS | الويب |
|---|---|---|---|
| آلية النظام | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | لا توجد جدولة في إضافة الويب؛ ترفض `scheduleBackgroundCheck()` |
| الحد الأدنى الفعلي للفاصل | 15 دقيقة | يقرره النظام دون وتيرة مضمونة | الفحص المجدول غير مدعوم |
| شرط Wi-Fi | `NetworkType.UNMETERED` عند `requireWifi: true` | لا يفرض المجدول الحالي `requireWifi` | لا يمكن رصد نوع اتصال البيانات بثقة |
| شرط البطارية | قيد `requiresBatteryNotLow` | يجدول النظام خلال فرص مناسبة | غير منطبق |
| العمل بعد إيقاف التطبيق قسرًا | لا؛ يتوقف العمل حتى يُفتح التطبيق مجددًا | لا؛ يوقف iOS مهام التطبيقات المنهاة قسرًا | لا |
| إذن الإشعارات | `POST_NOTIFICATIONS` على Android 13+ | إذن iOS مطلوب | الإشعارات المجدولة غير مدعومة |

الأرقام تقريبية لا وعود؛ تقلل المنصتان عمل الخلفية عند تقييد الجهاز. اعتبر `checkInterval` طلب جدولة لا ضمانًا.

## ما يفعله فحص الخلفية

عندما يشغّل النظام المهمة، ينفذ SDK التسلسل التالي:

```mermaid
flowchart TD
    A[OS fires scheduled task] --> B{Network OK?}
    B -- No --> Z[Skip — re-schedule]
    B -- Yes --> C{Battery OK?}
    C -- No --> Z
    C -- Yes --> D[Check available updates<br/>per updateTypes]
    D --> E{Update found?}
    E -- No --> F[Update lastCheckTime, exit]
    E -- Yes --> G[Emit background update result<br/>and notification if configured]
    G --> H[App decides when to download<br/>and apply in the foreground]
```

معنى قيود النظام:

- **`requireWifi`:** يحول إلى `NetworkType.UNMETERED` على Android؛ لا يفرضه مجدول iOS الحالي.
- **`minimumBatteryLevel`:** يُقبل في الإعدادات لكن المهام الأصلية الحالية لا تفرضه.
- **`respectBatteryOptimization`:** يتحكم حاليًا في قيد `requiresBatteryNotLow` على Android. إعداده `false` يزيل القيد؛ لا تطلب هذه الواجهة استثناءً من تحسين البطارية.

## ما يحتاجه كل مسار تحديث خلفية

1. **استدعاء `enableBackgroundUpdates()` عند بدء التطبيق.** يحفظ SDK الإعدادات؛ يكفي استدعاؤه مرة لكل `appId`.
2. **توقعات واقعية للفاصل.** يُقاس `checkInterval` بالمللي ثانية. حتى عند `900_000`، أي 15 دقيقة، قد يتأخر Android وقد ينتظر iOS ساعات.
3. **فحص في الواجهة عند العودة.** استدعِ [`checkForUpdate()`](../live-update/methods.md#checkforupdate) عند الفتح أو الاستئناف، ثم نزّل وطبّق صراحة عند ملاءمة الوقت. يغطي ذلك الأجهزة التي تأخرت مهامها.
4. **معالجة إذن الإشعارات.** استدعِ [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) قبل الاعتماد على الإشعارات، وتعامل مع رفض الإذن.

## مثال للربط

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## أسئلة شائعة

### ما وتيرة تشغيل مهمة الخلفية فعليًا؟

لا تضمن أي منصة فاصلًا ثابتًا. قد يؤخر Android مهام WorkManager بسبب Doze والبطارية والشبكة واستخدام التطبيق. يختار iOS فرص BGTaskScheduler وقد يتخطى تشغيلًا كاملًا. عامل `checkInterval` كطلب جدولة وافحص مجددًا عند فتح التطبيق.

### هل يمكن تشغيل فحص خلفية فورًا؟

استدعِ [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck). على Android يضع مهمة WorkManager لمرة واحدة ويعود قبل معرفة النتيجة؛ وعلى iOS ينتظر انتهاء الفحص. لزر «التحقق من التحديثات» الذي يحتاج نتيجة فورية على المنصتين، استدعِ [`checkForUpdate()`](../live-update/methods.md#checkforupdate) مباشرة.

### هل أحتاج إذن الإشعارات؟

فقط إذا ضبطت `notificationPreferences` وأردت إشعارات أصلية؛ يعمل الفحص بدونه. على Android 13+ اطلب `POST_NOTIFICATIONS` وقت التشغيل، وتُمنح الأذونات على الإصدارات الأقدم عند التثبيت. يطلب iOS الإذن دائمًا وقت التشغيل.

### هل تستهلك تحديثات الخلفية البطارية؟

تقيد المنصتان مهام الخلفية. يستطيع Android اشتراط شبكة غير مقيدة عبر `requireWifi` ويستخدم قيد البطارية غير المنخفضة افتراضيًا. تفحص المهام الأصلية الحالية التوفر فقط ولا تنزّل الحزم في الخلفية.

### ماذا يحدث إذا أغلق المستخدم التطبيق قسرًا؟

على iOS تتوقف الجدولة حتى يفتح المستخدم التطبيق ثانية. كما يمنع إجراء **Force stop** في Android مهام WorkManager حتى يُفتح التطبيق. إزالة التطبيق العادية من قائمة التطبيقات الأخيرة إجراء مختلف ولا توقف WorkManager بالضرورة.

### هل أستطيع أداء عمل آخر في مهمة الخلفية هذه؟

لا عبر هذه الواجهة. مهمة الإضافة مخصصة لفحص أنواع التحديث في `updateTypes`. للعمل العام في الخلفية، استخدم إضافة Capacitor مناسبة مثل `@capacitor/background-task` أو`@capacitor-community/background-fetch` واستدعِ فحص التحديثات منها.

---

<div className="nu-author-card">
وثّق فريق Native Update هذه الصفحات اعتمادًا على <code>src/definitions.ts</code> في مستودع الإضافة. هل وجدت اختلافًا؟ <a href="https://nativeupdate.aoneahsan.com/contact">أخبرنا</a>.
</div>
