---
sidebar_position: 2
title: सुरक्षा — त्रुटि कोड
description: native-update के UpdateErrorCode की सूची, जिसमें SDK से मिलने वाले कोड और 5.x में संगतता के लिए आरक्षित मान शामिल हैं।
keywords: [UpdateErrorCode, native-update error codes, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, capacitor update errors]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# सुरक्षा — त्रुटि कोड

`UpdateErrorCode` SDK की नामित त्रुटि श्रेणियाँ बताता है। छह मान संगतता के लिए मौजूद हैं, लेकिन 5.x SDK उन्हें जारी नहीं करता; वे नीचे चिह्नित हैं। कुछ विधियाँ परिणाम के भीतर `UpdateError` लौटाती हैं; दूसरी Promise अस्वीकार करती हैं। नेटिव bridge की अस्वीकृति और वेब त्रुटि का JavaScript आकार हमेशा एक जैसा नहीं होता, इसलिए अज्ञात अस्वीकृति का `code` पढ़ने से पहले उसका आकार जाँचें।

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

अन्य Promise अस्वीकृतियों की तरह इन्हें पकड़ें:

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## नेटवर्क त्रुटियाँ {#network-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS विफल, इंटरनेट नहीं, captive portal या TLS handshake विफल | बढ़ते अंतराल से फिर कोशिश करें। “अपडेट उपलब्ध नहीं” मानकर ऐप चलता रहने दें; उपयोगकर्ता को न रोकें। |
| `SERVER_ERROR` | `'SERVER_ERROR'` | अपडेट सर्वर ने 5xx लौटाया | फिर कोशिश करें; लगातार 5xx पर monitoring को सूचित करें। |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | अनुरोध या डाउनलोड की समय सीमा पार | सर्वर का जवाब समय और नेटवर्क जाँचें; बड़े बंडल की ज़रूरत पर `downloadTimeout` बदलें। |

---

## डाउनलोड त्रुटियाँ {#download-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | सामान्य डाउनलोड विफलता, जैसे TLS टूटना, कनेक्शन जल्दी बंद होना या content-length का अंतर | फिर कोशिश करें; लगातार विफलता पर सर्वर में कनेक्शन लॉग देखें। |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | ऐप के storage में लिख नहीं पा रहा: डिस्क भरी या अनुमति हट गई | `delete()` से पुराने बंडल हटाएँ; उपयोगकर्ता को कम storage का संदेश दिखाएँ। |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | बंडल कॉन्फ़िगर या नेटिव आकार सीमा से बड़ा है | बंडल छोटा करें; वास्तविक आकार और डिवाइस सीमा जाँचने के बाद ही `maxBundleSize` बढ़ाएँ। |

---

## सुरक्षा त्रुटियाँ {#security-errors}

इन्हें चेतावनी की तरह लें; अक्सर कॉन्फ़िगरेशन की गलती या छेड़छाड़ का प्रयास दर्शाती हैं।

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | सत्यापन विफल, लेकिन SDK सटीक चरण नहीं पहचान पाया | `error.details` में चरण देखें। |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | निकला checksum अपेक्षित मान से अलग | हस्ताक्षर के बाद बंडल बदला है। फिर हस्ताक्षर और अपलोड करें; बीच के cache/proxy जाँचें। |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Public key, हस्ताक्षर किए बंडल bytes को सत्यापित नहीं कर पाई | पुष्टि करें कि शुरू में दी public key, `bundle sign` में इस्तेमाल private key से मेल खाती है। |
| `INSECURE_URL` | `'INSECURE_URL'` | डाउनलोड विधि को HTTP URL मिली, HTTPS नहीं | HTTPS इस्तेमाल करें; iOS App Transport Security भी HTTP रोक देता है। |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS प्रमाणपत्र की pin या chain जाँच विफल | प्रमाणपत्र नवीनीकृत करें और pin बदलें। [Certificate pinning](./certificate-pinning.md) देखें। |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP में ऐसी entry जो इंस्टॉल फ़ोल्डर से बाहर पहुँचे, जैसे `../../etc/passwd` | संभावित हमला मानें और monitoring को बताएँ। कोई byte लिखने से पहले बंडल अस्वीकार होता है। |

---

## इंस्टॉलेशन त्रुटियाँ {#installation-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | डाउनलोड के बाद बंडल स्थापित नहीं कर पाया; फ़ाइल सिस्टम टकराव या atomic rename विफल | फिर कोशिश करें; बार-बार हो तो `error.details` सहित issue दर्ज करें। |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | पिछले बंडल पर लौटना विफल | दुर्लभ। आम तौर पर App Store/Play Store से binary फिर इंस्टॉल करना पड़ता है। उपयोगकर्ता को फिर इंस्टॉल करने का संवाद दिखाएँ। |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | बंडल का घोषित संस्करण सर्वर के संस्करण से अलग | सर्वर का उत्तर गलत है या build चरण असंगत है; CI signing प्रवाह जाँचें। |

---

## अनुमति त्रुटियाँ {#permission-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | प्लेटफ़ॉर्म की मूल त्रुटि सीधे देखें। |

---

## ऐप अपडेट त्रुटियाँ (App Store/Play Store) {#app-update-errors-app-store-play-store-flows}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | Play ने flexible अपडेट डाउनलोड होने की सूचना देने से पहले `completeFlexibleUpdate()` चलाया, या उपलब्ध बंडल के बिना बंडल माँगा | `appUpdateReady` की प्रतीक्षा करें, या पहले नया OTA बंडल जाँचें। |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | इसके बजाय `info.installStatus` देखें। |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | Play से मिले रद्द होने के परिणाम को सीधे सँभालें। |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | Android विधि iOS/web पर, या GMS के बिना Huawei पर चलाई | `Capacitor.getPlatform()` से अलग रास्ता चुनें और `getAppUpdateInfo()` flags जाँचें। |

---

## ऐप समीक्षा त्रुटियाँ {#app-review-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | `canRequestReview()` और उसका कारण देखें। |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | समीक्षा अनुरोध का परिणाम देखें; Play quota की संख्या नहीं बताता। |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | आरक्षित; 5.x SDK यह कोड जारी नहीं करता | `canRequestReview()` और उसका कारण देखें। |

---

## कॉन्फ़िगरेशन त्रुटियाँ {#configuration-errors}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | कॉन्फ़िगरेशन में अनिवार्य फ़ील्ड गायब या मान सीमा से बाहर | `error.message` में संबंधित फ़ील्ड देखें। |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` पूरा होने से पहले विधि चली | अन्य कॉल से पहले `initialize()` की प्रतीक्षा करें; रक्षात्मक कोड में `isInitialized()` जाँचें। |

---

## अन्य त्रुटि {#catch-all}

| कोड | भेजा गया मान | कब | समाधान |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | SDK विफलता को ऊपर की श्रेणियों में नहीं रख पाया | Bug मानें; `error.details` लॉग करें और issue दर्ज करें। |

---

## Error class से संबंध {#mapping-to-error-classes-power-users}

प्लगइन `instanceof` जाँच के लिए ठोस error class भी निर्यात करता है:

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

निर्यात की गई error class वेब पर उपयोगी हैं। नेटिव bridge की अस्वीकृति अलग JavaScript ऑब्जेक्ट बनकर आ सकती है; कोड के आधार पर शाखा चुनने से पहले उसका आकार जाँचें और मूल त्रुटि लॉग करें।

---

<div className="nu-author-card">
त्रुटि कोड सूची <strong>2026-12-03</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
