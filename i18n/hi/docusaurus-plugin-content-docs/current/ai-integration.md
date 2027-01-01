---
title: AI एकीकरण मार्गदर्शिका
description: Capacitor परियोजनाओं में native-update जोड़ने वाले AI विकास एजेंटों के लिए त्वरित संदर्भ।
sidebar_position: 9
mdx:
  format: md
---

Capacitor परियोजनाओं में native-update जोड़ने वाले AI विकास एजेंटों (Claude Code, Cursor, Copilot आदि) के लिए त्वरित संदर्भ।

## इंस्टॉलेशन {#installation}

```bash
yarn add native-update
```

## मुख्य अवधारणाएँ {#core-concepts}

Native Update में पाँच मुख्य सुविधाएँ हैं:

1. **Live Updates (OTA)** — ऐप स्टोर की मंज़ूरी के बिना JS/HTML/CSS अपडेट जारी करें।
2. **App Updates** — Google Play और App Store से मिलने वाले नेटिव ऐप अपडेट सँभालें।
3. **App Reviews** — ऐप के भीतर समीक्षा का अनुरोध करें।
4. **Background Update** — निर्धारित समय पर नेटिव उपलब्धता जाँच और वैकल्पिक सूचनाएँ।
5. **Update Floor** — वह सबसे पुराना वर्शन जिसे हर प्लेटफ़ॉर्म अब भी स्वीकार करता है; उससे नीचे ऐप ख़ुद को अपडेट करता है, फिर सूचना दिखाता है, और ब्लॉक मोड में पूरी स्क्रीन का ब्लॉक।

## त्वरित शुरुआत {#quick-start}

### बुनियादी सेटअप {#basic-setup}

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID issued by the dashboard; not the native package ID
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

### Live Updates (OTA) {#live-updates-ota}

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

### ऐप स्टोर अपडेट {#app-store-updates}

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

Android पर डाउनलोड शुरू करने से पहले `appUpdateReady` listener जोड़ें। अपडेट तैयार होने पर ऐप फिर शुरू करने का विकल्प दिखाएँ। व्यक्ति की सहमति के बाद ही `completeFlexibleUpdate()` चलाएँ। iOS पर App Store पेज खोलें।

### ऐप समीक्षाएँ {#app-reviews}

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### न्यूनतम वर्शन (परत 3) {#update-floor-layer-3}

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

न्यूनतम वर्शन सर्वर पर हर ऐप और प्लेटफ़ॉर्म के लिए तय होता है (`npx native-update floor set <app> --platform android --min-version 1.16.0`)। वेब को हमेशा `allow` मिलता है। उससे नीचे प्लगइन ख़ुद Play का तुरंत अपडेट और OTA जाँच चलाता है, पहली बार में `firstRunWaitMinutes` (10) तक इंतज़ार करता है, फिर `startsLeft` के साथ `notice` बताता है; गिनी गई शुरुआतें `graceStarts` (3) होने पर `mode: 'block'` में `block` बताता है। Tauri विंडो या ब्राउज़र एक्सटेंशन के लिए `native-update/update-floor` से `createUpdateFloor` इंपोर्ट करें (Capacitor इंपोर्ट नहीं होता), साथ में `tauriUpdateStep` / `extensionUpdateStep`; एक्सटेंशन शुरुआतों के बजाय `extensionGraceDays` (7) गिनते हैं। संचार का प्रारूप: `docs/protocol/CLIENT-PROTOCOL.md`, भाग 6।

**क्या दिखाएँ।** `opensLeft` बताता है कि रुकने से पहले ऐप और कितनी बार खुलेगा। observe मोड में, जो कभी नहीं रोकता, यह `null` है: बस कहें कि अपडेट बाकी है, कोई सीमा न बताएँ। `startsLeft` observe मोड में भी गिनता है, और उसकी आख़िरी शुरुआत पर ही ऐप रुकता है। एक्सटेंशन में `daysLeft` तभी बताएँ जब `mode` `block` हो।

**एक्सटेंशन और Tauri विंडो।** [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` या `/extension`) इंस्टॉल करें: यह सही समय पर जाँचता है और बताता है कि क्या दिखाना है। इसी पैकेज से ख़ुद चलाना हो तो अपना पेज तीसरे आर्ग्युमेंट में दें: `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` या `tauriUpdateNow(updater, openUrl, downloadUrl)`। सर्वर पर स्टोर लिंक न हो तो यही खुलता है; दोनों न हों तो Update Now के पास खोलने को कुछ नहीं होता।

## API संदर्भ {#api-reference}

### Live Update विधियाँ {#live-update-methods}

| विधि | विवरण | परिणाम |
|---|---|---|
| `sync(options?)` | Android और iOS पर अपडेट जाँचें; डाउनलोड और लागू करने के लिए अलग विधियाँ इस्तेमाल करें | `Promise<SyncResult>` |
| `download(options)` | किसी खास संस्करण को डाउनलोड करें | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | बंडल को ऐप का सक्रिय बंडल बनाएँ: `'now'` (डिफ़ॉल्ट) तुरंत बदलता है; `'next-start'` (4.4.5+) अगले नए लॉन्च के लिए तैयार रखता है | `Promise<void>` |
| `reload()` | मौजूदा बंडल के साथ ऐप फिर लोड करें | `Promise<void>` |
| `reset()` | मूल बंडल पर लौटें | `Promise<void>` |
| `current()` | सक्रिय बंडल की जानकारी लें | `Promise<BundleInfo>` |
| `list()` | सभी डाउनलोड किए हुए बंडल देखें | `Promise<BundleInfo[]>` |
| `delete(options)` | बंडल हटाएँ | `Promise<void>` |
| `notifyAppReady()` | अपडेट को स्थिर चिह्नित करें | `Promise<void>` |
| `getLatest()` | नवीनतम संस्करण जाँचें | `Promise<LatestVersion>` |
| `setChannel(channel)` | अपडेट चैनल बदलें | `Promise<void>` |
| `setUpdateUrl(url)` | अप्रचलित, कोई प्रभाव नहीं; रीसेट करके फिर शुरू करें | `Promise<void>` |

### App Update विधियाँ {#app-update-methods}

| विधि | विवरण | परिणाम |
|---|---|---|
| `getAppUpdateInfo()` | ऐप स्टोर अपडेट की जानकारी लें | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | तत्काल अपडेट शुरू करें | `Promise<void>` |
| `startFlexibleUpdate()` | पृष्ठभूमि में डाउनलोड शुरू करें | `Promise<void>` |
| `completeFlexibleUpdate()` | डाउनलोड किया हुआ अपडेट इंस्टॉल करें | `Promise<void>` |
| `openAppStore(options?)` | ऐप स्टोर का पृष्ठ खोलें | `Promise<void>` |

### App Review विधियाँ {#app-review-methods}

| विधि | विवरण | परिणाम |
|---|---|---|
| `requestReview()` | ऐप के भीतर समीक्षा का अनुरोध करें | `Promise<ReviewResult>` |
| `canRequestReview()` | समीक्षा अनुरोध की पात्रता जाँचें | `Promise<CanRequestReviewResult>` |

### न्यूनतम वर्शन की विधियाँ {#update-floor-methods}

| विधि | विवरण | परिणाम |
|---|---|---|
| `checkUpdateFloor({ trigger })` | न्यूनतम वर्शन पढ़कर फ़ैसला करें; `trigger` का मान `cold-start` या `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | पिछला फ़ैसला, बिना अनुरोध के | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | सूचना अगली शुरुआत तक छिपाएँ (ब्लॉक स्क्रीन कभी नहीं) | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | अपडेट के लिए स्टोर पेज खोलें | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | न्यूनतम वर्शन की सहेजी स्थिति मिटाएँ (परीक्षण के लिए) | `Promise<void>` |

## कॉन्फ़िगरेशन विकल्प {#configuration-options}

`configure()` नेस्टेड `UpdateConfig` लेता है — हर सुविधा के लिए एक वैकल्पिक अनुभाग:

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

हर अनुभाग के सभी फ़ील्ड `src/definitions.ts` या [कॉन्फ़िगरेशन मार्गदर्शिका](https://docs.nativeupdate.com/reference/sdk/core/config/) में देखें।

## इवेंट लिसनर {#event-listeners}

उपलब्ध इवेंट (`payload` प्रकारों के लिए `src/definitions.ts` देखें):

| इवेंट | कब आता है |
|---|---|
| `downloadProgress` | OTA बंडल का डाउनलोड आगे बढ़ने पर (`{ percent, bytesDownloaded, totalBytes, bundleId }`) |
| `updateStateChanged` | OTA बंडल की स्थिति बदलने पर (pending → downloading → ready → active/failed) |
| `backgroundUpdateProgress` | पृष्ठभूमि अपडेट का चरण आगे बढ़ने पर |
| `backgroundUpdateNotification` | पृष्ठभूमि अपडेट की सूचना दिखने या उस पर टैप होने पर |
| `appUpdateStateChanged` / `appUpdateProgress` | नेटिव ऐप स्टोर अपडेट की स्थिति या प्रगति बदलने पर |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | ऐप स्टोर अपडेट के चरणों पर |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | उपयोगकर्ता के ऐप अपडेट सूचना से इंटरैक्ट करने पर |
| `updateFloorChanged` | न्यूनतम वर्शन पर नया फ़ैसला होने पर (`UpdateFloorStatus`: `verdict`, `opensLeft`, `startsLeft`, `daysLeft`, `noticeDismissed`, …) |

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

## अपडेट चैनल {#update-channels}

| चैनल | आम उपयोग |
|---|---|
| `development` | आंतरिक बिल्ड और परीक्षण बंडल |
| `staging` | रिलीज़ की जाँच |
| `production` | वास्तविक उपयोगकर्ता |

चैनल का नाम अपने आप जाँच की आवृत्ति या इंस्टॉल नीति तय नहीं करता। नेटिव ऐप तय करता है कि `checkForUpdate()`, `downloadUpdate()` और `applyUpdate()` कब चलाने हैं।

## बैकएंड की आवश्यकताएँ {#backend-requirements}

सबसे आसान तरीका: [nativeupdate.com](https://nativeupdate.com) पर होस्ट किया गया बैकएंड इस्तेमाल करें। मुफ़्त डैशबोर्ड में ऐप दर्ज करें, बंडल अपलोड करें और `serverUrl` तथा API key लें। अपना सर्वर चलाने पर उसे यह अनुबंध लागू करना होगा ([सर्वर आवश्यकताएँ](https://docs.nativeupdate.com/backend/overview/)):

### GET {serverUrl}/v1/updates/check?channel={channel}

प्लगइन ये अनुरोध हेडर भेजता है: `X-API-Key`, `X-Device-ID`, `X-Current-Version`, `X-Platform` और, उपलब्ध होने पर, `X-App-Version`। नेटिव बिल्ड क्लाइंट पहचान वाले हेडर भी भेजते हैं: `X-Android-Package`, `X-Android-Cert-Sha256`/`-Sha1`, `X-Ios-Bundle-Id`। नीचे “API key को अपने क्लाइंट तक सीमित करें” देखें।

अपडेट न होने पर उत्तर `available: false` वाला `200` होता है; अपडेट मिलने पर `200` में ऐसा उत्तर आता है:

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

`downloadUrl` ऐसी HTTPS URL होनी चाहिए जो बंडल की zip फ़ाइल लौटाए।

न्यूनतम वर्शन उसी कुंजी पर डिवाइस के लिए तीन रूट जोड़ता है: `GET /v1/update-floor?platform=`, जिसका जवाब `{"floor": {...}}` या `{"floor": null}` होता है, और `POST /v1/update-floor/reports` तथा `/v1/update-floor/recovered`। जिस सर्वर में ये न हों, वह हर ऐप को `allow` पर रहने देता है। प्रारूप: `docs/protocol/CLIENT-PROTOCOL.md`, भाग 6।

## API key को अपने क्लाइंट तक सीमित करें {#lock-your-api-key-to-your-clients-restrictions}

`nu_app_…` API key आपके ऐप के **अंदर** भेजी जाती है। केवल इसे छिपाने के लिए अपना बैकएंड बनाने की ज़रूरत नहीं। डैशबोर्ड में **Apps → API Keys → Restrictions** पर हर key को उसके अनुमत क्लाइंट तक सीमित करें:

- **Web** — अनुमत origin: सटीक `https://app.example.com` या `https://*.example.com` wildcard। ब्राउज़र `Origin` हेडर जोड़ता है, इसलिए वेब ऐप अपडेट API को सीधे कॉल कर सकता है। ब्राउज़र के बाहर कोई क्लाइंट यह हेडर बना सकता है। Origin प्रतिबंध सामान्य ब्राउज़र उपयोग सीमित करता है, कॉलर की पहचान का प्रमाण नहीं है। `/v1/*` API CORS की अनुमति देता है; हर key का प्रतिबंध सर्वर पर जाँचा जाता है।
- **Android** — package name और signing certificate के SHA-256/SHA-1 से अनुमत ऐप तय करें (`keytool -list -printcert`; upload key और Play App Signing certificate दोनों जोड़ें)।
- **iOS** — bundle identifier से अनुमत ऐप तय करें।

बिना प्रतिबंध वाली key कहीं से भी काम करती है (डिफ़ॉल्ट)। प्रतिबंध पूरा न करने वाले क्लाइंट को `403 { error: { code: "API_KEY_RESTRICTED", … } }` मिलता है।

नेटिव अपडेट जाँच में प्लगइन आवश्यक हेडर अपने आप भेजता है। अपना **fetch** चलाने पर पहले पहचान पढ़ें, फिर हेडर जोड़ें:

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

**सीमाएँ स्पष्ट रखें:** Android/iOS प्रतिबंध केवल **native-update ≥ 3.2.0** से बने ऐप में लागू होते हैं। पुराने बिल्ड पहचान नहीं भेजते और Android/iOS प्रतिबंध उन्हें रोक देते हैं; वेब प्रतिबंध किसी भी संस्करण पर काम करते हैं। नेटिव पहचान हेडर **क्लाइंट के बताए हुए** हैं, Google Maps API key के ऐप प्रतिबंधों की तरह। वे दूसरी साइट पर key के साधारण पुनः उपयोग और quota के दुरुपयोग को रोकते हैं, लेकिन जानबूझकर हेडर दोहराने वाले हमलावर को नहीं। ब्राउज़र में केवल वेब `Origin` हेडर ब्राउज़र नियंत्रित करता है; उसके बाहर इसे भी बनाया जा सकता है।

## CLI उपकरण {#cli-tools}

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

बने हुए बंडल को डैशबोर्ड, सार्वजनिक प्रबंधन API या नीचे दिए `deploy` कमांड से अपलोड करें।

## सार्वजनिक प्रबंधन API (access tokens) {#public-management-api-access-tokens}

डैशबोर्ड में उपलब्ध हर काम — ऐप बनाना और कॉन्फ़िगर करना, API key जारी करना या बदलना, signing key सँभालना, keystore का बैकअप, बंडल अपलोड करना, प्रकाशित करना, दूसरे चैनल में भेजना और rollout बदलना — HTTP API से भी किया जा सकता है। इससे CI, स्क्रिप्ट या एजेंट के ज़रिए ऐप का पूरा जीवनचक्र चलाएँ।

**टोकन के दो प्रकार हैं। इन्हें एक-दूसरे की जगह इस्तेमाल नहीं किया जा सकता।**

| टोकन | प्रीफ़िक्स | उपयोगकर्ता | कहाँ रखा जा सकता है |
|---|---|---|---|
| ऐप API key | `nu_app_…` | आपके ऐप में प्लगइन (`/api/v1/updates/check`) | ऐप के साथ भेजें; क्लाइंट प्रतिबंध लगाएँ। |
| **Access token** | `nu_pat_…` | **आप, CI या एजेंट** (`/api/public/v1/*`) | **केवल सर्वर या CI के secret में; ब्राउज़र या रिपॉज़िटरी में कभी नहीं।** |

Access token उपयोगकर्ता स्तर का secret है जिस पर origin प्रतिबंध नहीं होता। जिसके पास यह टोकन है, वह इसके दायरे के ऐप सँभाल सकता है। इसे पासवर्ड की तरह सुरक्षित रखें।

**बनाने के लिए:** डैशबोर्ड → **Access Tokens** → *New token*। जिन ऐप को टोकन सँभालेगा उन्हें चुनें, या अपने मौजूदा और भविष्य के सभी ऐप के लिए **All apps** चालू करें। हटाने की अनुमतियाँ (builds, apps, keys) केवल ज़रूरत होने पर दें। उसी पृष्ठ से टोकन कभी भी कॉपी किया जा सकता है।

**Access token केवल डैशबोर्ड से बनाए जाते हैं।** टोकन बनाने, बदलने या हटाने का API endpoint नहीं है। लीक हुआ टोकन दूसरा टोकन जारी नहीं कर सकता या अपना दायरा बढ़ा नहीं सकता। `GET /token` से `all_apps` और टोकन की ऐप सूची मिलती है।

### प्रमाणीकरण {#authenticate}

```
Authorization: Bearer nu_pat_…
```

Base URL: `https://api.nativeupdate.com/api/public/v1`। यदि आपका transport `Authorization` हेडर पहले से इस्तेमाल करता है, तो `X-Access-Token: nu_pat_…` भी चलेगा।

**यहाँ से शुरू करें।** `GET /token` एजेंट को बताता है कि वह कौन है और किन ऐप पर काम कर सकता है; ऐप ID अनुमान से लेने की ज़रूरत नहीं।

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

### Endpoint {#endpoints}

`{app}` में संख्यात्मक ID **या** `app_id` की string दी जा सकती है। `app_id` सर्वर से बना UUID होता है, जैसे `550e8400-e29b-41d4-a716-446655440000`।

| विधि | पथ | कार्य |
|---|---|---|
| GET | `/token` | टोकन की जानकारी, उसका `all_apps` विकल्प और उसकी ऐप सूची |
| GET · POST | `/apps` | ऐप सूची; **नया ऐप बनाना** (सीमित दायरे के टोकन से अपने आप जोड़ता है) |
| GET · PATCH · DELETE | `/apps/{app}` | विवरण; नाम/platform/description बदलना; हटाना (`apps.delete` आवश्यक, संबंधित डेटा भी हटेगा) |
| GET · POST | `/apps/{app}/api-keys` | सुरक्षित फ़ील्ड वाली key सूची; नई key (`plaintext_key` एक बार लौटती है; अधिकतम 3 सक्रिय) |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | Key विवरण; हटाना (`keys.delete` आवश्यक) |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | नया secret; फिर plaintext पढ़ना (पुरानी key पर 409 `PLAINTEXT_UNAVAILABLE`) |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Origins/Android/iOS प्रतिबंध; खाली body से प्रतिबंध हटते हैं |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | तुरंत निष्क्रिय करना; बाद में हटाने के लिए चिह्नित करना |
| GET · POST | `/apps/{app}/signing-key` | Public key और fingerprint (`{configured:false}` यदि नहीं है); बनाना (मौजूद होने पर 409 `SIGNING_KEY_EXISTS`) |
| POST | `/apps/{app}/signing-key/rotate` | Key बदलना (सक्रिय key न होने पर 409 `NO_ACTIVE_SIGNING_KEY`) |
| GET · POST · DELETE | `/apps/{app}/keystore` | बैकअप जानकारी; निजी `.zip` अपलोड/बदलना (≤10 MB); हटाना |
| GET | `/apps/{app}/keystore/download` | `.zip` डाउनलोड (`application/zip`; कभी सार्वजनिक URL नहीं) |
| GET | `/apps/{app}/builds` | बिल्ड सूची; `?channel=` और `?status=` फ़िल्टर |
| GET | `/apps/{app}/builds/{build}` | बिल्ड विवरण |
| POST | `/apps/{app}/builds` | **बंडल अपलोड; कतार में जाता है और 202 लौटता है** (`mandatory` समर्थित) |
| PATCH | `/apps/{app}/builds/{build}` | `status`, `release_notes`, `mandatory` बदलना (तैयार न हुए बिल्ड को active करने पर 422 `BUILD_NOT_READY`) |
| POST | `/apps/{app}/builds/{build}/promote` | दूसरे चैनल में कॉपी (`target_channel`) |
| PATCH | `/apps/{app}/builds/{build}/rollout` | `rollout_percentage` (0 से रुकता है) और/या `enabled` (रोकना/फिर चलाना) |
| DELETE | `/apps/{app}/builds/{build}` | हटाना; `builds.delete` अनुमति चाहिए |
| GET · PUT | `/apps/{app}/update-floor` | हर प्लेटफ़ॉर्म का न्यूनतम वर्शन और उसके अटके डिवाइस · एक प्लेटफ़ॉर्म तय करें (`platform` और इनमें से कोई भी: `min_version`, `min_version_code`, `mode`, `first_run_wait_minutes`, `grace_starts`, `extension_grace_days`, `store_url`; जो न दिया जाए वह वैसा ही रहता है, `null` उसे हटा देता है) |
| GET | `/jobs/{jobId}` | कतार के काम की स्थिति |

मशीन से पढ़ने योग्य विवरण (OpenAPI 3.1): <https://docs.nativeupdate.com/openapi/public-api.json>

**एजेंटों के लिए Raw Markdown।** सार्वजनिक API, AI एकीकरण और changelog पृष्ठ `/raw/<name>.md` पर frontmatter के बिना भी मिलते हैं। सूची <https://docs.nativeupdate.com/raw/manifest.json> में है। Rendered HTML से डेटा निकालने के बजाय इन्हीं फ़ाइलों से API लागू करें।

### अपलोड: अभी 202, थोड़ी देर में लाइव {#upload-202-now-live-in-a-moment}

बंडल पर हस्ताक्षर करने और उसे रखने में अनुरोध को खुला रखने से अधिक समय लगता है, इसलिए अपलोड **हमेशा कतार में जाता है**। आपको job ID मिलती है; job को तब तक पढ़ें जब तक वह `completed` या `failed` न बताए। Job के जवाब में `live` ब्लॉक होता है, जो बताता है कि सेवा हर बदलाव की घोषणा कहाँ करती है, इसलिए क्लाइंट तय अंतराल पर पढ़ने के बजाय सुनता है।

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

**एजेंट: `completed` का इंतज़ार करें, अनुमान न लगाएँ।** `202` का मतलब *स्वीकार किया गया* है, *लाइव* नहीं। Job के `completed` होने तक बिल्ड `processing` रहता है और डिवाइस उसे नहीं देखते। `failed` पर `error` पढ़ें; बिल्ड लाइव नहीं होगा और मालिक को ईमेल भेजा जाएगा। `live` एक Supabase Realtime Broadcast चैनल है: publishable कुंजी `key` के साथ `realtime:<topic>` से जुड़ें, जुड़ने के बाद job एक बार पढ़ें और हर उस `signal` पर फिर पढ़ें जिसका `kind` `jobs` हो। संदेश केवल इशारा है; जवाब job को पढ़ने से मिलता है। किसी दूसरे खाते के टोकन या सिग्नल न भेजने वाले सर्वर के लिए `live` का मान `null` होता है: तब बढ़ते अंतराल पर पढ़ें (2 सेकंड, 4 सेकंड … 30 सेकंड)। आम तौर पर काम एक मिनट से कम में पूरा होता है, और `npx native-update jobs status <id> --wait` यह सब आपके लिए करता है।

### CLI में वही काम {#cli-equivalents}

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

### त्रुटियाँ {#errors}

हर त्रुटि का एक ही envelope है:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| स्थिति | कोड | अर्थ |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | टोकन नहीं है, प्रारूप गलत है, अज्ञात है, रद्द हो गया है या अवधि समाप्त हुई है |
| 403 | `TOKEN_PERMISSION_DENIED` | टोकन को हटाने की वैकल्पिक अनुमति नहीं मिली (`builds.delete` / `apps.delete` / `keys.delete`; `details.required_permission` देखें) |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | संसाधन नहीं है **या** इस टोकन के ऐप दायरे से बाहर है; दोनों जानबूझकर एक जैसे उत्तर देते हैं |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | कोई आवश्यक पूर्वशर्त अधूरी है या टकराव है |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | अनुरोध का अर्थ मान्य नहीं (संस्करण बढ़ाएँ, जगह बनाएँ, keystore zip करें आदि) |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | दर सीमा: 120 अनुरोध/मिनट; 30 अपलोड/घंटा; प्रति key कार्रवाई की सीमा (`Retry-After`) |

**404 का मतलब हमेशा “हट गया” नहीं होता।** ऐप खोजे न जा सकें, इसलिए दायरे से बाहर की त्रुटियाँ भी जानबूझकर 404 देती हैं। किसी ज्ञात ऐप ID पर 404 मिलने पर ऐप के गायब होने का निष्कर्ष निकालने से पहले `GET /token` से टोकन की ऐप सूची जाँचें।

## प्लेटफ़ॉर्म के अनुसार सेटअप {#platform-specific-setup}

### Android

प्लगइन के Gradle कॉन्फ़िगरेशन में Google Play App Update और Play Review लाइब्रेरी शामिल हैं। पुराना `com.google.android.play:core` artifact न जोड़ें। पृष्ठभूमि जाँच के लिए मर्ज की हुई permissions और worker सेटअप [Android मार्गदर्शिका](https://docs.nativeupdate.com/platforms/android/) में देखें।

### iOS

Store पर भेजना और समीक्षा अनुरोध नेटिव API इस्तेमाल करते हैं। पृष्ठभूमि जाँच के लिए host ऐप में `BGTaskSchedulerPermittedIdentifiers` और Background fetch capability चाहिए; [iOS मार्गदर्शिका](https://docs.nativeupdate.com/platforms/ios/) देखें।

### Web

वेब कार्यान्वयन service worker registration के अपडेट जाँच सकता है और बंडल डाउनलोड API देता है। इसका `applyUpdate()` सत्यापित बंडल दर्ज करके मौजूदा पृष्ठ फिर लोड करता है। यह किसी नेटिव WebView में assets इंस्टॉल नहीं करता और साइट की तैनात फ़ाइलें नहीं बदलता। Android Play और iOS App Store के प्रवाह संबंधित नेटिव प्लेटफ़ॉर्म पर ही रखें।

## सुरक्षा के अच्छे अभ्यास {#security-best-practices}

1. अपडेट URL के लिए **हमेशा HTTPS** इस्तेमाल करें।
2. RSA key (`RSA-SHA256`, PKCS#1 v1.5) से **हस्ताक्षर सत्यापन चालू रखें**।
3. बंडल की अखंडता जाँचने के लिए **checksum इस्तेमाल करें**।
4. Production से पहले **rollback की जाँच करें**।
5. स्थिर अपडेट का अपने आप rollback रोकने के लिए **`notifyAppReady()` लागू करें**।

## सामान्य उदाहरण {#common-patterns}

### ऐप शुरू होने पर जाँच {#check-on-app-start}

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

### काम पूरा होने के बाद समीक्षा अनुरोध {#review-after-a-completed-task}

```typescript
async function handleTaskComplete() {
  // Call only after the user finishes an ordinary task in your app.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## समस्या निवारण {#troubleshooting}

| समस्या | समाधान |
|---|---|
| अपडेट लागू नहीं हो रहा | सफल अपडेट के बाद `notifyAppReady()` चलाएँ |
| फिर शुरू करने पर rollback | पिछला अपडेट क्रैश हुआ; त्रुटि लॉग जाँचें |
| डाउनलोड विफल | नेटवर्क और सर्वर उत्तर का प्रारूप जाँचें |
| हस्ताक्षर अमान्य | Key फिर बनाएँ और बंडल पर दोबारा हस्ताक्षर करें |

## लिंक {#links}

- [पूरे दस्तावेज़](https://docs.nativeupdate.com/)
- [API संदर्भ](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [उदाहरण ऐप](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [CLI संदर्भ](https://docs.nativeupdate.com/reference/cli/overview/)
- [सुरक्षा मार्गदर्शिका](https://docs.nativeupdate.com/concepts/security-model/)
