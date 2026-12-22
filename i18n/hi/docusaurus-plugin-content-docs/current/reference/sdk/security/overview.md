---
sidebar_position: 1
title: सुरक्षा — परिचय
description: native-update में सुरक्षा का संदर्भ — getSecurityInfo, SecurityConfig, certificate pinning, UpdateErrorCode, HTTPS और बंडल हस्ताक्षर।
keywords: [native-update security, getSecurityInfo, SecurityConfig, certificate pinning, capacitor security, OTA security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# सुरक्षा — परिचय

**`native-update` का Security API प्लगइन की सक्रिय सुरक्षा सेटिंग (`getSecurityInfo()`) दिखाता है, certificate pinning (`CertificatePinning`) से कनेक्शन को अधिक सीमित करता है और नामित त्रुटि कोड (`UpdateErrorCode`) देता है, ताकि हर तरह की विफलता अलग सँभाली जा सके।** बंडल हस्ताक्षर और checksum जाँच भी सुरक्षा का हिस्सा हैं, लेकिन वे [`LiveUpdateConfig`](../live-update/config.md) में सेट होते हैं, security ब्लॉक में नहीं। उनका संबंध बंडल के जीवनचक्र से है।

यह पृष्ठ मुख्य मॉडल समझाता है। पूरा संदर्भ यहाँ है:

- [त्रुटि कोड](./error-codes.md) — हर `UpdateErrorCode` का अर्थ और उचित प्रतिक्रिया
- [Certificate pinning](./certificate-pinning.md) — `CertificatePinning`, `CertificatePin` और pin निकालने की विधि

## सुरक्षा की तीन परतें {#security-model-in-three-layers}

प्लगइन की हर सुरक्षा परत अलग सेट होती है और परतें साथ काम करती हैं।

| परत | किससे बचाती है | कॉन्फ़िगरेशन |
|---|---|---|
| **कनेक्शन** (HTTPS, certificate pinning) | नेटवर्क हमले: MITM, DNS hijack, दुर्भावनापूर्ण Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **बंडल अखंडता** (checksum) | डाउनलोड हुए bytes और अपडेट metadata के checksum में अंतर | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **बंडल प्रामाणिकता** (हस्ताक्षर) | Host ऐप की विश्वसनीय signing key से सत्यापन | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) और `publicKey` |

Checksum बैकएंड से मिले metadata के सापेक्ष अंतर पकड़ता है; वह स्वतंत्र रूप से नहीं सिद्ध करता कि bytes किसने चुने। हस्ताक्षर सत्यापन चालू होने पर मान्य हस्ताक्षर बंडल को host ऐप की विश्वसनीय public key से मेल खाने वाली private key से जोड़ता है। सर्वर द्वारा प्रबंधित signing key बैकएंड को भी इसी भरोसे की सीमा में रखती है।

## `getSecurityInfo()` का परिणाम {#what-getsecurityinfo-returns}

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

यह प्लगइन की बताई सुरक्षा सेटिंग देखने की कॉल है। एकीकरण का आकलन करते समय अपनी वास्तविक initialization सेटिंग और डिवाइस पर सत्यापन का परिणाम जाँचें; अकेला यह उत्तर हर डाउनलोड के सत्यापन का प्रमाण नहीं है।

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `enforceHttps` | `boolean` | HTTP URL अस्वीकार हों तो `true`। |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Pin सेटिंग; बंद होने पर `enabled: false`। |
| `validateInputs` | `boolean` | इनपुट जाँच की सेटिंग; मौजूदा डिफ़ॉल्ट `true`। हर caller मान की जाँच होने की गारंटी नहीं। |
| `secureStorage` | `boolean` | नेटिव सुरक्षित storage क्षमता की जानकारी। Android helper निजी preferences में रखने से पहले AndroidKeyStore AES-GCM key से मान encrypt करता है; iOS में Keychain helper है। इसका अर्थ नहीं कि SDK की हर state value उसी helper से लिखी जाती है। |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

इसे `PluginInitConfig` की शीर्ष-स्तरीय `security` key में दें।

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

| | |
|---|---|
| प्रकार | `boolean` |
| डिफ़ॉल्ट | `true` |

हर सर्वर, बंडल और patch URL के लिए HTTPS अनिवार्य है। `false` अस्वीकार होता है; development में विश्वसनीय स्थानीय TLS endpoint या tunnel इस्तेमाल करें।

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

| | |
|---|---|
| प्रकार | [`CertificatePinning`](./certificate-pinning.md) |
| डिफ़ॉल्ट | `{ enabled: false, pins: [] }` |

`enabled: true` पर नेटिव SDK सत्यापित TLS प्रमाणपत्र शृंखला की public key (SPKI) के `sha256/<base64>` hash को `pins` से मिलाता है। Key निकालने और बदलने के लिए [Certificate pinning](./certificate-pinning.md) देखें।

### `validateInputs`

| | |
|---|---|
| प्रकार | `boolean` |
| डिफ़ॉल्ट | `true` |

नेटिव सुरक्षा प्रबंधक URL और path जाँचता है; बंडल प्रबंधन archive entry और आकार सीमा भी जाँचता है। `getSecurityInfo()` अभी इस फ़ील्ड को `true` बताता है। इसे हर bridge argument के सत्यापन का प्रमाण मानने के बजाय अपने ज़रूरी डेटा पथ की जाँच करें।

### `secureStorage` *(अप्रचलित)*

| | |
|---|---|
| प्रकार | `boolean` |
| डिफ़ॉल्ट | `true` (हमेशा) |

v2 से अप्रचलित। यह सेटिंग नेटिव सुरक्षित storage helper बंद नहीं कर सकती:

- **Android** — helper से लिखे मान AndroidKeyStore key से AES-GCM encrypt होते हैं, फिर निजी `SharedPreferences` में जाते हैं।
- **iOS** — helper से लिखे मान Keychain में जाते हैं; प्लगइन गैर-गुप्त बंडल state `UserDefaults` में भी रखता है।
- **Web** — host ऐप के कॉन्फ़िगरेशन और storage पथ अलग जाँचें; यह नेटिव क्षमता flag ब्राउज़र storage नहीं बताता।

इसे `false` करने का कोई प्रभाव नहीं।

### `logSecurityEvents`

| | |
|---|---|
| प्रकार | `boolean` |
| डिफ़ॉल्ट | `false` |

चालू होने पर नेटिव सुरक्षा प्रबंधक कुछ सत्यापन विफलताओं का स्थानीय निदान दे सकते हैं। यह flag आपकी monitoring सेवा को telemetry नहीं भेजता और हर सुरक्षा विफलता का इवेंट देने की गारंटी नहीं है। लॉग में API key या बंडल secret न रखें।

---

## Production के लिए अनुशंसित सेटिंग {#recommended-production-posture}

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

`LiveUpdateConfig` में:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## किस खतरे से क्या बचाता है {#threat-model-coverage-at-a-glance}

| खतरा | बचाव |
|---|---|
| अपडेट डाउनलोड पर MITM | HTTPS; pin बदलने का सुरक्षित संचालन कर सकें तो वैकल्पिक certificate pinning |
| समझौता हुआ CA अपडेट domain के लिए नकली cert जारी करे | सही certificate pinning स्वीकार्य TLS key सीमित कर सकती है |
| सर्वर पर कब्ज़ा करके किसी चैनल में हानिकारक बंडल भेजना | Caller द्वारा किए हस्ताक्षर का सत्यापन इसे रोक सकता है, यदि signing key उस सर्वर से बाहर रहे; सर्वर द्वारा प्रबंधित हस्ताक्षर ऐसी अलग सुरक्षा नहीं देते |
| Byte बदलना या अधूरा डाउनलोड | Checksum जाँच (हमेशा चालू) |
| ZIP entry से path traversal | हमेशा चालू archive जाँच; `PATH_TRAVERSAL` त्रुटि |
| बंडल डिस्क सीमा से बड़ा | `maxBundleSize`; `SIZE_LIMIT_EXCEEDED` त्रुटि |
| कॉन्फ़िगरेशन में साधारण HTTP URL | `enforceHttps` से `INSECURE_URL` त्रुटि |
| Signing key लीक | Key बदलें, बंडल फिर sign करें और अगली binary में नया `publicKey` भेजें |
| पुराना, असुरक्षित बंडल फिर भेजना | सर्वर downgrade न दे। वेब अपडेट प्रबंधक सक्रिय और चैनल के लिए दर्ज सर्वोच्च लागू संस्करण जाँचता है; `LiveUpdateConfig.allowDowngrade` विकल्प नहीं है। |

## अक्सर पूछे जाने वाले प्रश्न {#frequently-asked-questions}

### क्या जल्दी सुधार भेजने के लिए हस्ताक्षर जाँच कुछ समय बंद कर सकता हूँ? {#can-i-disable-signature-verification-temporarily-for-a-hotfix}

ऐसा न करें। हस्ताक्षर सत्यापन का अतिरिक्त बचाव तभी उपयोगी है जब वह हमेशा लागू हो। CI signing प्रवाह टूटे तो उसे ठीक करें; डिवाइस पर सत्यापन न हटाएँ।

### पुराने ऐप तोड़े बिना signing key कैसे बदलें? {#how-do-i-rotate-the-signing-key-without-breaking-older-app-versions}

मौजूदा ऐप कॉन्फ़िगरेशन एक OTA बंडल-signing public key स्वीकार करता है। नई key वाला binary प्रकाशित करें और पुराने binary के नए पर आने तक उनके लिए पुरानी key से रिलीज़ sign करते रहें। [Signing key बदलें](/how-to/rotate-signing-keys) में पूरी प्रक्रिया है।

### प्रमाणपत्र नवीनीकरण पर pinning ऐप तोड़ेगी? {#does-certificate-pinning-break-my-app-when-the-cert-is-renewed}

तभी, जब सत्यापित शृंखला से कोई भी कॉन्फ़िगर SPKI pin मेल न खाए। नए leaf में वही public key रह सकती है; intermediate CA pin भी leaf नवीकरण के बाद चल सकता है। Binary में कम से कम एक backup pin भेजें और पुरानी key हटाने से पहले बदलाव की योजना बनाएँ।

### उपयोगकर्ता की घड़ी बहुत गलत हो तो क्या होगा? {#what-happens-if-a-users-clock-is-wildly-wrong}

हस्ताक्षर और checksum जाँच समय पर निर्भर नहीं हैं। TLS प्रमाणपत्र जाँच निर्भर है; घड़ी कई साल गलत हो तो HTTPS कनेक्शन नहीं होगा। SDK इसे छिपाता नहीं; उपयोगकर्ता को घड़ी ठीक करनी होगी।

### क्या डिवाइस पर बंडल encrypt होकर रखे जाते हैं? {#are-bundles-encrypted-at-rest-on-the-device}

बंडल archive ऐप के sandboxed data फ़ोल्डर (Android internal storage, iOS app container) में रहते हैं; आधुनिक OS में ये डिफ़ॉल्ट रूप से encrypted होते हैं (iOS 8+, Direct Boot वाला Android 7+)। SDK अलग encryption परत नहीं जोड़ता: जो ऐप के sandboxed डेटा को पढ़ सकता है, वह पहले ही OS sandbox तोड़ चुका है।

### `logSecurityEvents` की telemetry कहाँ जाती है? {#where-does-telemetry-from-logsecurityevents-go}

कॉन्फ़िगर logger (`enableLogging`) तक। SDK स्वयं किसी तीसरे पक्ष को नहीं भेजता। logger को अपनी monitoring, जैसे Sentry या अपने बैकएंड, से जोड़ना आपके हाथ में है।

---

<div className="nu-author-card">
Native Update टीम के संदर्भ पृष्ठ। मुख्य स्रोत: प्लगइन रिपॉज़िटरी में <code>src/definitions.ts</code>। कोई अंतर दिखे? <a href="https://nativeupdate.aoneahsan.com/contact">हमें बताएँ</a>।
</div>
