---
sidebar_position: 3
title: Live Update — प्रकार
description: native-update Live Update API के BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion और अन्य TypeScript प्रकारों का फ़ील्ड संदर्भ।
keywords: [native-update types, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — प्रकार

Live Update विधियों के हर TypeScript interface का संदर्भ। तालिकाओं में हर फ़ील्ड, उसका प्रकार, अनिवार्यता और अर्थ है। उदाहरण वास्तविक आकार दिखाते हैं। सभी प्रकार पैकेज के मूल export से मिलते हैं:

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

[`sync()`](./methods.md#syncoptions) का वैकल्पिक पैरामीटर। `channel` इस जाँच का चैनल चुनता है। `updateMode` संगतता के लिए है; Android/iOS का `sync()` उससे बंडल इंस्टॉल नहीं करता।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `channel` | `string` | नहीं | केवल इस sync में कॉन्फ़िगर चैनल बदलता है। |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | नहीं | केवल इस sync में कॉन्फ़िगर `updateStrategy` बदलता है। |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

[`sync()`](./methods.md#syncoptions) का परिणाम। मुख्य संकेत `status` है।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | हाँ | `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED` या `ERROR`। |
| `version` | `string` | नहीं | लागू होने पर नए बंडल का संस्करण। |
| `description` | `string` | नहीं | सर्वर से मिली release note। |
| `mandatory` | `boolean` | नहीं | सर्वर ने अनिवार्य बताया हो तो `true`। |
| `error` | `UpdateError` | नहीं | केवल `status === ERROR` पर। |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

[`download()`](./methods.md#downloadoptions) का अनिवार्य पैरामीटर। किस बंडल को लेना है, यह स्वयं नियंत्रित करने के लिए, जैसे CI या बाहरी CDN में।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `url` | `string` | हाँ | बंडल की HTTPS URL; HTTP अस्वीकार। |
| `version` | `string` | हाँ | बंडल का Semver। |
| `checksum` | `string` | हाँ | कॉन्फ़िगर `checksumAlgorithm` का hex digest। |
| `signature` | `string` | `requireSignature: true` पर | बंडल bytes का Base64 हस्ताक्षर। |
| `maxRetries` | `number` | नहीं | इस कॉल के retry की संख्या बदलता है। |
| `timeout` | `number` | नहीं | इस कॉल की समय सीमा (ms) बदलता है। |

---

## `DownloadUpdateOptions`

[`downloadUpdate()`](./methods.md#downloadupdateoptions) का वैकल्पिक पैरामीटर। बिना पैरामीटर कॉन्फ़िगर चैनल का नवीनतम संस्करण लिया जाता है।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `version` | `string` | नहीं | डाउनलोड करने वाला खास संस्करण। |
| `url` | `string` | नहीं | सर्वर की URL बदलना। |
| `checksum` | `string` | शर्त पर | `url` बदलने पर अनिवार्य। |
| `signature` | `string` | शर्त पर | `url` बदलने और `requireSignature: true` पर अनिवार्य। |
| `onProgress` | `(event: DownloadProgressEvent) => void` | नहीं | इस कॉल का progress callback; `downloadProgress` इवेंट जैसा payload। |

---

## `BundleInfo`

बंडल की मुख्य जानकारी। `download()`, `downloadUpdate()`, `current()` और `list()` से लौटती है; `set()` को भी दी जाती है।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `bundleId` | `string` | हाँ | स्थिर पहचान। Binary के साथ आए बंडल की ID `'default'` है। |
| `version` | `string` | हाँ | Semver। |
| `path` | `string` | हाँ | डिवाइस पर निकाले बंडल फ़ोल्डर का path। |
| `downloadTime` | `number` | हाँ | डाउनलोड पूरा होने का Unix समय (ms)। |
| `size` | `number` | हाँ | Bytes में बंडल आकार। |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | हाँ | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE` या `FAILED`। |
| `checksum` | `string` | हाँ | डिस्क पर रखे बंडल का सत्यापित checksum। |
| `signature` | `string` | नहीं | हस्ताक्षर किए बंडल में मौजूद। |
| `verified` | `boolean` | हाँ | Checksum और ज़रूरी होने पर हस्ताक्षर जाँच सफल हो तो `true`। |
| `metadata` | `Record<string, unknown>` | नहीं | बैकएंड से आए स्वतंत्र tag, जैसे release note, लेखक, बिल्ड संख्या। |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

[`delete()`](./methods.md#deleteoptions) का पैरामीटर। कम से कम एक फ़ील्ड दें; खाली ऑब्जेक्ट का कोई असर नहीं।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `bundleId` | `string` | नहीं | खास बंडल हटाएँ। |
| `keepVersions` | `number` | नहीं | हाल के N बंडल रखें, बाकी हटाएँ। |
| `olderThan` | `number` | नहीं | इस Unix समय (ms) से पहले डाउनलोड बंडल हटाएँ। |

---

## `LatestVersion`

[`getLatest()`](./methods.md#getlatest) का परिणाम। `available` के अलावा फ़ील्ड तभी भरते हैं जब अपडेट मिले।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `available` | `boolean` | हाँ | चैनल पर सर्वर का नया संस्करण हो तो `true`। |
| `version` | `string` | नहीं | नवीनतम Semver। |
| `url` | `string` | नहीं | बंडल डाउनलोड URL। |
| `mandatory` | `boolean` | नहीं | सर्वर ने अनिवार्य बताया हो तो `true`। |
| `notes` | `string` | नहीं | बैकएंड की release note। |
| `size` | `number` | नहीं | Bytes में बंडल आकार। |
| `checksum` | `string` | नहीं | अपेक्षित checksum; अगली `downloadUpdate` कॉल में इस्तेमाल। |
| `signature` | `string` | नहीं | बंडल का RSA-SHA256 हस्ताक्षर। |
| `signatureAlgorithm` | `'RSA-SHA256'` | नहीं | भेजा गया हस्ताक्षर algorithm। |
| `delta` | `DeltaUpdateInfo` | नहीं | मौजूदा बंडल के लिए patch हो तो सत्यापित metadata। |
| `held` | `boolean` | नहीं | 4.2.0 से; developer account योजना सीमा और grace period पार करे तो नई रिलीज़ होने पर भी सेवा वितरण रोकती है। `available` `false` रहता है। |
| `heldMessage` | `string` | नहीं | 4.2.0 से; `held` का कारण, जिसे उपयोगकर्ता को दिखा सकते हैं। |

---

## `CheckForUpdateResult`

[`checkForUpdate()`](./methods.md#checkforupdate) का परिणाम। `currentVersion` भी देता है, ताकि बिना दूसरी कॉल “X → Y” दिखा सकें।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `available` | `boolean` | हाँ | सर्वर पर नया संस्करण हो तो `true`। |
| `latestVersion` | `string` | नहीं | सर्वर का Semver। |
| `currentVersion` | `string` | हाँ | डिवाइस पर अभी सक्रिय Semver। |
| `url` | `string` | नहीं | बंडल URL। |
| `mandatory` | `boolean` | नहीं | सर्वर की अनिवार्य स्थिति। |
| `notes` | `string` | नहीं | Release note। |
| `size` | `number` | नहीं | Bytes। |
| `checksum` | `string` | नहीं | अपेक्षित checksum। |
| `signature` | `string` | नहीं | हस्ताक्षर, यदि हो। |
| `signatureAlgorithm` | `'RSA-SHA256'` | नहीं | भेजा गया हस्ताक्षर algorithm। |
| `delta` | `DeltaUpdateInfo` | नहीं | Patch metadata: मूल संस्करण, URL, आकार और checksum। |
| `held` | `boolean` | नहीं | 4.2.0 से; `latestVersion` मौजूद है लेकिन developer account की billing hold से वितरण रुका है; डाउनलोड नहीं होगा। |
| `heldMessage` | `string` | नहीं | 4.2.0 से; hold का कारण। |

### `DeltaUpdateInfo`

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | हाँ | Patch प्रारूप की पहचान। |
| `fromVersion` | `string` | हाँ | सक्रिय बंडल का संस्करण जिस पर patch लगेगा। |
| `patchUrl` | `string` | हाँ | सीमित अवधि वाली हस्ताक्षरित HTTPS patch URL। |
| `patchSize` | `number` | हाँ | Patch bytes। |
| `patchChecksum` | `string` | हाँ | Patch दस्तावेज़ का SHA-256 checksum। |
| `targetChecksum` | `string` | हाँ | फिर बने ZIP का अपेक्षित SHA-256 checksum। |

---

## `ValidateOptions`

[`validateUpdate()`](./methods.md#validateupdateoptions) का पैरामीटर। डाउनलोड और लागू करने के बीच डिस्क पर रखे बंडल को फिर जाँचने के लिए।

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `bundlePath` | `string` | हाँ | बंडल का path, आम तौर पर `BundleInfo.path`। |
| `checksum` | `string` | हाँ | अपेक्षित checksum। |
| `signature` | `string` | नहीं | अपेक्षित हस्ताक्षर, `requireSignature: true` पर। |
| `maxSize` | `number` | नहीं | डिस्क पर बंडल इस आकार से बड़ा हो तो अस्वीकार। |

---

## `ValidationResult`

[`validateUpdate()`](./methods.md#validateupdateoptions) का परिणाम। `details` से आंशिक विफलता बता सकते हैं, जैसे “checksum सही है, हस्ताक्षर गलत; क्या अलग key इस्तेमाल हुई?”

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `isValid` | `boolean` | हाँ | माँगी गई हर जाँच सफल हो तो ही `true`। |
| `error` | `string` | नहीं | `isValid: false` पर विफलता का पढ़ने योग्य सार। |
| `details.checksumValid` | `boolean` | नहीं | Checksum जाँच का परिणाम। |
| `details.signatureValid` | `boolean` | नहीं | हस्ताक्षर जाँच का परिणाम। |
| `details.sizeValid` | `boolean` | नहीं | आकार जाँच का परिणाम। |
| `details.versionValid` | `boolean` | नहीं | संस्करण जाँच का परिणाम। |

---

<div className="nu-author-card">
प्रकारों की परिभाषाएँ <strong>2026-05-10</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित हैं। Native Update टीम ने इसे लिखा है।
</div>
