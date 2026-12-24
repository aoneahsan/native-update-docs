---
sidebar_position: 2
title: त्वरित शुरुआत
description: लगभग पाँच मिनट में native-update से पहला OTA अपडेट भेजें—इंस्टॉल, कॉन्फ़िगर, सिंक और डाउनलोड प्रगति इवेंट सुनें।
keywords: [native-update quick start, capacitor OTA quick start, first OTA update, capacitor live update tutorial]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# त्वरित शुरुआत

यह गाइड SDK को होस्टेड सेवा या वर्तमान अपडेट अनुबंध वाले दूसरे HTTPS बैकएंड से जोड़ती है। अंत में आपका Capacitor ऐप अपडेट जाँचेगा, बंडल डाउनलोड करेगा, हस्ताक्षर सत्यापित करेगा और लागू करेगा।

:::info पहले से क्या चाहिए
आपने [इंस्टॉलेशन](./installation.md) पूरा किया है। Capacitor 9 प्रोजेक्ट कम से कम एक डिवाइस या सिम्युलेटर पर चलता है।
:::

## क्या बनाएँगे

```mermaid
sequenceDiagram
    participant App as आपका Capacitor ऐप
    participant SDK as native-update SDK
    participant Server as अपडेट सर्वर
    Note over App,SDK: ऐप शुरू होता है
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: चेकसम और हस्ताक्षर की जाँच
    SDK->>App: 'updateStateChanged' भेजता है
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: नया बंडल शुरू होने पर notifyAppReady()
```

## चरण 1 — प्लगइन कॉन्फ़िगर करें (`~30 sec`)

इसे ऐप के प्रवेश फ़ाइल (`src/main.ts`, `src/main.tsx`, `App.vue` या जहाँ ऐप शुरू होता है) में जोड़ें:

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id issued by the backend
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

शुरुआत पर `initialize()` एक बार बुलाएँ। उसके बाद कॉन्फ़िगरेशन लॉक हो जाता है; अलग मान से फिर शुरू करने से पहले `reset()` बुलाएँ। यहाँ `appId` बैकएंड की दी UUID है, नेटिव पैकेज पहचानकर्ता नहीं।

:::tip अभी अपना सर्वर नहीं है?
होस्टेड [Native Update सेवा](https://nativeupdate.aoneahsan.com) लें और `serverUrl` को `https://nativeupdatebe.aoneahsan.com/api` करें। या विश्वसनीय HTTPS पते पर पूरा अनुबंध लागू करने वाला अपना सर्वर रखें। `setUpdateUrl()` जानबूझकर पुराना, निष्क्रिय मेथड है; HTTPS सर्वर initialization के समय चुनें।
:::

## चरण 2 — SDK को सफल शुरुआत बताएँ (`~30 sec`)

ऐप के पहले उपयोगी रेंडर (राउटर तैयार, स्प्लैश बंद आदि) के बाद SDK को बताएँ कि मौजूदा बंडल सही है। पुष्टि बिना लगातार असफल नई शुरुआतों पर अपने आप रोलबैक हो सकता है।

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## चरण 3 — जाँचें, डाउनलोड करें और इवेंट सुनें (`~1 min`)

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

## चरण 4 — अपडेट लागू करें (`~30 sec`)

ऐप की स्थिति के अनुसार डाउनलोड बंडल लगाने का समय चुनें:

| तरीका | नया बंडल कब चलता है | कब उपयोगी है |
|---|---|---|
| **अभी लागू करें** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | ऐप अभी सत्यापित बंडल पर जाता है। | उपयोगकर्ता का बिना सहेजा काम न हो। |
| **अगली शुरुआत के लिए तैयार करें** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | अगली पूरी शुरुआत में सत्यापित बंडल लोड होता है। | काम रीलोड बिना पूरा होना चाहिए। |

चरण 3 का उदाहरण अभी लागू करता है। अगली शुरुआत पर करना हो तो `applyUpdate()` की जगह `set({ ...bundle, applyOn: 'next-start' })` चलाएँ। नया बंडल शुरू होने के बाद `notifyAppReady()` बुलाएँ।

## चरण 5 — बंडल बनाएँ और प्रकाशित करें (`~3 min`)

यह चरण मानता है कि वेब ऐप पहले से `dist/`, `build/` या `www/` में बना है। होस्टेड `deploy` से पहले डैशबोर्ड में मैनेजमेंट एक्सेस टोकन बनाएँ और शेल या CI गुप्त भंडार से `NATIVE_UPDATE_TOKEN` दें। यह डिवाइस की ऐप API कुंजी से अलग है।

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

पूरी कमांड सूची [CLI संदर्भ](/reference/cli/overview) में है।

## सत्यापित करें

1. ऊपर चरण 5 में बंडल का `version` बढ़ाएँ, जैसे `1.0.0` से `1.0.1`।
2. ऐप फिर खोलें।
3. `installAvailableUpdate()` चलाएँ और चरण 3 के डाउनलोड प्रगति लॉग देखें।
4. नए बंडल पर `notifyAppReady()` चलने के बाद नया संस्करण स्थायी हो जाता है।

कुछ न चले तो समस्या दर्ज करने से पहले नीचे [आम त्रुटियाँ](#common-errors) देखें।

---

## आम त्रुटियाँ {#common-errors}

| त्रुटि कोड | अर्थ | सुधार |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` तक नहीं पहुँच सके। | डिवाइस या सिम्युलेटर से URL खुलता है या नहीं देखें; iOS App Transport Security साधारण HTTP रोकती है। |
| `VERIFICATION_ERROR` | चेकसम नहीं मिला। | हस्ताक्षर के बाद बंडल बदला है। फिर हस्ताक्षर और अपलोड करें। |
| `SIGNATURE_ERROR` | सार्वजनिक कुंजी से हस्ताक्षर सत्यापित नहीं हुआ। | `initialize()` की सार्वजनिक कुंजी का `bundle sign` की निजी कुंजी से मेल जाँचें। |
| `QUOTA_EXCEEDED` | स्थानीय कैश भरा है। | पुराने बंडल हटाने के लिए `NativeUpdate.delete()` बुलाएँ। |
| `PERMISSION_DENIED` | ऐप फ़ाइल सिस्टम में लिख नहीं सका। | रनटाइम में Capacitor का `@capacitor/filesystem` प्लगइन चाहिए; यह Capacitor core निर्भरता के साथ आता है। |

हर त्रुटि कोड और उससे जुड़ी exception श्रेणी [त्रुटि कोड संदर्भ](/reference/sdk/security/error-codes) में है।

---

## अब आपके ऐप में क्या है

इन चरणों के बाद ऐप:

- `installAvailableUpdate()` चलने पर अपडेट जाँचता है;
- ऊपर की अग्रभूमि प्रक्रिया में UI रोके बिना डाउनलोड करता है;
- बंडल लागू करने से पहले क्रिप्टोग्राफ़िक सत्यापन करता है;
- `notifyAppReady()` से पहले बंडल क्रैश हो तो अपने आप लौटता है;
- “अपडेट लागू करने के लिए अभी फिर शुरू करें” UI से जोड़ने योग्य इवेंट देता है।

यह त्वरित शुरुआत आगे की चीज़ें नहीं समझाती, पर बाकी दस्तावेज़ समझाते हैं:

- **चैनल प्रबंधन** — `production`, `staging`, `beta` और अपने चैनल ([गाइड](/how-to/manage-channels))।
- **बैकग्राउंड जाँच** — ऐप बंद होने पर OS द्वारा निर्धारित उपलब्धता जाँच; वर्तमान वर्कर बंडल डाउनलोड या इंस्टॉल नहीं करते ([संदर्भ](/reference/sdk/background-update/overview))।
- **ऐप-भीतर स्टोर अपडेट** — उपयोगकर्ता को App Store या Play Store तक ले जाना ([संदर्भ](/reference/sdk/app-update/overview))।
- **ऐप-भीतर समीक्षा अनुरोध** — उचित समय पर नेटिव रेटिंग शीट माँगना ([संदर्भ](/reference/sdk/app-review/overview))।
- **प्रोडक्शन बैकएंड** — होस्टेड सेवा या अपना सर्वर ([बैकएंड परिचय](/backend/overview))।

सब कुछ साथ चलता देखना हो तो [सैंपल प्रोजेक्ट](https://github.com/aoneahsan/native-update-examples) चलाएँ: एक Capacitor ऐप और उसे अपडेट देने वाला Express सर्वर।

---

<div className="nu-author-card">
यह गाइड Native Update टीम ने बनाई और संभालती है। सवाल है? <a href="https://nativeupdate.aoneahsan.com/contact">हमसे संपर्क करें</a>।
</div>
