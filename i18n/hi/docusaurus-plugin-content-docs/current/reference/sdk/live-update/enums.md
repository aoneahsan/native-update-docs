---
sidebar_position: 4
title: Live Update — Enum
description: native-update के Live Update API में UpdateStrategy, UpdateMode, ChecksumAlgorithm, SyncStatus, BundleStatus और संबंधित त्रुटि कोड।
keywords: [native-update enums, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Enum

Live Update में इस्तेमाल हर enum और उसके सदस्य का भेजा/सहेजा जाने वाला string मान यहाँ है। TypeScript compilation के बाद भी ये runtime मान के रूप में निर्यात होते हैं:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

कॉन्फ़िगरेशन में ये मान हैं, लेकिन Android और iOS पर `sync()` केवल अपडेट जाँचता है। इनसे नेटिव बंडल अपने आप डाउनलोड या लागू नहीं होता। स्पष्ट डाउनलोड के बाद `applyUpdate()` या `set({ ...bundle, applyOn: 'next-start' })` से लागू करने का समय चुनें।

| सदस्य | भेजा गया मान | व्यवहार |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | कॉन्फ़िगरेशन स्वीकार होता है; नेटिव `sync()` इंस्टॉल नहीं करता। |
| `BACKGROUND` | `'background'` | मान स्वीकार होता है; resume पर अपने आप बंडल लागू नहीं होता। |
| `MANUAL` | `'manual'` | मान स्वीकार होता है; नेटिव ऐप फिर भी स्पष्ट डाउनलोड और लागू करने वाली कॉल इस्तेमाल करता है। |

---

## `UpdateMode`

संगतता के लिए [`SyncOptions.updateMode`](./types.md#syncoptions) में इस्तेमाल होता है। Android/iOS पर `sync()` इन मानों से बंडल लागू नहीं करता।

| सदस्य | भेजा गया मान | व्यवहार |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | नेटिव `sync()` से लागू नहीं होता; डाउनलोड के बाद `applyUpdate()` चलाएँ। |
| `ON_NEXT_RESTART` | `'on_next_restart'` | नेटिव `sync()` से stage नहीं होता; `set({ ...bundle, applyOn: 'next-start' })` चलाएँ। |
| `ON_NEXT_RESUME` | `'on_next_resume'` | नेटिव लागू करने का समय निर्धारित नहीं करता; ज़रूरत हो तो ऐप के resume handler में करें। |

---

## `ChecksumAlgorithm`

बंडल अखंडता जाँचने वाला hash। [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) में सेट करें और बंडल metadata से मिलाएँ। बंडल हस्ताक्षर कच्चे ZIP bytes पर अलग RSA-SHA256 जाँच है।

| सदस्य | भेजा गया मान | विवरण |
|---|---|---|
| `SHA256` | `'SHA-256'` | डिफ़ॉल्ट; लगभग 32-byte hash, हर डिवाइस पर तेज़। आकस्मिक बदलाव और अधिकतर छेड़छाड़ के लिए पर्याप्त। |
| `SHA512` | `'SHA-512'` | लगभग 64-byte hash। पुराने डिवाइस पर थोड़ी धीमी जाँच; व्यापक सुरक्षा नीति SHA-512 माँगे तो चुनें। |

---

## `SyncStatus`

[`SyncResult.status`](./types.md#syncresult) में लौटता है। Sync handler में इसी के आधार पर अगला कदम लें।

| सदस्य | भेजा गया मान | अर्थ |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | सर्वर के अनुसार चैनल पर नया बंडल नहीं। |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | अपडेट है; Android/iOS का `sync()` इसे डाउनलोड किए बिना लौटाता है। |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | समर्थित प्लेटफ़ॉर्म प्रवाह में नया बंडल डाउनलोड और लागू हुआ; Android/iOS `sync()` यह स्थिति नहीं लौटाते। |
| `ERROR` | `'ERROR'` | Sync विफल; `result.error` में नामित `UpdateError` है। |

---

## `BundleStatus`

डिवाइस पर बंडल की जीवनचक्र स्थिति। [`BundleInfo.status`](./types.md#bundleinfo) और [`updateStateChanged`](./events.md#updatestatechanged) इवेंट में मिलती है।

| सदस्य | भेजा गया मान | अर्थ |
|---|---|---|
| `PENDING` | `'PENDING'` | सर्वर ने बताया, डाउनलोड अभी शुरू नहीं हुआ। |
| `DOWNLOADING` | `'DOWNLOADING'` | Bytes डाउनलोड हो रहे हैं। |
| `READY` | `'READY'` | डाउनलोड और सत्यापन पूरा; कब लागू करना है, ऐप तय करता है। |
| `ACTIVE` | `'ACTIVE'` | WebView अभी यही बंडल चला रहा है; एक समय में ठीक एक बंडल सक्रिय होता है। |
| `FAILED` | `'FAILED'` | सत्यापन विफल, डाउनलोड रद्द या बंडल rollback हुआ। |

---

## `UpdateErrorCode` (Live Update के लिए) {#updateerrorcode}

`UpdateErrorCode` पूरे प्लगइन में साझा है। Live Update की आम त्रुटियाँ नीचे हैं; पूरी सूची [त्रुटि कोड संदर्भ](../security/error-codes.md) में है।

### नेटवर्क {#network}

| कोड | भेजा गया मान | कब |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS विफल, इंटरनेट नहीं, captive portal। |
| `SERVER_ERROR` | `'SERVER_ERROR'` | सर्वर ने 5xx लौटाया। |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | समय सीमा पार; `DownloadOptions.timeout` से बदलें। |

### डाउनलोड {#download}

| कोड | भेजा गया मान | कब |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | सामान्य डाउनलोड विफलता, जैसे TLS या समय से पहले कनेक्शन बंद। |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | ऐप sandbox में लिख नहीं सका: डिस्क भरी या अनुमति नहीं। |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | बंडल `maxBundleSize` या प्लेटफ़ॉर्म सीमा से बड़ा। |

### सुरक्षा {#security}

| कोड | भेजा गया मान | कब |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | सामान्य सत्यापन विफलता। |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | निकला checksum अपेक्षित मान से अलग। |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Public key, कच्चे ZIP bytes पर RSA-SHA256 हस्ताक्षर सत्यापित नहीं कर सकी। |
| `INSECURE_URL` | `'INSECURE_URL'` | डाउनलोड विधि को HTTP URL दी, HTTPS नहीं। |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS प्रमाणपत्र की pin या शृंखला जाँच विफल। |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP entry इंस्टॉल फ़ोल्डर से बाहर जाती है, जैसे `../../etc/passwd`। |

### इंस्टॉलेशन {#installation}

| कोड | भेजा गया मान | कब |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | बंडल स्थापित नहीं कर सका। |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | पिछले बंडल पर लौटना विफल; दुर्लभ, अक्सर फिर इंस्टॉल करना पड़ता है। |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | बंडल का संस्करण सर्वर के बताए संस्करण से अलग। |

### कॉन्फ़िगरेशन {#configuration}

| कोड | भेजा गया मान | कब |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | [`LiveUpdateConfig`](./config.md) में अनिवार्य फ़ील्ड गायब। |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` पूरा होने से पहले विधि चली। |

---

<div className="nu-author-card">
Enum मान <strong>2026-05-10</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित हैं। Native Update टीम ने इसे लिखा है।
</div>
