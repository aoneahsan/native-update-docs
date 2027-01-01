---
title: 'AI انضمام کی رہنمائی'
description: 'native-update کو شامل کرنے والے AI ترقیاتی agents کے لیے فوری حوالہ۔'
sidebar_position: 9
mdx:
  format: md
---


Capacitor منصوبوں میں `native-update` شامل کرنے والے AI ترقیاتی agents (Claude Code، Cursor، Copilot وغیرہ) کے لیے فوری حوالہ۔

## تنصیب

```bash
yarn add native-update
```

## بنیادی تصورات

Native Update کی پانچ بنیادی خصوصیات ہیں:

1. **Live Updates (OTA)** — ایپ اسٹور کی منظوری کے بغیر JS/HTML/CSS اپ ڈیٹس فراہم کرنا۔
2. **App Updates** — مقامی ایپ اسٹور اپ ڈیٹس کا انتظام (Google Play، App Store)۔
3. **App Reviews** — ایپ کے اندر review کی درخواست۔
4. **Background Update** — مقامی طور پر طے شدہ دستیابی کی جانچ اور اختیاری اطلاعات۔
5. **Update Floor** — وہ سب سے پرانا ورژن جسے ہر پلیٹ فارم اب بھی قبول کرتا ہے؛ اس سے نیچے ایپ خود کو اپ ڈیٹ کرتی ہے، پھر اطلاع دکھاتی ہے، اور بلاک موڈ میں پوری اسکرین کا بلاک۔

## فوری آغاز

### بنیادی ترتیب

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // ڈیش بورڈ کی UUID؛ مقامی پیکیج ID نہیں
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### Live Updates (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### ایپ اسٹور اپ ڈیٹس

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

### ایپ reviews

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### کم از کم ورژن (تہہ 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

کم از کم ورژن سرور پر ہر ایپ اور پلیٹ فارم کے لیے مقرر ہوتا ہے (`npx native-update floor set <app> --platform android --min-version 1.16.0`)۔ ویب کو ہمیشہ `allow` ملتا ہے۔ اس سے نیچے پلگ اِن خود Play کی فوری اپ ڈیٹ اور OTA جانچ چلاتا ہے، پہلی بار `firstRunWaitMinutes` (10) تک انتظار کرتا ہے، پھر `startsLeft` کے ساتھ `notice` بتاتا ہے؛ گنے گئے اسٹارٹس `graceStarts` (3) ہونے پر `mode: 'block'` میں `block` بتاتا ہے۔ Tauri ونڈو یا براؤزر ایکسٹینشن کے لیے `native-update/update-floor` سے `createUpdateFloor` import کریں (Capacitor import نہیں ہوتا)، ساتھ میں `tauriUpdateStep` / `extensionUpdateStep`؛ ایکسٹینشنز اسٹارٹس کے بجائے `extensionGraceDays` (7) گنتی ہیں۔ رابطے کی ساخت: `docs/protocol/CLIENT-PROTOCOL.md`، حصہ 6۔

**کیا دکھائیں۔** `opensLeft` بتاتا ہے کہ بند ہونے سے پہلے ایپ مزید کتنی بار کھلے گی۔ observe موڈ میں، جو کبھی نہیں روکتا، یہ `null` ہے: بس بتائیں کہ اپ ڈیٹ باقی ہے، کوئی حد نہ بتائیں۔ `startsLeft` observe موڈ میں بھی گنتا ہے، اور اس کا آخری اسٹارٹ ہی وہ ہے جو روکتا ہے۔ ایکسٹینشن میں `daysLeft` صرف تب بتائیں جب `mode` کی قدر `block` ہو۔

**ایکسٹینشنز اور Tauri ونڈوز۔** [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` یا `/extension`) انسٹال کریں: یہ صحیح وقت پر جانچتا ہے اور بتاتا ہے کہ کیا دکھانا ہے۔ اسی پیکیج سے خود چلانا ہو تو اپنا صفحہ تیسرے argument میں دیں: `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` یا `tauriUpdateNow(updater, openUrl, downloadUrl)`۔ سرور پر اسٹور کا لنک نہ ہو تو یہی کھلتا ہے؛ دونوں نہ ہوں تو Update Now کے پاس کھولنے کو کچھ نہیں ہوتا۔

## API حوالہ

### Live Update methods

| Method | وضاحت | واپس |
|--------|-------------|---------|
| `sync(options?)` | Android اور iOS پر اپ ڈیٹ دیکھتا ہے؛ ڈاؤن لوڈ اور نفاذ کے الگ methods استعمال کریں | `Promise<SyncResult>` |
| `download(options)` | مخصوص ورژن ڈاؤن لوڈ کرتا ہے | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | بنڈل کو ایپ کا بنڈل بناتا ہے: `'now'` فوراً بدلتا ہے، `'next-start'` (4.4.5+) اگلے cold start کے لیے تیار کرتا ہے | `Promise<void>` |
| `reload()` | موجودہ بنڈل کے ساتھ ایپ دوبارہ لوڈ کرتا ہے | `Promise<void>` |
| `reset()` | اصل بنڈل پر واپس لے جاتا ہے | `Promise<void>` |
| `current()` | موجودہ بنڈل کی معلومات دیتا ہے | `Promise<BundleInfo>` |
| `list()` | تمام ڈاؤن لوڈ شدہ بنڈل دکھاتا ہے | `Promise<BundleInfo[]>` |
| `delete(options)` | بنڈل حذف کرتا ہے | `Promise<void>` |
| `notifyAppReady()` | اپ ڈیٹ کی صحت مند شروعات کی تصدیق کرتا ہے | `Promise<void>` |
| `getLatest()` | تازہ ترین ورژن دیکھتا ہے | `Promise<LatestVersion>` |
| `setChannel(channel)` | اپ ڈیٹ چینل بدلتا ہے | `Promise<void>` |
| `setUpdateUrl(url)` | متروک، بے اثر؛ reset اور دوبارہ initialize کریں | `Promise<void>` |

### App Update methods

| Method | وضاحت | واپس |
|--------|-------------|---------|
| `getAppUpdateInfo()` | ایپ اسٹور اپ ڈیٹ کی معلومات دیتا ہے | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | فوری اپ ڈیٹ شروع کرتا ہے | `Promise<void>` |
| `startFlexibleUpdate()` | پس منظر میں ڈاؤن لوڈ شروع کرتا ہے | `Promise<void>` |
| `completeFlexibleUpdate()` | ڈاؤن لوڈ شدہ اپ ڈیٹ نصب کرتا ہے | `Promise<void>` |
| `openAppStore(options?)` | ایپ اسٹور کا صفحہ کھولتا ہے | `Promise<void>` |

### App Review methods

| Method | وضاحت | واپس |
|--------|-------------|---------|
| `requestReview()` | ایپ کے اندر review مانگتا ہے | `Promise<ReviewResult>` |
| `canRequestReview()` | review کی اہلیت دیکھتا ہے | `Promise<CanRequestReviewResult>` |

### کم از کم ورژن کے methods

| Method | وضاحت | واپس |
|--------|-------------|---------|
| `checkUpdateFloor({ trigger })` | کم از کم ورژن پڑھ کر فیصلہ کرتا ہے؛ `trigger` کی قدر `cold-start` یا `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | آخری فیصلہ، بغیر درخواست کے | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | اطلاع اگلے اسٹارٹ تک چھپاتا ہے (بلاک اسکرین کبھی نہیں) | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | اپ ڈیٹ کے لیے اسٹور کا صفحہ کھولتا ہے | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | کم از کم ورژن کی محفوظ حالت مٹاتا ہے (جانچ کے لیے) | `Promise<void>` |

## ترتیب کے اختیارات

`configure()` اندرونی حصوں والا `UpdateConfig` لیتا ہے؛ ہر خصوصیت کا الگ اختیاری حصہ ہے:

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

ہر حصے کی مکمل فیلڈز `src/definitions.ts` یا [ترتیب کی رہنمائی](https://docs.nativeupdate.com/reference/sdk/core/config/) میں دیکھیں۔

## Event listeners

دستیاب events؛ payload کی اقسام `src/definitions.ts` میں ہیں:

| Event | کب آتا ہے |
|-------|------------|
| `downloadProgress` | OTA بنڈل ڈاؤن لوڈ آگے بڑھے (`{ percent, bytesDownloaded, totalBytes, bundleId }`) |
| `updateStateChanged` | OTA بنڈل کی حالت بدلے (pending → downloading → ready → active/failed) |
| `backgroundUpdateProgress` | پس منظر کی جانچ اگلے مرحلے میں جائے |
| `backgroundUpdateNotification` | پس منظر کی اپ ڈیٹ اطلاع دکھے یا دبائی جائے |
| `appUpdateStateChanged` / `appUpdateProgress` | مقامی ایپ اسٹور اپ ڈیٹ کی حالت یا پیش رفت بدلے |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | ایپ اسٹور اپ ڈیٹ کے مراحل |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | صارف اپ ڈیٹ اطلاع استعمال کرے |
| `updateFloorChanged` | کم از کم ورژن پر نیا فیصلہ ہو (`UpdateFloorStatus`: `verdict`، `opensLeft`، `startsLeft`، `daysLeft`، `noticeDismissed` وغیرہ) |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## اپ ڈیٹ چینلز

| چینل | عام استعمال |
|---------|-------------|
| `development` | اندرونی builds اور ٹیسٹ بنڈل |
| `staging` | ریلیز کی جانچ |
| `production` | حقیقی صارفین |

چینل کا نام خودکار جانچ کا وقفہ یا تنصیب کی پالیسی طے نہیں کرتا۔ مقامی ایپ طے کرتی ہے کہ `checkForUpdate()`، `downloadUpdate()` اور `applyUpdate()` کب کال ہوں۔

## بیک اینڈ کی شرائط

آسان راستہ [nativeupdate.com](https://nativeupdate.com) پر ہوسٹڈ بیک اینڈ ہے؛ مفت dashboard میں ایپ درج کریں، بنڈل اپ لوڈ کریں، اور `serverUrl` و API key حاصل کریں۔ اپنا سرور ہو تو اسے یہی معاہدہ نافذ کرنا ہوگا؛ مکمل تفصیل [سرور کی شرائط](https://docs.nativeupdate.com/backend/overview/) میں ہے۔

### GET {serverUrl}/v1/updates/check?channel={channel}

پلگ اِن کے بھیجے ہوئے درخواست ہیڈرز: `X-API-Key`، `X-Device-ID`، `X-Current-Version`، `X-Platform` اور معلوم ہونے پر `X-App-Version`۔ مقامی builds کلائنٹ شناخت کے ہیڈرز بھی بھیجتی ہیں (`X-Android-Package`، `X-Android-Cert-Sha256`/`-Sha1`، `X-Ios-Bundle-Id`)؛ نیچے API key کی پابندی والا حصہ دیکھیں۔

جواب: اپ ڈیٹ نہ ہو تو `available: false` کے ساتھ `200`؛ اپ ڈیٹ ہو تو `200` کے ساتھ:

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` ایسا HTTPS URL ہو جو بنڈل ZIP واپس دے۔

کم از کم ورژن اسی کلید پر ڈیوائسز کے لیے تین routes شامل کرتا ہے: `GET /v1/update-floor?platform=`، جس کا جواب `{"floor": {...}}` یا `{"floor": null}` ہوتا ہے، اور `POST /v1/update-floor/reports` اور `/v1/update-floor/recovered`۔ جس سرور میں یہ نہ ہوں وہ ہر ایپ کو `allow` پر رہنے دیتا ہے۔ ساخت: `docs/protocol/CLIENT-PROTOCOL.md`، حصہ 6۔

## API key صرف اپنے clients کے لیے رکھیں (پابندیاں)

`nu_app_…` API key ایپ **کے اندر** شامل ہونے کے لیے ہے؛ محض اسے چھپانے کی خاطر اپنا بیک اینڈ ضروری نہیں۔ dashboard میں **Apps → API Keys → Restrictions** سے ہر key کو مجاز clients تک محدود کریں:

- **Web** — مجاز origins؛ عین `https://app.example.com` یا `https://*.example.com` wildcard۔ browser `Origin` ہیڈر بھیجتا ہے، اس لیے web app براہ راست update API کال کر سکتی ہے، مگر browser سے باہر کا client یہ ہیڈر جعلی بنا سکتا ہے۔ `/v1/*` کا CORS browser کی کال کی اجازت دیتا ہے؛ ہر key کی پابندی عام browser استعمال محدود کرتی ہے، client کی شناخت ثابت نہیں کرتی۔
- **Android** — package name اور signing certificate کے SHA-256/SHA-1 سے مجاز ایپس (`keytool -list -printcert`؛ upload key اور Play App Signing certificate دونوں شامل کریں)۔
- **iOS** — bundle identifier سے مجاز ایپس۔

**بغیر** پابندی کی key کہیں سے بھی چلتی ہے؛ یہی ابتدائی رویہ ہے۔ محدود key کی شرط پوری نہ کرنے والے client کو `403 { error: { code: "API_KEY_RESTRICTED", … } }` ملتا ہے۔

مقامی اپ ڈیٹ جانچ میں پلگ اِن مطلوبہ ہیڈرز خود بھیجتا ہے۔ اپنی **الگ** fetch میں پہلے شناخت پڑھ کر ہیڈرز لگائیں:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**شرط اور حد:** Android/iOS پابندیاں صرف **native-update ≥ 3.2.0** سے بننے والی ایپس پر مؤثر ہیں۔ پرانے builds شناخت نہیں بھیجتے اور Android/iOS پابندی سے رک جاتے ہیں؛ web پابندیاں ہر ورژن پر چلتی ہیں۔ مقامی شناخت کے ہیڈرز **client کی اپنی بتائی ہوئی شناخت** ہیں۔ یہ عام key reuse اور quota کا غلط استعمال کم کرتے ہیں، مگر جان بوجھ کر ہیڈرز دوبارہ بھیجنے والے حملہ آور کو نہیں روکتے۔ browser میں `Origin` کو browser کنٹرول کرتا ہے؛ اس سے باہر اسے جعلی بنایا جا سکتا ہے۔

## CLI اوزار

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

تیار بنڈل dashboard، public management API یا نیچے کی `deploy` کمانڈ سے اپ لوڈ کریں۔

## Public Management API (access tokens)

dashboard کے تمام کام HTTP API سے بھی ہو سکتے ہیں: ایپ بنانا اور ترتیب دینا، API keys بنانا اور بدلنا، دستخطی کلید کا انتظام، keystore backup، بنڈل اپ لوڈ، شائع اور promote کرنا، rollout بدلنا۔ CI، اسکرپٹ یا agent سے ایپ کا پورا سلسلہ چلانے کے لیے استعمال کریں۔

**ٹوکن کی دو قسمیں ہیں۔ ایک دوسرے کی جگہ نہیں چل سکتیں۔**

| ٹوکن | ابتدا | استعمال کنندہ | کہاں رکھا جائے |
|---|---|---|---|
| App API key | `nu_app_…` | آپ کی ایپ کا پلگ اِن (`/api/v1/updates/check`) | ایپ میں شامل ہوتی ہے؛ client پابندیوں سے محدود کریں۔ |
| **Access token** | `nu_pat_…` | **آپ، CI یا agent** (`/api/public/v1/*`) | **صرف سرور یا CI کی خفیہ قدر؛ browser یا repo میں کبھی نہیں۔** |

access token صارف کی سطح کی خفیہ قدر ہے جس پر origin پابندی نہیں۔ جس کے پاس ہو، وہ اس کے دائرے کی ایپس سنبھال سکتا ہے۔ اسے password کی طرح رکھیں۔

**بنانے کا طریقہ:** dashboard → **Access Tokens** → *New token*۔ مخصوص ایپس منتخب کریں، یا موجودہ اور آئندہ تمام اپنی ایپس کے لیے **All apps** فعال کریں۔ حذف کرنے کی permissions (builds، apps، keys) صرف ضرورت پر دیں۔ اسی صفحے سے ٹوکن بعد میں بھی نقل کیا جا سکتا ہے۔

**Access tokens صرف dashboard سے سنبھالے جاتے ہیں۔** ٹوکن بنانے، بدلنے یا حذف کرنے کا endpoint نہیں؛ افشا شدہ ٹوکن دوسرا ٹوکن نہیں بنا سکتا یا اپنا دائرہ نہیں بڑھا سکتا۔ `GET /token`، `all_apps` اور ٹوکن کی ایپ فہرست دکھاتا ہے۔

### توثیق

```
Authorization: Bearer nu_pat_…
```

بنیادی URL: `https://api.nativeupdate.com/api/public/v1`۔ transport کا `Authorization` ہیڈر کسی اور کام میں ہو تو `X-Access-Token: nu_pat_…` بھی چلتا ہے۔

**یہاں سے شروع کریں۔** `GET /token` agent کو اس کی شناخت اور مجاز ایپس بتاتا ہے؛ app ID اندازے سے نہیں لینی پڑتی۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### Endpoints

`{app}` میں عددی ID **یا** string والی `app_id` (`550e8400-e29b-41d4-a716-446655440000`) دی جا سکتی ہے۔

| طریقہ | راستہ | کام |
|---|---|---|
| GET | `/token` | ٹوکن کی شناخت، `all_apps` فلیگ اور زیر انتظام ایپس |
| GET · POST | `/apps` | ایپ فہرست؛ **نئی ایپ** (محدود ٹوکن سے خود منسلک) |
| GET · PATCH · DELETE | `/apps/{app}` | ایپ کی تفصیل؛ نام، پلیٹ فارم یا وضاحت بدلیں؛ حذف کے لیے `apps.delete`، متعلقہ ریکارڈ بھی حذف |
| GET · POST | `/apps/{app}/api-keys` | محفوظ فیلڈز کے ساتھ key فہرست؛ نئی key (`plaintext_key` صرف ایک بار، زیادہ سے زیادہ 3 فعال) |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | key کی تفصیل؛ حذف کے لیے `keys.delete` |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | نئی خفیہ قدر؛ plaintext دوبارہ پڑھنا (پرانے keys پر 409 `PLAINTEXT_UNAVAILABLE`) |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | origins/android/ios کی پابندی؛ خالی body سے پابندی ہٹتی ہے |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | فوراً بند؛ یا آئندہ بند کرنے کے لیے نشان |
| GET · POST | `/apps/{app}/signing-key` | public key اور fingerprint (نہ ہو تو `{configured:false}`)؛ بنانا (409 `SIGNING_KEY_EXISTS`) |
| POST | `/apps/{app}/signing-key/rotate` | بدلنا (فعال key نہ ہو تو 409 `NO_ACTIVE_SIGNING_KEY`) |
| GET · POST · DELETE | `/apps/{app}/keystore` | backup metadata؛ نجی `.zip` اپ لوڈ یا بدلنا (≤10 MB)؛ حذف |
| GET | `/apps/{app}/keystore/download` | `.zip` واپس stream (`application/zip`، public URL کبھی نہیں) |
| GET | `/apps/{app}/builds` | builds؛ `?channel=` اور `?status=` سے چھانٹیں |
| GET | `/apps/{app}/builds/{build}` | build کی تفصیل |
| POST | `/apps/{app}/builds` | **بنڈل اپ لوڈ؛ queue میں جاتا ہے، 202 جواب** (`mandatory` فلیگ دستیاب) |
| PATCH | `/apps/{app}/builds/{build}` | `status`، `release_notes`، `mandatory` مقرر؛ نامکمل build کو active کرنے پر 422 `BUILD_NOT_READY` |
| POST | `/apps/{app}/builds/{build}/promote` | دوسرے چینل میں نقل (`target_channel`) |
| PATCH | `/apps/{app}/builds/{build}/rollout` | `rollout_percentage` (0 پر نئی فراہمی بند) یا `enabled` (روکنا/چلانا) |
| DELETE | `/apps/{app}/builds/{build}` | حذف؛ `builds.delete` permission درکار |
| GET · PUT | `/apps/{app}/update-floor` | ہر پلیٹ فارم کا کم از کم ورژن اور اس کی اٹکی ہوئی ڈیوائسز · ایک پلیٹ فارم مقرر کریں (`platform` اور ان میں سے کوئی بھی: `min_version`، `min_version_code`، `mode`، `first_run_wait_minutes`، `grace_starts`، `extension_grace_days`، `store_url`؛ جو نہ دیا جائے وہ برقرار رہتا ہے، `null` اسے ہٹا دیتا ہے) |
| GET | `/jobs/{jobId}` | queue میں موجود کام کی حالت |

مشین سے پڑھی جانے والی تفصیل (OpenAPI 3.1):
<https://docs.nativeupdate.com/openapi/public-api.json>

**Agents کے لیے اصل Markdown۔** public API، AI integration اور changelog صفحات `/raw/<name>.md` پر frontmatter کے بغیر بھی دستیاب ہیں۔ ان کی فہرست <https://docs.nativeupdate.com/raw/manifest.json> پر ہے؛ rendered HTML کھنگالنے کے بجائے API کے لیے ان فائلوں کو پڑھیں۔

### اپ لوڈ: ابھی 202، پھر ریلیز دستیاب

بنڈل پر دستخط اور اسٹوریج میں وقت لگتا ہے، اس لیے درخواست کھلی رکھنے کے بجائے اپ لوڈ **ہمیشہ queue** میں جاتا ہے۔ job ID ملتی ہے؛ job کو تب تک پڑھیں جب تک وہ `completed` یا `failed` نہ بتائے۔ job کے جواب میں `live` بلاک بتاتا ہے کہ سروس ہر تبدیلی کا اعلان کہاں کرتی ہے، اس لیے کلائنٹ timer پر پڑھنے کے بجائے سنتا ہے۔

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**Agents: `completed` کا انتظار کریں، اندازہ نہ لگائیں۔** 202 کا مطلب *قبول* ہے، *دستیاب* نہیں۔ job کے `completed` کہنے تک build، `processing` میں رہتا ہے اور ڈیوائسز اسے نہیں دیکھتیں۔ `failed` پر `error` پڑھیں؛ build دستیاب نہیں ہوتا اور مالک کو ای میل جاتی ہے۔ `live` ایک Supabase Realtime Broadcast چینل ہے: publishable کلید `key` کے ساتھ `realtime:<topic>` سے جڑیں، جڑنے کے بعد job ایک بار پڑھیں اور ہر اس `signal` پر دوبارہ پڑھیں جس کا `kind` `jobs` ہو۔ پیغام صرف اشارہ ہے؛ جواب job پڑھنے سے ملتا ہے۔ کسی دوسرے اکاؤنٹ کے ٹوکن یا سگنل نہ بھیجنے والے سرور کے لیے `live` کی قدر `null` ہوتی ہے: تب بڑھتے وقفوں پر پڑھیں (2 سیکنڈ، 4 سیکنڈ … 30 سیکنڈ)۔ عمل عموماً ایک منٹ سے کم میں مکمل ہوتا ہے، اور `npx native-update jobs status <id> --wait` یہ سب آپ کے لیے کرتا ہے۔

### برابر کی CLI کمانڈز

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### غلطیاں

ہر غلطی کی ساخت یکساں ہے:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| اسٹیٹس | Code | مطلب |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | ٹوکن غائب، غلط ساخت کا، نامعلوم، منسوخ یا مدت ختم |
| 403 | `TOKEN_PERMISSION_DENIED` | ٹوکن میں الگ سے دی جانے والی حذف permission نہیں (`builds.delete` / `apps.delete` / `keys.delete`؛ `details.required_permission` دیکھیں) |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | اندراج موجود نہیں **یا** ٹوکن کی ایپس سے باہر ہے؛ جان بوجھ کر ایک جیسا جواب |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | متصادم یا نامکمل پیشگی شرط |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | درخواست کی معنوی پابندی؛ ورژن بڑھائیں، جگہ خالی کریں، keystore ZIP کریں وغیرہ |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | rate limit؛ 120 درخواستیں/منٹ، 30 اپ لوڈ/گھنٹہ، ہر key کے عمل کی الگ حد (`Retry-After`) |

**404 کا مطلب ہمیشہ ’’موجود نہیں‘‘ نہیں۔** دائرے سے باہر رسائی پر جان بوجھ کر 404 آتا ہے تاکہ API سے موجودہ ایپس کا پتا نہ لگایا جا سکے۔ معلوم app ID پر 404 آئے تو ایپ غائب سمجھنے سے پہلے `GET /token` میں ٹوکن کی ایپ فہرست دیکھیں۔

## پلیٹ فارم کی ترتیب

### Android

پلگ اِن کی Gradle ترتیب میں Google Play App Update اور Play Review libraries شامل ہیں؛ پرانا `com.google.android.play:core` شامل نہ کریں۔ پس منظر جانچ کے لیے مشترکہ permissions اور worker ترتیب [Android رہنما](https://docs.nativeupdate.com/platforms/android/) میں دیکھیں۔

### iOS

اسٹور کھولنے اور review کے لیے مقامی APIs استعمال ہوتی ہیں۔ پس منظر جانچ کے لیے میزبان ایپ میں `BGTaskSchedulerPermittedIdentifiers` اور Background fetch صلاحیت درکار ہے؛ [iOS رہنما](https://docs.nativeupdate.com/platforms/ios/) دیکھیں۔

### Web

web عمل service worker کی رجسٹریشن چیک کرتا ہے اور بنڈل ڈاؤن لوڈ کر سکتا ہے۔ `applyUpdate()` تصدیق شدہ بنڈل محفوظ کر کے موجودہ صفحہ دوبارہ لوڈ کرتا ہے؛ یہ مقامی WebView میں فائلیں نصب نہیں کرتا اور نہ سائٹ کی تعینات شدہ فائلیں بدلتا ہے۔ Play اور App Store APIs متعلقہ مقامی پلیٹ فارم پر استعمال کریں۔

## سلامتی کے اصول

1. اپ ڈیٹ URLs کے لیے **ہمیشہ HTTPS** استعمال کریں۔
2. RSA key (`RSA-SHA256`، PKCS#1 v1.5) سے **دستخط کی تصدیق فعال** رکھیں۔
3. بنڈل کی سالمیت کے لیے **checksums** استعمال کریں۔
4. پروڈکشن سے پہلے **rollback** حالات آزمائیں۔
5. صحت مند اپ ڈیٹ کی غیر ضروری خودکار واپسی روکنے کے لیے **`notifyAppReady()` کال کریں**۔

## عام طریقے

### ایپ شروع ہونے پر جانچ

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### کام مکمل ہونے کے بعد review

```typescript
async function handleTaskComplete() {
  // صارف کا عام کام مکمل ہونے کے بعد کال کریں۔
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## مسئلہ حل کرنا

| مسئلہ | حل |
|-------|----------|
| اپ ڈیٹ لاگو نہیں ہوتی | کامیاب اپ ڈیٹ کے بعد `notifyAppReady()` کال کریں |
| دوبارہ آغاز پر rollback | پچھلی اپ ڈیٹ ناکام ہوئی؛ error logs دیکھیں |
| ڈاؤن لوڈ ناکام | نیٹ ورک اور سرور کے جواب کی ساخت دیکھیں |
| دستخط غلط | keys دوبارہ بنائیں اور بنڈل پر دوبارہ دستخط کریں |

## روابط

- [مکمل دستاویزات](https://docs.nativeupdate.com/)
- [API حوالہ](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [مثالی ایپس](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [CLI حوالہ](https://docs.nativeupdate.com/reference/cli/overview/)
- [سلامتی کی رہنمائی](https://docs.nativeupdate.com/concepts/security-model/)
