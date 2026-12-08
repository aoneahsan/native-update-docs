---
sidebar_position: 2
title: Core — कॉन्फ़िगरेशन (PluginInitConfig)
description: ऐप शुरू होने पर NativeUpdate.initialize() को दिए PluginInitConfig के सभी फ़ील्ड — सर्वर, सुरक्षा, Live Update, App Update और समीक्षा।
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update config, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — कॉन्फ़िगरेशन (`PluginInitConfig`)

[`NativeUpdate.initialize()`](./lifecycle.md#initialize) को `PluginInitConfig` का सपाट ऑब्जेक्ट दिया जाता है। इसमें सर्वर कनेक्शन, सुरक्षा, Live Update, App Update और समीक्षा के फ़ील्ड हैं। TypeScript में फ़ील्ड वैकल्पिक हैं, लेकिन होस्ट की गई अपडेट सेवा चलाने के लिए `appId`, `serverUrl`, `apiKey` और signing `publicKey` चाहिए।

```typescript
import type { PluginInitConfig } from 'native-update';
```

हर सुविधा के अलग कॉन्फ़िगरेशन (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig`, `SecurityConfig`) के लिए उनके संदर्भ पृष्ठ देखें। `initialize()` सपाट `PluginInitConfig` लेता है; पहली बार शुरू होने से पहले `configure()` अलग `UpdateConfig` को बदल सकता है।

Android पर 5.0.1 से प्लगइन `capacitor.config.ts` के `plugins.NativeUpdate` फ़ील्ड भी पढ़ता है। पूरा नेटिव कॉन्फ़िगरेशन ब्लॉक JavaScript चलने से पहले प्लगइन शुरू कर देता है; `initialize()` हर फ़ील्ड का मान अलग से बदल सकता है। यह ब्लॉक ऐप के binary में शामिल होता है, इसलिए ऐप API key को डैशबोर्ड में उसी Android package और signing certificate तक सीमित करें। Web build `initialize()` को दिए मान इस्तेमाल करते हैं।

---

## सर्वर और कनेक्शन {#server-connection}

### `appId`

अनिवार्य `string`; डिफ़ॉल्ट नहीं। Native Update बैकएंड से मिली ऐप की **UUID**। इससे डिवाइस के लिए उपलब्ध बंडल पहचाने जाते हैं। यह `capacitor.config.ts` की नेटिव package ID से अलग है।

### `serverUrl`

Production में अनिवार्य `string`; डिफ़ॉल्ट नहीं। अपडेट सर्वर का HTTPS मूल URL। शुरू होते समय साधारण HTTP अस्वीकार होता है।

### `baseUrl`

वैकल्पिक `string`; डिफ़ॉल्ट `serverUrl`। अपडेट सर्वर URL का पुराना नाम। नए SDK में `serverUrl` इस्तेमाल करें। बंडल डाउनलोड URL अपडेट उत्तर से मिलती है और `allowedHosts` सेट हो तो उससे जाँची जाती है।

### `apiKey`

होस्ट की गई सेवा, या अपनी key जाँचने वाले सर्वर, के लिए अनिवार्य `string`; डिफ़ॉल्ट नहीं। डैशबोर्ड से मिली ऐप की API key। बैकएंड के हर अनुरोध में `X-API-Key` हेडर के रूप में भेजी जाती है।

:::warning अलग से सहेजी नहीं जाती
प्लगइन API key को अपनी preferences में **अलग से नहीं** सहेजता। हर वेब शुरुआत पर key दें, या उसे Android Capacitor कॉन्फ़िगरेशन ब्लॉक में रखें। इसे क्लाइंट credential मानें और डैशबोर्ड में प्रतिबंध लगाएँ।
:::

### `allowedHosts`

वैकल्पिक `string[]`; डिफ़ॉल्ट `[]` यानी सभी HTTPS host स्वीकार। बंडल और delta patch डाउनलोड के अनुमत hostname की सूची। सूची भरी हो तो हर डाउनलोड URL उससे मिलती है; अंतर पर `INSECURE_URL` मिलता है। शुरू होने के बाद सर्वर सेटिंग लॉक है और `setUpdateUrl()` अप्रचलित, निष्क्रिय है।

---

## Live Update व्यवहार {#live-update-behaviour}

ये सपाट फ़ील्ड `initialize()` में Live Update सेट करते हैं। अलग [`LiveUpdateConfig`](../live-update/config.md) को पहली शुरुआत से पहले `configure({ liveUpdate: ... })` में दें।

### `channel`

वैकल्पिक `string`; डिफ़ॉल्ट सर्वर पर `'production'` का प्रचलन। डिवाइस का रिलीज़ चैनल।

### `autoCheck`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। संगतता के लिए। नेटिव `sync()` नियमित जाँच शेड्यूल नहीं करता। Foreground परिणाम चाहिए तो ऐप लॉन्च या resume से `checkForUpdate()` चलाएँ।

### `autoUpdate`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। पुराना विकल्प केवल कॉन्फ़िगरेशन में बना हुआ है। Android/iOS का `sync()` डाउनलोड किए बिना जाँच का परिणाम देता है। दोनों प्लेटफ़ॉर्म पर इंस्टॉल करने के लिए `downloadUpdate()` और `applyUpdate()` चलाएँ।

### `updateStrategy`

वैकल्पिक `UpdateStrategy`; डिफ़ॉल्ट `'background'`। संगतता सेटिंग। नेटिव `sync()` केवल उपलब्धता जाँचता है; ऐप चुने हुए बंडल को स्पष्ट रूप से डाउनलोड और लागू करता है।

### `requireSignature`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। हस्ताक्षर किए अपडेट डिफ़ॉल्ट हैं। बंद करने के लिए `allowUnsignedDevelopmentUpdates: true` भी चाहिए; नेटिव release build development की यह छूट अनदेखी करते हैं। [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) देखें।

### `checksumAlgorithm`

वैकल्पिक `ChecksumAlgorithm`; डिफ़ॉल्ट `'SHA-256'`। [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm) देखें।

### `publicKey`

PEM में `string`; `requireSignature: true` पर अनिवार्य; डिफ़ॉल्ट नहीं। बंडल हस्ताक्षर सत्यापित करने वाली public key।

### `checkInterval`

वैकल्पिक `number`, **मिलीसेकंड** में; साझा कॉन्फ़िगरेशन का डिफ़ॉल्ट `86400000` (24 घंटे)।

:::warning जाँच का शेड्यूल
`PluginInitConfig.checkInterval` और `LiveUpdateConfig.checkInterval` मिलीसेकंड में हैं, लेकिन इनमें से कोई भी नेटिव Live Update जाँच शेड्यूल नहीं करता। `BackgroundUpdateConfig.checkInterval` अलग scheduler सेटिंग है; उसका प्लेटफ़ॉर्म व्यवहार संबंधित संदर्भ में देखें। भरोसेमंद foreground जाँच के लिए ऐप लॉन्च या resume पर `checkForUpdate()` चलाएँ।
:::

---

## डाउनलोड सेटिंग {#download-tuning}

### `maxBundleSize`

वैकल्पिक `number` (bytes); डिफ़ॉल्ट `100 * 1024 * 1024` (100 MB)। बंडल आकार की सख़्त सीमा। बड़ा बंडल प्लेटफ़ॉर्म सीमा से स्वतंत्र रूप से `SIZE_LIMIT_EXCEEDED` देता है।

### `maxUncompressedBundleSize`

वैकल्पिक `number` (bytes); डिफ़ॉल्ट `500 * 1024 * 1024` (500 MB)। ZIP से निकले कुल आकार की सीमा, zip bomb से बचाव के लिए।

### `enableDeltaUpdates`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। सत्यापित `NUDELTA/1` patch स्वीकार करता है; विफलता पर हस्ताक्षर किया पूरा बंडल मिलता है।

### `downloadTimeout`

वैकल्पिक `number` (मिलीसेकंड); डिफ़ॉल्ट `30_000` (30 सेकंड)। हर डाउनलोड अनुरोध की समय सीमा।

### `retryAttempts`

वैकल्पिक `number`; डिफ़ॉल्ट `3`। असफल डाउनलोड पर दोबारा प्रयास की संख्या।

### `retryDelay`

वैकल्पिक `number` (मिलीसेकंड); डिफ़ॉल्ट `1_000` (1 सेकंड)। दो प्रयासों के बीच विराम।

### `cacheExpiration`

वैकल्पिक `number` (मिलीसेकंड); डिफ़ॉल्ट `86_400_000` (24 घंटे)। डाउनलोड होकर अभी लागू न हुए बंडल को सफ़ाई से पहले डिवाइस cache में रखने की अवधि।

---

## सुरक्षा और सत्यापन {#security-validation}

### `enableSignatureValidation`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। हस्ताक्षर सत्यापन का मुख्य स्विच। अधिक सटीक `requireSignature` का उपयोग अनुशंसित है; यह फ़ील्ड पुराने संस्करणों की संगतता के लिए है।

### `security`

वैकल्पिक [`SecurityConfig`](../security/overview.md); डिफ़ॉल्ट `{ enforceHttps: true, validateInputs: true }`। सुरक्षा की नेस्टेड सेटिंग। [सुरक्षा — परिचय](../security/overview.md) देखें।

---

## Filesystem और preferences देना {#filesystem-preferences-injection}

### `filesystem`

`@capacitor/filesystem` का `typeof Filesystem`; वैकल्पिक, अपने आप पहचाना और ज़रूरत पर import होता है। प्लगइन कौन सा filesystem कार्यान्वयन इस्तेमाल करे, इसे नियंत्रित करने के लिए अपना instance दें। Mock filesystem वाले परीक्षण में उपयोगी; अधिकतर ऐप `undefined` छोड़ते हैं।

### `preferences`

`@capacitor/preferences` का `typeof Preferences`; वैकल्पिक, अपने आप पहचाना और ज़रूरत पर import होता है। प्लगइन state सहेजने वाले preferences कार्यान्वयन के लिए `filesystem` जैसा विकल्प।

---

## नेटिव ऐप अपडेट और समीक्षा {#native-app-update-review}

### `appStoreId`

iOS App Update/App Review के लिए अनिवार्य `string`; डिफ़ॉल्ट नहीं। iOS binary की संख्यात्मक App Store ID। [`AppUpdateConfig.appStoreId`](../app-update/config.md) देखें।

### `packageName`

Android App Update/App Review के लिए अनिवार्य `string`; डिफ़ॉल्ट नहीं। Java शैली का Android package name। [`AppUpdateConfig.packageName`](../app-update/config.md) देखें। यह hosted `appId` UUID से अलग है।

### `webReviewUrl`

कई प्लेटफ़ॉर्म के लिए अनुशंसित `string`; डिफ़ॉल्ट नहीं। नेटिव समीक्षा API न होने पर खोलने वाली URL। [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl) देखें।

---

## लॉग {#logging}

### `enableLogging`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। `true` पर SDK कॉन्फ़िगर logger से संरचित debug log देता है। सुरक्षा के खास इवेंट के लिए `SecurityConfig.logSecurityEvents` भी सेट करें।

```typescript
enableLogging: import.meta.env.DEV
```

---

## Production के लिए अनुशंसित कॉन्फ़िगरेशन {#recommended-production-config}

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
कॉन्फ़िगरेशन संदर्भ <strong>2026-12-03</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
