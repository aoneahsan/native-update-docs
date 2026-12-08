---
sidebar_position: 3
title: 'پس منظر میں اپ ڈیٹ — ترتیب'
description: 'BackgroundUpdateConfig اور NotificationPreferences کی ہر فیلڈ کی وضاحت، طے شدہ دستیابی کی جانچ اور اطلاع کے اختیارات۔'
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# پس منظر میں اپ ڈیٹ — ترتیب

`BackgroundUpdateConfig` وہ ترتیب ہے جو [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates) کو دی جاتی ہے۔ `NotificationPreferences` اس اطلاع کو کنٹرول کرتا ہے جو پس منظر کی جانچ میں اپ ڈیٹ ملنے پر دکھائی جا سکتی ہے۔

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### مکمل قسم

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

### فیلڈز کی تفصیل

#### `enabled`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | **ہاں** |
| پہلے سے طے شدہ | — |

مرکزی سوئچ۔ `false` رکھنے سے ترتیب رجسٹر ہو جاتی ہے لیکن کام بند رہتا ہے۔ فیچر فلیگ کے ذریعے کچھ صارفین کے لیے پس منظر کی جانچ مرحلہ وار شروع کرنے میں یہ مفید ہے۔

---

#### `checkInterval`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | **ہاں** |
| پہلے سے طے شدہ | — |

دو جانچوں کے درمیان مطلوبہ وقفہ۔ دونوں پلیٹ فارم اسے ہدف سمجھتے ہیں؛ اصل وقت آپریٹنگ سسٹم طے کرتا ہے۔ تجویز کردہ قدریں:

| استعمال | وقفہ |
|---|---|
| زیادہ کثرت سے جانچ | `3_600_000` (1 گھنٹہ) |
| زیادہ تر ایپس | `21_600_000` (6 گھنٹے) |
| کم کثرت سے جانچ | `86_400_000` (24 گھنٹے) |

Android پر 15 منٹ سے کم وقفہ خاموشی سے بڑھا دیا جاتا ہے، کیونکہ WorkManager کی یہی کم از کم حد ہے۔ iOS کسی بھی وقفے کو مزید بڑھا سکتا ہے۔

---

#### `updateTypes`

| | |
|---|---|
| قسم | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| لازمی | **ہاں** |
| پہلے سے طے شدہ | — |

پس منظر کے کام میں کن اقسام کی اپ ڈیٹ دیکھی جائیں۔ کم از کم ایک اندراج ضروری ہے۔

---

#### `autoInstall`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

یہ اختیار ترتیب میں موجود ہے، لیکن موجودہ Android اور iOS پس منظر کے ورکر صرف اپ ڈیٹ کی دستیابی دیکھتے ہیں۔ `autoInstall` کی قدر `true` ہونے پر بھی وہ Live Update بنڈل ڈاؤن لوڈ یا تیار نہیں کرتے۔ نتیجہ ملنے کے بعد آپ کی ایپ کو اپنے پیش منظر کے اپ ڈیٹ عمل میں بنڈل ڈاؤن لوڈ اور لاگو کرنا ہوگا۔

اس فلیگ کی کوئی بھی قدر ہو، ایپ اسٹور کی اپ ڈیٹس (Android کی in-app updates) خودکار طور پر نصب **نہیں** ہوتیں؛ Play انہیں لاگو کرنے سے پہلے پیش منظر میں صارف کو عمل دکھانے کا تقاضا کرتا ہے۔

---

#### `notificationPreferences`

| | |
|---|---|
| قسم | [`NotificationPreferences`](#notificationpreferences) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `undefined` (اطلاعات نہیں) |

یہ ترتیب موجود ہو تو اپ ڈیٹ ملنے پر SDK سسٹم اطلاع دکھا سکتا ہے۔ پس منظر کی جانچ اپ ڈیٹ ڈاؤن لوڈ یا نصب نہیں کرتی۔ [نیچے فیلڈز کی تفصیل](#notificationpreferences) دیکھیں۔

---

#### `respectBatteryOptimization`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

صرف Android پر۔ `true` ہونے پر پلگ اِن WorkManager کی `requiresBatteryNotLow` شرط لگاتا ہے۔ `false` ہونے پر یہ شرط ہٹا دی جاتی ہے۔ کام کب چلے گا، اس پر WorkManager کا اختیار برقرار رہتا ہے؛ یہ API بیٹری بچت کی پابندی سے استثنا نہیں مانگتی۔

---

#### `allowMeteredConnection`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

یہ فیلڈ ترتیب میں موجود ہے، لیکن موجودہ Android ورکر نیٹ ورک کی شرط `requireWifi` سے چنتا ہے؛ `allowMeteredConnection` اسے نہیں بدلتا۔ بغیر میٹر والے کنکشن پر جانچ کے لیے `requireWifi: true` رکھیں۔ `requireWifi: false` پر موبائل ڈیٹا سے بھی جانچ ہو سکتی ہے۔ ورکر بنڈل ڈاؤن لوڈ نہیں کرتا۔

---

#### `minimumBatteryLevel`

| | |
|---|---|
| قسم | `number` (0–100) |
| لازمی | نہیں |
| پہلے سے طے شدہ | مقامی ترتیب میں `20` |

مقامی ترتیب یہ قدر قبول کرتی ہے، لیکن موجودہ Android اور iOS پس منظر کے ورکر بیٹری کی فیصد کو اس سے نہیں ملاتے۔ `respectBatteryOptimization` کی قدر `true` ہو تو Android، WorkManager کی `requiresBatteryNotLow` شرط استعمال کرتا ہے۔

---

#### `requireWifi`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

Android پر جانچ کے لیے بغیر میٹر والا کنکشن ضروری بناتا ہے۔ یہ `NetworkType.UNMETERED` سے مطابقت رکھتا ہے؛ `false` کی صورت میں `NetworkType.CONNECTED` استعمال ہوتا ہے۔ موجودہ iOS شیڈولر اس اختیار کو نافذ نہیں کرتا۔ یہ دستیابی کی جانچ کی شرط ہے، بنڈل ڈاؤن لوڈ کی نہیں۔

---

#### `maxRetries`

| | |
|---|---|
| قسم | `number` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `3` |

ترتیب یہ فیلڈ قبول کرتی ہے، لیکن موجودہ مقامی شیڈولر اسے استعمال نہیں کرتے۔ Android WorkManager کی اپنی مقررہ exponential retry پالیسی ہے؛ iOS، BGTaskScheduler کے مطابق دوبارہ وقت مقرر کرتا ہے۔

---

#### `retryDelay`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | نہیں |
| پہلے سے طے شدہ | مقامی ترتیب میں `5_000` (5 سیکنڈ) |

ترتیب یہ فیلڈ قبول کرتی ہے، لیکن موجودہ مقامی شیڈولر اسے استعمال نہیں کرتے۔ اسے بدلنے سے Android WorkManager کی مقررہ retry پالیسی یا iOS BGTaskScheduler کا وقت نہیں بدلتا۔

---

#### `taskIdentifier`

| | |
|---|---|
| قسم | `string` |
| لازمی | نہیں |
| پہلے سے طے شدہ | iOS پر `com.aoneahsan.nativeupdate.background`؛ Android پر اپنا مقررہ work name |

یہ فیلڈ قبول ہوتی ہے مگر موجودہ SDK میں مقامی کام کا نام چننے کے لیے استعمال نہیں ہوتی۔ iOS پر میزبان ایپ کی `Info.plist` میں پلگ اِن کا مقررہ شناخت کنندہ `com.aoneahsan.nativeupdate.background`، `BGTaskSchedulerPermittedIdentifiers` میں شامل کریں۔

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| رکن | منتقل ہونے والی قدر | عمل |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | پس منظر کا کام صرف `getAppUpdateInfo()` چلاتا ہے۔ |
| `LIVE_UPDATE` | `'live_update'` | پس منظر کا کام Live Update کی دستیابی دیکھتا ہے۔ |
| `BOTH` | `'both'` | دونوں؛ پہلے ایپ اپ ڈیٹ، پھر Live Update۔ |

اسے array کی صورت میں دیں۔ `[BackgroundUpdateType.BOTH]`، `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]` کی مختصر صورت ہے۔

---

## `NotificationPreferences` {#notificationpreferences}

پس منظر کی جانچ سے دکھائی جانے والی سسٹم اطلاع کی ترتیب۔ اسے `BackgroundUpdateConfig.notificationPreferences` میں دیں، یا بعد میں [`setNotificationPreferences()`](./methods.md#setnotificationpreferences) سے بدلیں۔

### مکمل قسم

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

### فیلڈز کی تفصیل

| فیلڈ | قسم | پہلے سے طے شدہ | وضاحت |
|---|---|---|---|
| `title` | `string` | `'Update available'` | اطلاع کا عنوان؛ اپنی i18n تہہ میں ترجمہ کریں۔ |
| `description` | `string` | `'A new version is ready.'` | اطلاع کا متن۔ |
| `iconName` | `string` | پلیٹ فارم کا پہلے سے طے شدہ | صرف Android؛ drawable وسیلے کا نام (`'ic_notification'`)۔ iOS آپ کی ایپ کا آئیکن استعمال کرتا ہے۔ |
| `soundEnabled` | `boolean` | `false` | اطلاع کی آواز چلانی ہے یا نہیں۔ پہلے سے بند ہے تاکہ اپ ڈیٹ کی اطلاع میڈیا پلے بیک میں خلل نہ ڈالے۔ |
| `vibrationEnabled` | `boolean` | `false` | صرف Android؛ فون کو لرزانا ہے یا نہیں۔ |
| `showActions` | `boolean` | `true` | ’’ابھی اپ ڈیٹ کریں / بعد میں / مسترد کریں‘‘ کے بٹن دکھانے ہیں یا نہیں۔ |
| `actionLabels` | `object` | انگریزی لیبل | ہر عمل کے لیبل بدلنے کے لیے۔ مکمل ترجمے کے لیے تینوں دیں۔ |
| `channelId` | `string` | `'native-update'` | Android اطلاع کے چینل کی شناخت۔ SDK پہلی اطلاع پر چینل بناتا ہے۔ |
| `channelName` | `string` | `'App updates'` | Android کے سسٹم ترتیبات میں دکھائی دینے والا چینل نام۔ |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Android چینل کی اہمیت۔ iOS اطلاعات سسٹم کی پہلے سے طے شدہ ترتیب استعمال کرتی ہیں۔ |

---

## `NotificationPriority` {#notificationpriority}

| رکن | منتقل ہونے والی قدر | Android اہمیت | عمل |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | خاموش، بیج نہیں، لاک اسکرین سے پوشیدہ۔ |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | خاموش، نوٹیفکیشن شیڈ میں بیج، سامنے آنے والی اطلاع نہیں۔ |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | عام آواز اور مختصر سامنے آنے والی اطلاع۔ |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | سامنے آنے والی اطلاع، آواز اور لرزش۔ |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (زیادہ سے زیادہ یہی) | Android پر `HIGH` جیسا؛ Android 8+ میں `IMPORTANCE_MAX` ہٹا دیا گیا تھا۔ |

iOS چینل کی سطح پر اہمیت کا اختیار نہیں دیتا؛ iOS اطلاعات ہمیشہ صارف کی منتخب کردہ سسٹم ترتیب استعمال کرتی ہیں۔

---

## پروڈکشن کے لیے تجویز کردہ ترتیب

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
اس ترتیب کی تفصیل کی پلگ اِن ریپو میں <code>src/definitions.ts</code> سے <strong>2026-05-11</strong> کو تصدیق کی گئی تھی۔ Native Update ٹیم کی تحریر۔
</div>
