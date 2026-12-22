---
sidebar_position: 6
title: Live Update — कॉन्फ़िगरेशन
description: LiveUpdateConfig का फ़ील्ड-दर-फ़ील्ड संदर्भ, प्रकार, डिफ़ॉल्ट और production के लिए अनुशंसित मान।
keywords: [LiveUpdateConfig, native-update config, native-update options, native-update channel, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — कॉन्फ़िगरेशन

`LiveUpdateConfig`, पहली बार शुरू होने से पहले `NativeUpdate.configure({ liveUpdate: ... })` को दिए `UpdateConfig` का Live Update अनुभाग है। `NativeUpdate.initialize()` इसके बजाय सपाट `PluginInitConfig` लेता है। होस्ट की गई production अपडेट सेवा को ऐप ID, HTTPS सर्वर URL, ऐप API key और signing public key चाहिए।

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## पूरा प्रकार {#full-type}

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

## फ़ील्ड संदर्भ {#field-reference}

### `appId`

अनिवार्य `string`; डिफ़ॉल्ट नहीं। Native Update बैकएंड से मिली ऐप की **UUID**, जिसके बंडल डिवाइस डाउनलोड कर सकता है। यह `capacitor.config.ts` की नेटिव package ID से अलग है।

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

### `serverUrl`

Live Update पर अनिवार्य `string`; डिफ़ॉल्ट नहीं। अपडेट सर्वर का HTTPS मूल URL। शुरू होने पर **साधारण HTTP अस्वीकार** होता है; development में भी HTTPS दें। अंत का slash वैकल्पिक है। प्लगइन `/v1/updates/check` स्वयं जोड़ता है, इसलिए होस्ट किए बैकएंड के लिए:

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

### `apiKey`

होस्ट किए बैकएंड के लिए अनिवार्य `string`; डिफ़ॉल्ट नहीं। इसके बिना हर जाँच छोड़ी या अस्वीकार होती है। v3.1.3 से यह फ़ील्ड समर्थित है; पुराने संस्करण केवल सपाट `initialize({ apiKey })` लेते थे। ऐप API key हर वेब और नेटिव जाँच में `X-API-Key` हेडर से भेजी जाती है। डैशबोर्ड में **Apps → आपका ऐप → API Keys** से बनाएँ, कॉपी करें, बदलें या हटाएँ। प्रति ऐप अधिकतम 3 सक्रिय key और कार्रवाई दर सीमाएँ हैं।

```typescript
apiKey: 'nu_app_…'
```

### `channel`

वैकल्पिक `string`; सर्वर का प्रचलित डिफ़ॉल्ट `'production'` है; SDK नामों की सूची लागू नहीं करता। आम नाम `production`, `staging`, `beta`, `dev`। चलते ऐप में [`setChannel()`](./methods.md#setchannel) से बदला जा सकता है।

### `autoUpdate`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। संगतता के लिए रखा गया है। Android/iOS का `sync()` मान कुछ भी हो, केवल जाँचता है। इंस्टॉल करने के लिए [`checkForUpdate()`](./methods.md#checkforupdate), [`downloadUpdate()`](./methods.md#downloadupdateoptions), [`applyUpdate()`](./methods.md#applyupdatebundleid) स्पष्ट रूप से चलाएँ। इसे `false` रखकर डाउनलोड का समय खुद चुनें।

### `updateStrategy`

वैकल्पिक [`UpdateStrategy`](./enums.md#updatestrategy); डिफ़ॉल्ट `'background'`। संगतता सेटिंग। मौजूदा नेटिव `sync()` उपलब्धता जाँचता है; इस मान से बंडल लागू नहीं होता। Foreground प्रवाह में डाउनलोड और `applyUpdate()` तय करें।

### `publicKey`

PEM में RSA public key की `string`; `requireSignature: true` पर अनिवार्य। `npx native-update keys generate` से 2048 या 4096 bit key बनाएँ। **Public** हिस्सा ऐप कॉन्फ़िगरेशन में रखें; **private** हिस्सा केवल CI/signing सर्वर पर, कभी binary में नहीं।

### `requireSignature`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। हर डाउनलोड बंडल का RSA-SHA256 हस्ताक्षर `publicKey` से सत्यापित होना चाहिए। बंद करने के लिए स्पष्ट `allowUnsignedDevelopmentUpdates: true` भी चाहिए; नेटिव release build इस छूट को अनदेखा करके हस्ताक्षर माँगते हैं।

### `checksumAlgorithm`

वैकल्पिक [`ChecksumAlgorithm`](./enums.md#checksumalgorithm); डिफ़ॉल्ट `'SHA-256'`। बंडल अखंडता की जाँच; बंडल metadata के checksum से मेल रखें। कच्चे ZIP bytes पर RSA-SHA256 हस्ताक्षर अलग जाँच है।

### `checkInterval`

वैकल्पिक `number` मिलीसेकंड में; साझा कॉन्फ़िगरेशन का डिफ़ॉल्ट `86400000` (24 घंटे)। संगतता विकल्प; यह Live Update डाउनलोड या service worker जाँच शेड्यूल **नहीं** करता। ऐप शुरू या resume होने पर `checkForUpdate()` चलाएँ। अलग [Background Update API](/reference/sdk/background-update/overview) का अपना scheduler और कॉन्फ़िगरेशन है।

### `allowEmulator`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। `false` पर emulator/simulator में sync कॉल `PLATFORM_NOT_SUPPORTED` देता है। Emulator में QA/CI के लिए `true` करें; production build में हमेशा `false`।

### `mandatoryInstallMode`

वैकल्पिक [`InstallMode`](./enums.md#updatemode); डिफ़ॉल्ट `'immediate'`। संगतता सेटिंग। मौजूदा नेटिव `sync()` अनिवार्य अपडेट को जबरन लागू या reload नहीं करता। ऐप अपना अनिवार्य अपडेट प्रवाह लागू करे और डाउनलोड किया बंडल स्पष्ट रूप से लगाए।

### `optionalInstallMode`

वैकल्पिक [`InstallMode`](./enums.md#updatemode); डिफ़ॉल्ट `'on_next_restart'`। संगतता सेटिंग। मौजूदा नेटिव `sync()` वैकल्पिक अपडेट stage या लागू नहीं करता; ऐप डाउनलोड और लागू करने का समय चुनता है।

### `maxBundleSize`

वैकल्पिक `number` (bytes); डिफ़ॉल्ट 100 MB। डाउनलोड के आकार की सख़्त सीमा। बड़ा बंडल इंस्टॉल से पहले अस्वीकार होता है।

### `maxUncompressedBundleSize`

वैकल्पिक `number` (bytes); डिफ़ॉल्ट 500 MB। ZIP से निकले कुल आकार की स्वतंत्र सीमा, बहुत अधिक संकुचित zip bomb से सुरक्षा के लिए।

### `enableDeltaUpdates`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। मौजूदा बंडल के लिए बैकएंड patch दे तो सत्यापित `NUDELTA/1` patch इस्तेमाल होता है। कोई अंतर या विफलता हो तो हस्ताक्षर किया पूरा ZIP अपने आप डाउनलोड होता है।

### `allowUnsignedDevelopmentUpdates`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`; केवल `requireSignature: false` पर आवश्यक। Development के लिए स्पष्ट छूट। नेटिव release build इसे अनदेखा करते हैं। Production कॉन्फ़िगरेशन में कभी चालू न करें।

### `allowedHosts`

वैकल्पिक `string[]`; डिफ़ॉल्ट `[]`, यानी सभी HTTPS host स्वीकार। बंडल और patch डाउनलोड के अनुमत hostname। सूची भरी हो तो बाहर के host की URL पर `INSECURE_URL` मिलता है। `setUpdateUrl()` अप्रचलित और निष्क्रिय है; लॉक सेटिंग बदलने के लिए `reset()` और फिर initialize करें।

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## Production के लिए अनुशंसित कॉन्फ़िगरेशन {#recommended-production-config}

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

## Development के लिए अनुशंसित कॉन्फ़िगरेशन {#recommended-development-config}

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

:::warning केवल Development
बिना हस्ताक्षर मोड केवल स्पष्ट debug काम के लिए है; नेटिव release build इसे अनदेखा करते हैं। Development में भी Live Update URL के लिए HTTPS चाहिए। विश्वसनीय स्थानीय TLS endpoint या tunnel इस्तेमाल करें।
:::

---

<div className="nu-author-card">
कॉन्फ़िगरेशन संदर्भ <strong>2026-08-05</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
