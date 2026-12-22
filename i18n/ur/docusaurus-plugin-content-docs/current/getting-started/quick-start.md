---
sidebar_position: 2
title: "فوری آغاز"
description: "native-update سے پہلی OTA اپ ڈیٹ تیار کریں: تنصیب، ترتیب، چیک، ڈاؤن لوڈ، دستخط کی تصدیق اور نفاذ۔"
keywords: [native-update quick start, capacitor OTA quick start, first OTA update, capacitor live update tutorial]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# فوری آغاز

اس رہنما میں SDK کو ہوسٹڈ سروس یا HTTPS پر دستیاب اپنے سرور سے جوڑیں گے۔ آخر میں Capacitor ایپ اپ ڈیٹ چیک، بنڈل ڈاؤن لوڈ، دستخط کی تصدیق اور نفاذ کر سکے گی۔ تقریباً پانچ منٹ رکھیں؛ زیادہ وقت `pod install` اور Gradle میں لگ سکتا ہے۔

:::info پہلے سے ضروری
آپ [تنصیب](./installation.md) مکمل کر چکے ہیں، اور Capacitor 9 پروجیکٹ کم از کم ایک ڈیوائس یا simulator پر چلتا ہے۔
:::

## ہم کیا بنائیں گے

```mermaid
sequenceDiagram
    participant App as آپ کی Capacitor ایپ
    participant SDK as native-update SDK
    participant Server as اپ ڈیٹ سرور
    Note over App,SDK: ایپ شروع ہوتی ہے
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: چیک سم اور دستخط کی جانچ
    SDK->>App: 'updateStateChanged' بھیجتا ہے
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: نیا بنڈل شروع ہونے پر notifyAppReady()
```

## مرحلہ 1 — پلگ اِن کی ترتیب (تقریباً 30 سیکنڈ)

ایپ کی مرکزی فائل (`src/main.ts`، `src/main.tsx`، `App.vue` یا متعلقہ جگہ) میں شامل کریں:

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // بیک اینڈ کا جاری کردہ app_id
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

آغاز میں `initialize()` ایک بار کال کریں۔ اس کے بعد ترتیب مقفل ہو جاتی ہے؛ نئی قدروں سے دوبارہ آغاز کے لیے پہلے `reset()` کال کریں۔

:::tip ابھی سرور نہیں؟
[Native Update کی ہوسٹڈ سروس](https://nativeupdate.aoneahsan.com) کے لیے `serverUrl` کو `https://nativeupdatebe.aoneahsan.com/api` رکھیں۔ SDK اس میں `/v1/updates/check` جوڑتا ہے۔ اپنے بیک اینڈ کے لیے اس کا HTTPS API URL استعمال کریں۔ `setUpdateUrl()` فرسودہ ہے اور کچھ نہیں کرتا؛ سرور ابتدا ہی میں منتخب کریں۔
:::

## مرحلہ 2 — SDK کو کامیاب آغاز بتائیں (تقریباً 30 سیکنڈ)

ایپ کا پہلا بامعنی render مکمل ہو — router تیار، splash screen بند وغیرہ — تو SDK کو بتائیں کہ موجودہ بنڈل درست چل رہا ہے۔ تصدیق نہ ملنے پر بار بار ناکام cold starts خودکار rollback چلا سکتے ہیں۔

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## مرحلہ 3 — چیک، ڈاؤن لوڈ اور progress سنیں (تقریباً 1 منٹ)

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## مرحلہ 4 — بنڈل کب لگائیں (تقریباً 30 سیکنڈ)

ایپ کے کام کے مطابق وقت منتخب کریں:

| طریقہ | نیا بنڈل کب چلتا ہے | کب موزوں ہے |
|---|---|---|
| **ابھی لگائیں** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | تصدیق شدہ بنڈل ابھی فعال ہوتا ہے۔ | جب صارف کا غیر محفوظ کام باقی نہ ہو۔ |
| **اگلے آغاز کے لیے رکھیں** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | بنڈل اگلے cold start پر کھلتا ہے۔ | جب موجودہ کام reload کے بغیر مکمل ہونا ہو۔ |

مرحلہ 3 کی مثال ابھی بنڈل لگاتی ہے۔ بعد میں لگانے کے لیے `applyUpdate()` کی جگہ `set({ ...bundle, applyOn: 'next-start' })` کال کریں۔ نئے بنڈل سے ایپ کھلے تو `notifyAppReady()` ضرور کال کریں۔

## مرحلہ 5 — بنڈل بنائیں اور شائع کریں (تقریباً 3 منٹ)

یہ مرحلہ فرض کرتا ہے کہ ویب ایپ کا build (`dist/`، `build/`، `www/` وغیرہ) موجود ہے۔ ہوسٹڈ `deploy` سے پہلے dashboard میں management access token بنائیں اور shell یا CI secrets میں `NATIVE_UPDATE_TOKEN` رکھیں۔ یہ ڈیوائسز کی app API key سے الگ ہے۔

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

تمام کمانڈز [CLI حوالہ](/reference/cli/overview) میں ہیں۔

## کامیابی کی تصدیق

1. اوپر بنڈل کا `version` بڑھائیں، مثلاً `1.0.0` سے `1.0.1`۔
2. ایپ دوبارہ کھولیں۔
3. `installAvailableUpdate()` چلائیں اور مرحلہ 3 کے download progress logs دیکھیں۔
4. نئے بنڈل پر `notifyAppReady()` کال ہونے کے بعد نیا version قائم رہتا ہے۔

مسئلہ ہو تو issue درج کرنے سے پہلے نیچے کی [عام خرابیاں](#common-errors) دیکھیں۔

---

## عام خرابیاں {#common-errors}

| Error code | مطلب | حل |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` تک نہیں پہنچ سکے۔ | ڈیوائس یا simulator سے URL کی دستیابی دیکھیں؛ iOS App Transport Security عام HTTP روکتی ہے۔ |
| `VERIFICATION_ERROR` | checksum نہیں ملا۔ | دستخط کے بعد بنڈل بدل گیا؛ دوبارہ دستخط اور اپ لوڈ کریں۔ |
| `SIGNATURE_ERROR` | public key سے دستخط کی تصدیق نہیں ہوئی۔ | `initialize()` کی public key اور `bundle sign` کی private key کا تعلق دیکھیں۔ |
| `QUOTA_EXCEEDED` | مقامی cache بھر گئی۔ | پرانے بنڈلز صاف کرنے کے لیے `NativeUpdate.delete()` کال کریں۔ |
| `PERMISSION_DENIED` | ایپ کی فائلوں میں نہیں لکھ سکے۔ | Capacitor کے `@capacitor/filesystem` پلگ اِن کی runtime ضرورت دیکھیں؛ یہ Capacitor core dependency کے ساتھ آتا ہے۔ |

تمام error codes اور ان سے متعلق exception classes [حوالہ](/reference/sdk/security/error-codes) میں ہیں۔

---

## اب آپ کے پاس کیا ہے

اوپر کے مراحل کے بعد ایپ:

- `installAvailableUpdate()` چلنے پر نئی اپ ڈیٹ چیک کرتی ہے؛
- UI روکے بغیر بنڈل ڈاؤن لوڈ کرتی ہے؛
- نفاذ سے پہلے بنڈل کی cryptographic تصدیق کرتی ہے؛
- نئے بنڈل کے crash ہونے اور `notifyAppReady()` نہ چلنے پر واپس جا سکتی ہے؛
- ایسے events دیتی ہے جن سے “دوبارہ شروع کرکے اپ ڈیٹ لگائیں” UI بن سکتا ہے۔

مزید رہنمائی:

- **چینل** — `production`، `staging`، `beta` یا اپنے نام ([رہنما](/how-to/manage-channels))
- **Background updates** — ایپ بند ہونے پر خاموش checks ([حوالہ](/reference/sdk/background-update/overview))
- **اسٹور updates** — App Store یا Play Store سے نئی binary ([حوالہ](/reference/sdk/app-update/overview))
- **App Review** — مناسب وقت پر native rating sheet ([حوالہ](/reference/sdk/app-review/overview))
- **Production backend** — ہوسٹڈ یا اپنا سرور ([تعارف](/backend/overview))

سب کچھ چلتا ہوا دیکھنے کے لیے [نمونہ پروجیکٹس](https://github.com/aoneahsan/native-update-examples) چلائیں: ایک Capacitor ایپ اور اسے اپ ڈیٹس دینے والا Express سرور۔

---

<div className="nu-author-card">
Native Update ٹیم نے بنایا اور برقرار رکھا ہے۔ سوال ہو تو <a href="https://nativeupdate.aoneahsan.com/contact">رابطہ کریں</a>۔
</div>
