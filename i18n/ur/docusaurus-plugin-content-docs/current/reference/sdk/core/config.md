---
sidebar_position: 2
title: 'Core — ترتیب (PluginInitConfig)'
description: 'PluginInitConfig کی ہر فیلڈ کی وضاحت؛ ایپ کے آغاز پر NativeUpdate.initialize() کو دی جانے والی واحد ترتیب، سرور، سلامتی، Live Update، App Update اور review کے اختیارات سمیت۔'
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update config, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — ترتیب (`PluginInitConfig`)

`PluginInitConfig` وہ براہ راست ترتیب ہے جو ایپ کے آغاز پر [`NativeUpdate.initialize()`](./lifecycle.md#initialize) کو دی جاتی ہے۔ اس میں سرور سے رابطہ، سلامتی، Live Update، App Update اور review کے متبادل راستے کی فیلڈز ہیں۔ TypeScript میں یہ فیلڈز اختیاری ہیں، مگر ہوسٹڈ اپ ڈیٹ عمل کے لیے `appId`، `serverUrl`، `apiKey` اور دستخط کی `publicKey` ضروری ہیں۔

```typescript
import type { PluginInitConfig } from 'native-update';
```

ہر خصوصیت کی الگ ترتیب (`LiveUpdateConfig`، `AppUpdateConfig`، `AppReviewConfig`، `BackgroundUpdateConfig`، `SecurityConfig`) کے لیے اس کے حوالہ جاتی صفحات دیکھیں۔ `initialize()`، براہ راست `PluginInitConfig` کی فیلڈز لیتا ہے؛ آغاز سے پہلے `configure()` الگ `UpdateConfig` ساخت کو تبدیل کر سکتا ہے۔

ورژن 5.0.1 سے Android پلگ اِن `capacitor.config.ts` کے `plugins.NativeUpdate` بلاک کو بھی پڑھتا ہے۔ مکمل مقامی ترتیب JavaScript چلنے سے پہلے پلگ اِن شروع کر دیتی ہے؛ اس کے بعد `initialize()` میں دی گئی قدر متعلقہ فیلڈ کو بدل دیتی ہے۔ یہ بلاک ایپ میں شامل ہوتا ہے، اس لیے ڈیش بورڈ میں ایپ API key کو اسی Android package اور signing certificate تک محدود کریں۔ ویب build میں `initialize()` کی قدریں استعمال ہوتی ہیں۔

---

## سرور اور رابطہ

### `appId`

| | |
|---|---|
| قسم | `string` |
| لازمی | **ہاں** |
| پہلے سے طے شدہ | — |

Native Update سرور کی جاری کردہ ایپ UUID۔ یہ `capacitor.config.ts` کی مقامی ایپ ID سے الگ ہے؛ سرور اسی سے طے کرتا ہے کہ ڈیوائس کون سے بنڈلز لے سکتی ہے۔

### `serverUrl`

| | |
|---|---|
| قسم | `string` |
| لازمی | پروڈکشن کے لیے ہاں |
| پہلے سے طے شدہ | — |

اپ ڈیٹ سرور کا HTTPS origin۔ آغاز پر سادہ HTTP مسترد ہوتا ہے۔

### `baseUrl`

| | |
|---|---|
| قسم | `string` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `serverUrl` کی قدر |

اپ ڈیٹ سرور URL کا پرانا متبادل نام۔ موجودہ SDK میں `serverUrl` استعمال کریں۔ بنڈل ڈاؤن لوڈ URLs اپ ڈیٹ کے جواب سے ملتے ہیں اور `allowedHosts` ترتیب موجود ہو تو اس سے جانچے جاتے ہیں۔

### `apiKey`

| | |
|---|---|
| قسم | `string` |
| لازمی | ہاں؛ ہوسٹڈ سروس یا keys نافذ کرنے والے اپنے سرور کے ساتھ |
| پہلے سے طے شدہ | — |

Native Update dashboard، یا آپ کے اپنے سرور، کی جاری کردہ ایپ سے منسلک API key۔ بیک اینڈ کی ہر درخواست میں `X-API-Key` ہیڈر کے طور پر جاتی ہے۔

:::warning الگ سے محفوظ نہیں ہوتی
پلگ اِن API key کو اپنی preferences میں محفوظ نہیں کرتا۔ ہر ویب آغاز پر اسے فراہم کریں، یا Android کے Capacitor config بلاک میں شامل کریں۔ اسے client credential سمجھیں اور ڈیش بورڈ میں اس کی پابندیاں لگائیں۔
:::

### `allowedHosts`

| | |
|---|---|
| قسم | `string[]` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `[]` (تمام HTTPS hosts قبول) |

بنڈل اور delta patch ڈاؤن لوڈ کے مجاز hostnames۔ فہرست خالی نہ ہو تو ہر download URL اس سے ملایا جاتا ہے؛ مختلف host پر `INSECURE_URL` آتا ہے۔ آغاز کے بعد سرور کی ترتیب بندھ جاتی ہے اور `setUpdateUrl()` متروک، بے اثر method ہے۔

---

## Live Update کا رویہ

`initialize()` کو دی گئی یہ براہ راست فیلڈز Live Update کا عمل طے کرتی ہیں۔ الگ [`LiveUpdateConfig`](../live-update/config.md) ساخت آغاز سے پہلے `configure({ liveUpdate: ... })` کو دی جا سکتی ہے۔

### `channel`

| | |
|---|---|
| قسم | `string` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'production'` (سرور کا اصول) |

ڈیوائس کا ریلیز چینل۔

### `autoCheck`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

مطابقت کا فلیگ۔ native `sync()` وقفے وقفے سے جانچ کا وقت مقرر نہیں کرتا۔ پیش منظر میں نتیجہ چاہیے تو ایپ کے آغاز یا resume پر `checkForUpdate()` کال کریں۔

### `autoUpdate`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

یہ پرانا اختیار ترتیب کی ساخت میں موجود ہے۔ Android اور iOS پر `sync()` ڈاؤن لوڈ کیے بغیر جانچ کا نتیجہ دیتا ہے؛ تمام پلیٹ فارمز پر تنصیب کے لیے `downloadUpdate()` اور `applyUpdate()` استعمال کریں۔

### `updateStrategy`

| | |
|---|---|
| قسم | `UpdateStrategy` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'background'` |

مطابقت کی ترتیب۔ native `sync()` صرف دستیابی دیکھتا ہے؛ منتخب بنڈل کو ایپ خود واضح طور پر ڈاؤن لوڈ اور لاگو کرتی ہے۔

### `requireSignature`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

دستخط شدہ اپ ڈیٹ ابتدائی رویہ ہے۔ اسے بند کرنے کے لیے `allowUnsignedDevelopmentUpdates: true` بھی ضروری ہے؛ native release builds اس development اختیار کو نظر انداز کرتی ہیں۔ [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) دیکھیں۔

### `checksumAlgorithm`

| | |
|---|---|
| قسم | `ChecksumAlgorithm` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'SHA-256'` |

[`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm) دیکھیں۔

### `publicKey`

| | |
|---|---|
| قسم | `string` (PEM) |
| لازمی | `requireSignature: true` پر |
| پہلے سے طے شدہ | — |

بنڈل کے دستخط کی تصدیق کرنے والی public key۔

### `checkInterval`

| | |
|---|---|
| قسم | `number` (**ملی سیکنڈ**) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `86400000` (مشترکہ ترتیب میں 24 گھنٹے) |

:::warning جانچ کا وقت
`PluginInitConfig.checkInterval` اور `LiveUpdateConfig.checkInterval` مشترکہ ترتیب میں ملی سیکنڈ استعمال کرتے ہیں۔ دونوں میں سے کوئی بھی native Live Update کی جانچ کا وقت مقرر نہیں کرتا۔ `BackgroundUpdateConfig.checkInterval` الگ scheduler کی قدر ہے؛ پلیٹ فارم کے رویے کے لیے اس کا حوالہ دیکھیں۔ قابل توقع پیش منظر کی جانچ کے لیے ایپ کے آغاز یا resume پر `checkForUpdate()` کال کریں۔
:::

---

## ڈاؤن لوڈ کی ترتیب

### `maxBundleSize`

| | |
|---|---|
| قسم | `number` (bytes) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `100 * 1024 * 1024` (100 MB) |

بنڈل کے حجم کی سخت حد۔ پلیٹ فارم کی دوسری حدود سے قطع نظر اس سے بڑے بنڈل پر `SIZE_LIMIT_EXCEEDED` آتا ہے۔

### `maxUncompressedBundleSize`

| | |
|---|---|
| قسم | `number` (bytes) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `500 * 1024 * 1024` (500 MB) |

ZIP کھلنے کے بعد مجموعی حجم محدود کرتا ہے تاکہ بہت زیادہ compressed فائل بے حد نہ پھیلے۔

### `enableDeltaUpdates`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

تصدیق شدہ `NUDELTA/1` patches قبول کرتا ہے؛ ناکامی پر خودکار طور پر مکمل دستخط شدہ بنڈل لیا جاتا ہے۔

### `downloadTimeout`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `30_000` (30 سیکنڈ) |

ہر ڈاؤن لوڈ درخواست کا وقت ختم ہونے کی حد۔

### `retryAttempts`

| | |
|---|---|
| قسم | `number` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `3` |

ناکام ڈاؤن لوڈ کے بعد دوبارہ کوششوں کی تعداد۔

### `retryDelay`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `1_000` (1 سیکنڈ) |

دو کوششوں کے درمیان وقفہ۔

### `cacheExpiration`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `86_400_000` (24 گھنٹے) |

ڈاؤن لوڈ شدہ مگر ابھی لاگو نہ کیے گئے بنڈل، صفائی سے پہلے ڈیوائس cache میں کتنی دیر رہیں گے۔

---

## سلامتی اور تصدیق

### `enableSignatureValidation`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

دستخط کی تصدیق کا مرکزی سوئچ۔ اس کے لیے زیادہ مخصوص `requireSignature` تجویز کیا جاتا ہے؛ یہ فیلڈ پرانے کوڈ کی مطابقت کے لیے ہے۔

### `security`

| | |
|---|---|
| قسم | [`SecurityConfig`](../security/overview.md) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `{ enforceHttps: true, validateInputs: true }` |

سلامتی کی اندرونی ترتیب۔ [Security — Overview](../security/overview.md) دیکھیں۔

---

## Filesystem اور preferences فراہم کرنا

### `filesystem`

| | |
|---|---|
| قسم | `@capacitor/filesystem` سے `typeof Filesystem` |
| لازمی | نہیں؛ خود شناخت ہوتا ہے |
| پہلے سے طے شدہ | ضرورت پر import ہوتا ہے |

پلگ اِن کس filesystem نفاذ کو استعمال کرے، اس کے لیے اپنا `@capacitor/filesystem` instance دیں۔ mock filesystem سے tests میں مفید ہے۔ زیادہ تر ایپس اسے `undefined` چھوڑتی ہیں۔

### `preferences`

| | |
|---|---|
| قسم | `@capacitor/preferences` سے `typeof Preferences` |
| لازمی | نہیں؛ خود شناخت ہوتا ہے |
| پہلے سے طے شدہ | ضرورت پر import ہوتا ہے |

`filesystem` جیسا اختیار، مگر `@capacitor/preferences` کے لیے، جو پلگ اِن کی حالت محفوظ رکھتا ہے۔

---

## مقامی App Update اور review

### `appStoreId`

| | |
|---|---|
| قسم | `string` |
| لازمی | iOS App Update / App Review کے لیے ہاں |
| پہلے سے طے شدہ | — |

iOS binary کی عددی App Store ID۔ [`AppUpdateConfig.appStoreId`](../app-update/config.md) دیکھیں۔

### `packageName`

| | |
|---|---|
| قسم | `string` |
| لازمی | Android App Update / App Review کے لیے ہاں |
| پہلے سے طے شدہ | کوئی نہیں؛ Android پیکیج نام خود دیں |

Java انداز کا package name۔ [`AppUpdateConfig.packageName`](../app-update/config.md) دیکھیں۔

### `webReviewUrl`

| | |
|---|---|
| قسم | `string` |
| لازمی | تمام پلیٹ فارمز کے لیے تجویز کردہ |
| پہلے سے طے شدہ | — |

مقامی in-app review API کے بغیر پلیٹ فارمز کے لیے متبادل review URL۔ [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl) دیکھیں۔

---

## لاگنگ

### `enableLogging`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

`true` پر SDK ترتیب والے logger سے ساخت یافتہ debug logs دیتا ہے۔ سلامتی کے events کے لیے `SecurityConfig.logSecurityEvents` بھی استعمال کریں۔

```typescript
enableLogging: import.meta.env.DEV
```

---

## پروڈکشن کے لیے تجویز کردہ ترتیب

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
اس ترتیب کی پلگ اِن ریپو میں <code>src/definitions.ts</code> سے <strong>3 دسمبر 2026</strong> کو تصدیق کی گئی۔ Native Update ٹیم کی تحریر۔
</div>
