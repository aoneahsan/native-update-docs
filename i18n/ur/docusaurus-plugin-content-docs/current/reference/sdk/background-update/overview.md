---
sidebar_position: 1
title: "Background Update — تعارف"
description: "native-update کی Background Update API، Capacitor ایپ بند یا پس منظر میں ہونے پر بیٹری اور نیٹ ورک کی حالت دیکھ کر اپ ڈیٹس چیک کرتی ہے۔"
keywords: [native-update background update, capacitor background updates, WorkManager, BGTaskScheduler, silent updates, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — تعارف

**`native-update` کی Background Update API، Capacitor ایپ پس منظر میں ہونے یا بند ہونے پر اپ ڈیٹ کی دستیابی چیک کرتی ہے۔** Android پر `WorkManager` اور iOS پر `BGTaskScheduler` استعمال ہوتے ہیں؛ اپ ڈیٹ ملنے پر اختیاری اطلاع بھی دی جا سکتی ہے۔ یہ [Live Update](../live-update/overview.md) اور [App Update](../app-update/overview.md) کی جانچ کو نیٹ ورک، بیٹری اور نظام کی پابندیوں کے تابع طے شدہ کام میں جوڑتی ہے۔

مکمل حوالہ یہاں ہے:

- [Methods](./methods.md) — آٹھوں methods اور TypeScript signatures
- [ترتیب](./config.md) — `BackgroundUpdateConfig` اور `NotificationPreferences` کی ہر فیلڈ
- [Events](./events.md) — `backgroundUpdateProgress`، `backgroundUpdateNotification`

## Background Update کب استعمال کریں

| آپ کا مقصد | کیا موزوں ہے؟ | وضاحت |
|---|---|---|
| ایپ بند ہونے پر بھی مقررہ وقفے سے اپ ڈیٹس چیک کرنا | ✅ ہاں | `WorkManager` یا `BGTaskScheduler` کام کا وقت طے کرتا ہے۔ |
| ایپ کھلنے سے پہلے Wi-Fi پر اپ ڈیٹ چیک کرنا | صرف Android | Android پر `requireWifi: true` رکھیں؛ iOS یہ شرط نافذ نہیں کرتا۔ ڈاؤن لوڈ اور نفاذ پیش منظر میں کریں۔ |
| اپ ڈیٹ تیار ہونے پر native notification دینا | ✅ ہاں | `notificationPreferences` دیں؛ Android 13+ پر `POST_NOTIFICATIONS` اجازت مانگیں۔ |
| ہر 30 سیکنڈ بعد چیک کرنا | ❌ نہیں | Android پر مؤثر وقفہ کم از کم تقریباً 15 منٹ، iOS پر کئی گھنٹے ہو سکتا ہے۔ نظام فیصلہ کرتا ہے۔ |
| کسی مقررہ وقت تک اپ ڈیٹ پہنچنے کی ضمانت | ❌ نہیں | ایپ کھلنے پر [`checkForUpdate()`](../live-update/methods.md#checkforupdate) بھی کال کریں۔ |

## پلیٹ فارم کے لحاظ سے رویہ

| پہلو | Android | iOS | Web |
|---|---|---|---|
| بنیادی نظام | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | جاری کردہ web پلگ اِن میں scheduler نہیں؛ `scheduleBackgroundCheck()` مسترد ہوتی ہے |
| کم از کم مؤثر وقفہ | 15 منٹ | نظام طے کرتا ہے؛ مقررہ وقفے کی ضمانت نہیں | طے شدہ جانچ دستیاب نہیں |
| Wi-Fi کی شرط | `requireWifi: true` پر `NetworkType.UNMETERED` | موجودہ iOS scheduler، `requireWifi` نافذ نہیں کرتا | metering کی قابل اعتماد شناخت نہیں |
| بیٹری کی شرط | `requiresBatteryNotLow` | نظام موقع دیکھ کر چلاتا ہے | لاگو نہیں |
| ایپ کو Force stop کرنے کے بعد | نہیں؛ ایپ دوبارہ کھلنے تک Android طے شدہ کام روکتا ہے | نہیں؛ iOS زبردستی بند ایپ کے پس منظر tasks روکتا ہے | نہیں |
| notification کی اجازت | Android 13+ پر `POST_NOTIFICATIONS` | iOS notification permission | طے شدہ اطلاعات دستیاب نہیں |

یہ وقفے حتمی وعدے نہیں۔ دونوں نظام ضرورت کے مطابق background کام مؤخر کرتے ہیں۔ `checkInterval` کو درخواست سمجھیں، ضمانت نہیں۔

## پس منظر میں چیک کیا کرتا ہے

نظام task چلائے تو SDK یہ سلسلہ استعمال کرتا ہے:

```mermaid
flowchart TD
    A[سسٹم طے شدہ کام چلاتا ہے] --> B{نیٹ ورک ٹھیک ہے؟}
    B -- نہیں --> Z[چھوڑ کر دوبارہ شیڈول]
    B -- ہاں --> C{بیٹری ٹھیک ہے؟}
    C -- نہیں --> Z
    C -- ہاں --> D[دستیاب اپ ڈیٹس کی جانچ<br/>updateTypes کے مطابق]
    D --> E{اپ ڈیٹ ملی؟}
    E -- نہیں --> F[lastCheckTime درج کر کے ختم]
    E -- ہاں --> G[پس منظر کی جانچ کا نتیجہ<br/>اور فعال ہو تو اطلاع]
    G --> H[ایپ طے کرتی ہے کہ کھلی حالت میں<br/>کب ڈاؤن لوڈ اور لاگو کرنا ہے]
```

- **`requireWifi`** Android پر `NetworkType.UNMETERED` بنتا ہے۔ موجودہ iOS scheduler اسے نافذ نہیں کرتا۔
- **`minimumBatteryLevel`** config میں قبول ہوتا ہے، مگر موجودہ native workers اسے نافذ نہیں کرتے۔
- **`respectBatteryOptimization`** Android WorkManager کی `requiresBatteryNotLow` شرط چلاتا ہے۔ `false` پر یہ شرط ہٹتی ہے؛ اس API سے battery-optimization exemption کی اجازت نہیں مانگی جاتی۔

## ہر flow کی بنیادی ضرورتیں

1. ایپ شروع ہونے پر **`enableBackgroundUpdates()` کال کریں۔** SDK ترتیب محفوظ رکھتا ہے؛ ہر `appId` کے لیے ایک بار کافی ہے۔
2. **وقفے سے متعلق حقیقت پسندانہ توقع رکھیں۔** `checkInterval` ملی سیکنڈ میں ہے۔ `checkInterval: 900_000` (15 منٹ) کے باوجود Android بعد میں اور iOS کئی گھنٹے بعد کام چلا سکتا ہے۔
3. **foreground میں متبادل چیک رکھیں۔** ایپ کھلنے یا resume ہونے پر [`checkForUpdate()`](../live-update/methods.md#checkforupdate) کال کریں، پھر مناسب وقت پر ڈاؤن لوڈ اور نفاذ کریں۔
4. **notifications کی اجازت سنبھالیں۔** [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) کال کریں؛ انکار ہو تو ایپ کا کام جاری رہے۔

## نمونہ ترتیب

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

## عام سوالات

### task کتنی بار چلتا ہے؟

کسی بھی پلیٹ فارم پر مقررہ وقفے کی ضمانت نہیں۔ Android پر Doze، بیٹری کی حالت، نیٹ ورک کی شرط اور ایپ کا استعمال WorkManager کو مؤخر کر سکتے ہیں۔ iOS موقع کے مطابق BGTaskScheduler کا وقت چنتا ہے اور کبھی کام بالکل نہیں چلاتا۔ `checkInterval` کو مطلوبہ وقفہ سمجھیں اور ایپ کھلنے پر دوبارہ جانچ کریں۔

### کیا ابھی background check چلا سکتے ہیں؟

جانچ کی درخواست کے لیے [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) کال کریں۔ Android پر یہ ایک مرتبہ چلنے والا WorkManager کام queue میں ڈالتا ہے اور نتیجہ آنے سے پہلے واپس آ جاتا ہے۔ iOS پر call جانچ مکمل ہونے کا انتظار کرتی ہے۔ دونوں پلیٹ فارمز پر فوری نتیجہ مانگنے والے ’’اپ ڈیٹس چیک کریں‘‘ بٹن کے لیے براہ راست [`checkForUpdate()`](../live-update/methods.md#checkforupdate) استعمال کریں۔

### کیا notification permission ضروری ہے؟

صرف تب، جب `notificationPreferences` دے کر native notifications چاہتے ہوں۔ چیک خود اس اجازت کے بغیر چلتا ہے۔ Android 13+ پر runtime میں `POST_NOTIFICATIONS` مانگیں؛ پرانے Android پر یہ install کے وقت ملتی ہے۔ iOS پر ہمیشہ runtime اجازت درکار ہے۔

### کیا پس منظر کے چیک سے بیٹری زیادہ خرچ ہوگی؟

دونوں نظام background tasks محدود کرتے ہیں۔ Android میں `requireWifi` سے unmetered رابطہ اور پہلے سے battery-not-low شرط لگ سکتی ہے۔ موجودہ native workers صرف دستیابی چیک کرتے ہیں؛ پس منظر میں بنڈل ڈاؤن لوڈ نہیں کرتے۔

### صارف ایپ زبردستی بند کر دے تو؟

iOS پر ایپ دوبارہ کھلنے تک پس منظر کی scheduling رکتی ہے۔ Android کا **Force stop** بھی ایپ دوبارہ کھلنے تک WorkManager کے طے شدہ کام روکتا ہے۔ حالیہ ایپس کی فہرست سے عام طور پر ہٹانا الگ عمل ہے اور ضروری نہیں کہ WorkManager روکے۔

### کیا اس task میں دوسرے کام بھی کر سکتے ہیں؟

اس API سے نہیں۔ task صرف `updateTypes` میں دی گئی اقسام کی اپ ڈیٹس چیک کرتا ہے۔ عام background کام کے لیے Capacitor کا background پلگ اِن استعمال کریں اور ضرورت ہو تو وہاں سے اپ ڈیٹ چیک کریں۔

---

<div className="nu-author-card">
Native Update ٹیم کے حوالہ صفحات۔ اصل تعریف پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> میں ہے۔ کوئی فرق نظر آئے؟ <a href="https://nativeupdate.aoneahsan.com/contact">ہمیں بتائیں</a>۔
</div>
