---
sidebar_position: 6
title: 'Live Update — ترتیب'
description: 'LiveUpdateConfig کی ہر فیلڈ: آغاز کے وقت Live Update کے رویے کو کنٹرول کرنے والے اختیارات، اقسام، ابتدائی اور تجویز کردہ پروڈکشن قدریں۔'
keywords: [LiveUpdateConfig, native-update config, native-update options, native-update channel, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — ترتیب

`LiveUpdateConfig`، `UpdateConfig` کی Live Update والی ترتیب ہے، جسے آغاز سے پہلے `NativeUpdate.configure({ liveUpdate: ... })` قبول کرتا ہے۔ `NativeUpdate.initialize()` اس کے بجائے براہ راست `PluginInitConfig` کی فیلڈز لیتا ہے۔ ہوسٹڈ پروڈکشن اپ ڈیٹ عمل کے لیے app ID، HTTPS server URL، app API key اور دستخط کی public key درکار ہیں۔

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## مکمل قسم

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## فیلڈز کی تفصیل

### `appId`

| | |
|---|---|
| قسم | `string` |
| لازمی | **ہاں** |
| پہلے سے طے شدہ | — |

Native Update سرور کی جاری کردہ ایپ UUID۔ یہ `capacitor.config.ts` کی مقامی ایپ ID سے الگ ہے؛ سرور اسی سے طے کرتا ہے کہ ڈیوائس کن بنڈلز کو ڈاؤن لوڈ کر سکتی ہے۔

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

---

### `serverUrl`

| | |
|---|---|
| قسم | `string` |
| لازمی | **Live Update استعمال کرتے وقت ہاں** |
| پہلے سے طے شدہ | — |

اپ ڈیٹ سرور کا HTTPS origin۔ آغاز پر **سادہ HTTP مسترد** ہوتا ہے؛ development میں بھی HTTPS رکھیں۔ آخر میں slash اختیاری ہے۔ پلگ اِن خود `/v1/updates/check` جوڑتا ہے، اس لیے ہوسٹڈ بیک اینڈ کی قدر یہ ہے:

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

---

### `apiKey`

| | |
|---|---|
| قسم | `string` |
| لازمی | **ہوسٹڈ بیک اینڈ کے لیے ہاں**؛ ورنہ ہر جانچ چھوڑ دی جاتی یا مسترد ہوتی ہے |
| ورژن | v3.1.3 سے؛ پہلے صرف براہ راست `initialize({ apiKey })` میں قبول تھی |
| پہلے سے طے شدہ | — |

app API key ہر اپ ڈیٹ جانچ میں `X-API-Key` ہیڈر کے طور پر بھیجی جاتی ہے (v3.1.3 سے web اور native دونوں پر)۔ dashboard میں **Apps → your app → API Keys** سے key بنائیں، نقل کریں، بدلیں یا حذف کریں۔ ہر ایپ کی زیادہ سے زیادہ 3 فعال keys ہو سکتی ہیں اور ان کے انتظام پر rate limit ہے۔

```typescript
apiKey: 'nu_app_…'
```

---

### `channel`

| | |
|---|---|
| قسم | `string` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'production'` (سرور کا اصول؛ SDK فہرست نافذ نہیں کرتا) |

وہ ریلیز چینل جسے ڈیوائس دیکھتی ہے۔ عام قدریں `production`، `staging`، `beta`، `dev` ہیں۔ چلتی ایپ میں [`setChannel()`](./methods.md#setchannel) سے چینل بدلا جا سکتا ہے۔

---

### `autoUpdate`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

مطابقت کے لیے یہ اختیار ترتیب میں موجود ہے۔ Android اور iOS پر `sync()` اس کی قدر سے قطع نظر صرف اپ ڈیٹ کی دستیابی دیکھتا ہے۔ تنصیب کے لیے [`checkForUpdate()`](./methods.md#checkforupdate)، [`downloadUpdate()`](./methods.md#downloadupdateoptions) اور [`applyUpdate()`](./methods.md#applyupdatebundleid) واضح طور پر کال کریں۔ اسے `false` رکھیں اور bytes کب ڈاؤن لوڈ ہوں، یہ ایپ میں طے کریں۔

---

### `updateStrategy`

| | |
|---|---|
| قسم | [`UpdateStrategy`](./enums.md#updatestrategy) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'background'` |

مطابقت کے لیے باقی رکھی گئی ترتیب۔ موجودہ native `sync()` صرف دستیابی دیکھتا ہے؛ اس قدر کی بنیاد پر بنڈل لاگو نہیں کرتا۔ پیش منظر میں بنڈل کب ڈاؤن لوڈ اور `applyUpdate()` کب کال کرنا ہے، خود طے کریں۔

---

### `publicKey`

| | |
|---|---|
| قسم | `string` (PEM) |
| لازمی | `requireSignature: true` پر |
| پہلے سے طے شدہ | — |

PEM میں RSA public key۔ `npx native-update keys generate` سے 2048 یا 4096 bit کی کلید بنائیں۔ **public** حصہ ایپ کی ترتیب میں رکھیں؛ **private** حصہ CI یا دستخط کرنے والے سرور پر رہے، binary میں کبھی نہ بھیجیں۔

---

### `requireSignature`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

ہر ڈاؤن لوڈ شدہ بنڈل کے RSA-SHA256 دستخط کی `publicKey` سے تصدیق ضروری ہے۔ اسے بند کرنے کے لیے development کا واضح اختیار `allowUnsignedDevelopmentUpdates: true` درکار ہے؛ native release builds اسے نظر انداز کر کے دستخط لازمی رکھتے ہیں۔

---

### `checksumAlgorithm`

| | |
|---|---|
| قسم | [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'SHA-256'` |

بنڈل کی سالمیت جانچنے کا الگورتھم۔ اسے بنڈل کے metadata میں درج checksum سے ہم آہنگ رکھیں۔ خام ZIP bytes پر RSA-SHA256 دستخط کی تصدیق الگ مرحلہ ہے۔

---

### `checkInterval`

| | |
|---|---|
| قسم | `number` (ملی سیکنڈ) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `86400000` (مشترکہ ترتیب میں 24 گھنٹے؛ native Live Update خود جانچ کا وقت مقرر نہیں کرتا) |

مطابقت کا اختیار، ملی سیکنڈ میں۔ یہ Live Update کا ڈاؤن لوڈ یا service worker کی جانچ کا وقت مقرر نہیں کرتا۔ ایپ کے آغاز یا resume پر `checkForUpdate()` کال کریں۔ الگ [Background Update API](/reference/sdk/background-update/overview) کا اپنا scheduler اور ترتیب ہے۔

---

### `allowEmulator`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `false` |

`false` پر emulator یا simulator میں sync کال `PLATFORM_NOT_SUPPORTED` کے ساتھ ناکام ہوتی ہے۔ emulator پر QA یا CI کے لیے `true` کریں۔ پروڈکشن builds میں ہمیشہ `false` رکھیں۔

---

### `mandatoryInstallMode`

| | |
|---|---|
| قسم | [`InstallMode`](./enums.md#updatemode) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'immediate'` |

مطابقت کے لیے باقی اختیار۔ موجودہ native `sync()`، mandatory update کے لیے reload یا بنڈل لاگو نہیں کرتا۔ ایپ اپنی لازمی اپ ڈیٹ کی پابندی خود نافذ کرے اور ڈاؤن لوڈ شدہ بنڈل واضح طور پر لاگو کرے۔

---

### `optionalInstallMode`

| | |
|---|---|
| قسم | [`InstallMode`](./enums.md#updatemode) |
| لازمی | نہیں |
| پہلے سے طے شدہ | `'on_next_restart'` |

مطابقت کے لیے باقی اختیار۔ موجودہ native `sync()`، اختیاری اپ ڈیٹ کو تیار یا لاگو نہیں کرتا۔ اسے کب ڈاؤن لوڈ اور لاگو کرنا ہے، ایپ چنتی ہے۔

---

### `maxBundleSize`

| | |
|---|---|
| قسم | `number` (bytes) |
| لازمی | نہیں |
| پہلے سے طے شدہ | 100 MB |

ڈاؤن لوڈ شدہ بنڈل کے حجم کی سخت حد۔ اس سے بڑے بنڈل تنصیب سے پہلے مسترد ہوتے ہیں۔

---

### `maxUncompressedBundleSize`

| | |
|---|---|
| قسم | `number` (bytes) |
| لازمی | نہیں |
| پہلے سے طے شدہ | 500 MB |

ZIP کھلنے کے بعد اس کے مجموعی حجم کی حد۔ یہ `maxBundleSize` سے الگ ہے اور native installers کو بہت زیادہ compressed zip bombs سے بچاتی ہے۔

---

### `enableDeltaUpdates`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `true` |

بیک اینڈ موجودہ بنڈل کے لیے `NUDELTA/1` patch دے تو تصدیق شدہ patch استعمال ہوتا ہے۔ کسی بھی عدم مطابقت یا patch کی ناکامی پر خودکار طور پر مکمل دستخط شدہ ZIP لیا جاتا ہے۔

---

### `allowUnsignedDevelopmentUpdates`

| | |
|---|---|
| قسم | `boolean` |
| لازمی | صرف `requireSignature: false` رکھتے وقت |
| پہلے سے طے شدہ | `false` |

صرف development کا واضح اختیار۔ native release builds اسے نظر انداز کرتے ہیں۔ پروڈکشن ترتیب میں کبھی فعال نہ کریں۔

---

### `allowedHosts`

| | |
|---|---|
| قسم | `string[]` |
| لازمی | نہیں |
| پہلے سے طے شدہ | `[]` (ہر HTTPS host قبول) |

بنڈل اور patch ڈاؤن لوڈ کے مجاز hostnames۔ فہرست خالی نہ ہو تو اس سے باہر کے host والا URL، `INSECURE_URL` کے ساتھ مسترد ہوتا ہے۔ `setUpdateUrl()` متروک ہے اور کچھ نہیں کرتا؛ بندھی ہوئی ترتیب بدلنے کے لیے `reset()` کے بعد دوبارہ initialize کریں۔

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## پروڈکشن کے لیے تجویز کردہ ترتیب

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## development کے لیے تجویز کردہ ترتیب

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning صرف development
بغیر دستخط کا موڈ صرف واضح debug عمل کے لیے ہے اور native release builds اسے نظر انداز کرتے ہیں۔ development میں بھی Live Update URLs کے لیے HTTPS ضروری ہے؛ قابل اعتماد مقامی TLS endpoint یا tunnel استعمال کریں۔
:::

---

<div className="nu-author-card">
اس ترتیب کی پلگ اِن ریپو میں <code>src/definitions.ts</code> سے <strong>2026-08-05</strong> کو تصدیق کی گئی تھی۔ Native Update ٹیم کی تحریر۔
</div>
