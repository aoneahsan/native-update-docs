---
sidebar_position: 3
title: सुरक्षा — Certificate Pinning
description: native-update में CertificatePinning और CertificatePin प्रकारों का संदर्भ तथा सर्वर के TLS प्रमाणपत्र से SHA-256 pin निकालने की OpenSSL विधि।
keywords: [certificate pinning, native-update TLS, CertificatePin, SHA-256 pin, update server pinning, MITM defence]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# सुरक्षा — Certificate Pinning

**Certificate pinning आपके ऐप को सर्वर की TLS प्रमाणपत्र शृंखला की एक या अधिक public key से बाँधता है।** इसे `PluginInitConfig` में `SecurityConfig.certificatePinning` के तहत कॉन्फ़िगर करें। नेटिव SDK पूरे प्रमाणपत्र का fingerprint नहीं, `sha256/<base64>` प्रारूप के SPKI hash मिलाता है।

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## प्रकार {#types}

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `enabled` | `boolean` | हाँ | मुख्य स्विच। `false` होने पर `pins` भरा हो तब भी pinning बंद रहती है। |
| `pins` | `CertificatePin[]` | हाँ | हर pinned hostname के लिए एक entry। एक hostname के कई pin रखने की अनुमति और सलाह है। |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| फ़ील्ड | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `hostname` | `string` | हाँ | सटीक hostname (wildcard और port नहीं)। हर अनुरोध की URL के host से मिलाया जाता है। |
| `sha256` | `string[]` | हाँ | सत्यापित शृंखला के leaf या intermediate प्रमाणपत्र से एक या अधिक SHA-256 SPKI hash, `sha256/<base64>` प्रारूप में। |

**हर hostname के लिए कम से कम दो pin रखें** — सक्रिय प्रमाणपत्र और एक बैकअप। बैकअप न हो तो अगला प्रमाणपत्र नवीकरण पुराने binary वाले सभी उपयोगकर्ताओं के लिए अपडेट रोक सकता है।

---

## सर्वर से SHA-256 pin निकालें {#extract-a-sha-256-pin-from-your-server}

OpenSSL से प्रमाणपत्र पढ़ें, public key निकालें, hash करें और base64 में बदलें। अपने लाइव सर्वर पर चलाएँ:

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

कॉन्फ़िगरेशन में देने से पहले परिणाम के आगे `sha256/` जोड़ें। बैकअप public key के लिए भी ऐसा करें, जैसे मौजूदा intermediate CA या दूसरी leaf key जिसे आप तैनात कर सकते हैं।

कई प्रमाणपत्रों वाली शृंखला के लिए `openssl s_client -showcerts` से हर प्रमाणपत्र देखें और pin के लिए चुनें। **Leaf public key** का pin सबसे सख़्त है; नवीकरण पर key बदलने से ही pin बदलता है। **Intermediate public key** का pin अधिक उदार है और leaf key बदलने पर भी काम कर सकता है।

---

## कॉन्फ़िगरेशन का उदाहरण {#sample-configuration}

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

Pin जाँच में कनेक्शन असफल होने पर SDK `INVALID_CERTIFICATE` त्रुटि देता है। `logSecurityEvents: true` पर त्रुटि के साथ संबंधित hostname लॉग होता है, प्रमाणपत्र के bytes नहीं।

---

## संचालन सूची {#operational-checklist}

Pinning गलत लागू हो जाए तो नए binary इंस्टॉल होने तक सभी उपयोगकर्ताओं के अपडेट रुक सकते हैं। ये तीन सावधानियाँ रखें:

1. **शुरू से दो public key pin करें।** सक्रिय leaf और बैकअप key, या स्थिर intermediate और उसके प्रस्तावित विकल्प का उपयोग करें।
2. **प्रमाणपत्र और key बदलने की योजना बनाएँ।** नए leaf में वही public key रह सकती है; key बदलने पर उससे मेल खाता pin पहले से ऐप में होना चाहिए। पुराना pin हटाने से पहले पूरी सत्यापित शृंखला जाँचें।
3. **Pin बदलाव नए संस्करण के binary में भेजें।** पुराने प्रमाणपत्र को हटाने से **पहले** अगली App Store/Play Store रिलीज़ में नया pin भेजें। पुराने binary वाले डिवाइस इसलिए काम करते रहेंगे कि पुराना प्रमाणपत्र अभी मान्य है।

Pinning के बाद प्रमाणपत्र बदलना ऐप रिलीज़ की योजना का हिस्सा बन जाता है। बैकअप pin जाँचें और दोनों pin अमान्य होने पर नया binary पहुँचाने का रास्ता रखें।

---

## Pinning कब न करें {#when-not-to-use-pinning}

- **प्रमाणपत्र आपके नियंत्रण में नहीं है।** किसी तीसरे पक्ष के CDN का cert अप्रत्याशित ढंग से बदलता हो तो pinning आगे चलकर टूटेगी। प्रदाता का दर्ज स्थिर intermediate pin करें, यदि उपलब्ध हो, या pinning छोड़ें।
- **अभी शुरुआती development चल रहा है।** localhost के development cert को pin करने से सुरक्षा से ज़्यादा बाधा होगी। Production सर्वर तैयार होने तक `enabled: false` रखें।
- **आपके जोखिम मॉडल में CA पर हमला शामिल नहीं है।** अधिकतर ऐप के लिए `enforceHttps: true` और बंडल हस्ताक्षर सत्यापन पर्याप्त हैं। किसी स्पष्ट कारण पर ही pinning जोड़ें।

## अक्सर पूछे जाने वाले प्रश्न {#frequently-asked-questions}

### क्या Let's Encrypt प्रमाणपत्र pin कर सकता हूँ? {#can-i-pin-to-a-lets-encrypt-certificate}

हाँ। Pin प्रमाणपत्र की public key पर है, उसकी समाप्ति तारीख पर नहीं। नए Let's Encrypt प्रमाणपत्र में वही key रहे तो pin काम करेगा; नई key के लिए मेल खाता pin पहले से ऐप में चाहिए। कुछ टीमें व्यापक भरोसा स्वीकार करते हुए सत्यापित intermediate pin करती हैं। चुनने से पहले वास्तविक शृंखला और key बदलने की योजना देखें।

### Pin जाँच विफल हो तो क्या ऐप क्रैश होगा? {#what-if-a-pin-check-fails-does-my-app-crash}

नहीं। नेटवर्क अनुरोध वाली कॉल से SDK `INVALID_CERTIFICATE` त्रुटि देता है। आपका कोड इसे पकड़कर निर्णय लेता है। आम तौर पर उपयोगकर्ता को “अभी सर्वर सत्यापित नहीं कर सकते; बाद में फिर कोशिश करें” दिखाएँ और ऐप का बाकी उपयोग न रोकें।

### क्या HPKP जैसी report URI इस्तेमाल कर सकता हूँ? {#can-i-use-hpkp-style-report-uris}

प्लगइन HPKP `report-uri` रिपोर्टिंग लागू नहीं करता। `logSecurityEvents: true` रखें और मिलने वाली लॉग entries अपने monitoring में भेजें।

### क्या pinning बंडल की अखंडता बचाती है? {#does-pinning-protect-bundle-integrity}

Pinning सीमित करती है कि अपडेट कनेक्शन के लिए ऐप कौन सी TLS public key स्वीकार करेगा। इससे यह सिद्ध नहीं होता कि सर्वर या storage प्रदाता ने वही बंडल दिया जो आप चाहते थे। Checksum, अपडेट metadata के सापेक्ष बदलाव पकड़ता है; विश्वसनीय ऐप key से सत्यापित हस्ताक्षर, कॉन्फ़िगर होने पर, बंडल bytes प्रमाणित कर सकता है।

### क्या captive portal पर pinning टूटेगी? {#will-pinning-break-under-a-network-captive-portal}

हाँ। Captive portal जानबूझकर कनेक्शन के बीच में आता है, इसलिए pin जाँच विफल होती है। अगली जाँच से पहले उपयोगकर्ता को ब्राउज़र में portal स्वीकार करके फिर जुड़ना होगा। Retry logic में इससे आई `INVALID_CERTIFICATE` त्रुटि को `NETWORK_ERROR` की तरह सँभालें।

---

<div className="nu-author-card">
यह संदर्भ <strong>2026-05-11</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
