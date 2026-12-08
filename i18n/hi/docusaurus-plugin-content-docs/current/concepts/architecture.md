---
sidebar_position: 4
title: आर्किटेक्चर
description: CLI, बैकएंड, SDK रनटाइम, नेटिव मॉड्यूल और स्टोरेज की परतें समझें। बिल्ड, डिप्लॉय और डिवाइस पर डेटा का रास्ता चित्रों में देखें।
keywords: [native-update architecture, ota system architecture, capacitor live update diagram, native-update data flow, ota trust boundaries]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# आर्किटेक्चर

एक CLI, एक SDK, बैकएंड और ऑब्जेक्ट स्टोर होने से `native-update` छोटा सिस्टम लगता है। लेकिन डेटा भरोसे की कई सीमाएँ पार करता है; विफलता समझने के लिए यह भी जानना होता है कि कौन किससे कब बात करता है। आगे चार चित्र हैं: बिल्ड, डिप्लॉय, रनटाइम और इन सबकी भरोसे की सीमाएँ।

चित्र [Mermaid](https://mermaid.js.org/) में हैं और Docusaurus के `@docusaurus/theme-mermaid` प्लगइन से पेज में दिखते हैं।

## घटक

पाँच घटक हैं, हर एक का अलग काम है।

**CLI** डेवलपर के कंप्यूटर और CI पर चलता है। यह स्थानीय बंडल बनाता, हस्ताक्षर और सत्यापन करता है, फिर मैनेजमेंट एक्सेस टोकन से बैकएंड पर रिलीज़ भेजता है। डिवाइस पर कभी नहीं चलता।

**बैकएंड** होस्टेड Native Update सेवा या समान अनुबंध वाला आपका सर्वर है। यह चैनल के वर्तमान बंडल का रिकॉर्ड, डिवाइस ऐप कुंजियों और डैशबोर्ड सत्र का प्रमाणीकरण, तथा एनालिटिक्स लिखना संभालता है।

**ऑब्जेक्ट स्टोर** मूल बंडल ZIP रखता है। होस्टेड सेवा FilesHub लेती है; अपना सर्वर S3, R2, अन्य स्टोर या स्थानीय डिस्क ले सकता है। सामान्य डिवाइस डाउनलोड कम अवधि के हस्ताक्षरित बैकएंड रूट से होते हैं। होस्टेड FilesHub ऑब्जेक्ट सार्वजनिक हैं, इसलिए उनका सीधा URL सामने आने पर रूट के बाहर भी पढ़ा जा सकता है।

**डिवाइस SDK** Capacitor ऐप में JavaScript और नेटिव कोड है। यह बैकएंड कॉल करता है, बंडल डाउनलोड, सत्यापित, तैयार और लागू करता है। `src/web.ts` की TypeScript परत WebView में, `android/src/main/java/com/aoneahsan/nativeupdate/*.kt` की Kotlin परत Android पर और `ios/Plugin/*.swift` की Swift परत iOS पर चलती है।

**डैशबोर्ड** `website/` का वेब पेज है, जहाँ लोग बंडल अपलोड, रोलआउट प्रबंधन और एनालिटिक्स देखते हैं। यह Sanctum प्रमाणीकरण से `/api/dashboard/*` के माध्यम से उसी बैकएंड तक पहुँचता है; डिवाइस जाँच ऐप API कुंजी से `/api/v1/*` पर जाती है।

## बिल्ड के समय का प्रवाह

```mermaid
flowchart LR
    DEV[Developer code]
    CI[CI runner]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(CI secrets:<br/>private key)]
    OUT[Signed bundle<br/>+ .sig sidecar<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|exit 0 on valid| OUT
```

CI डेवलपर के स्रोत से `yarn build` चलाकर स्थिर वेब बंडल बनाता है, फिर CLI के तीन चरण चलाता है। `bundle create` ZIP, मेटाडेटा और SHA-256 चेकसम बनाता है। `bundle sign` CI के गुप्त भंडार से निजी कुंजी पढ़कर `.sig` फ़ाइल बनाता है; कुंजी रिपॉज़िटरी में नहीं जाती। `bundle verify` रिलीज़ रोकने की सुरक्षा जाँच है: रिपॉज़िटरी की सार्वजनिक कुंजी गुप्त भंडार की निजी कुंजी से न मिले तो प्रकाशन से पहले CI रुकता है।

इस प्रवाह से हस्ताक्षरित ZIP, `.sig` और मेटाडेटा JSON—तीन फ़ाइलें निकलती हैं। डिप्लॉय के लिए CI से इसके अलावा कुछ नहीं भेजना पड़ता।

## डिप्लॉय के समय का प्रवाह

```mermaid
sequenceDiagram
    autonumber
    participant CI as Release CLI
    participant BE as Backend API
    participant DB as Database<br/>(builds table)
    participant OS as Object store<br/>(FilesHub/S3/Drive)
    participant DASH as Dashboard

    CI->>BE: Management API upload<br/>{signed bundle, metadata, nu_pat token}
    BE->>BE: Hash uploaded bytes and validate metadata
    BE->>OS: Stream bundle bytes,<br/>visibility=public
    OS-->>BE: Storage URL + ID
    BE->>DB: INSERT build row<br/>(version, channel, storage_path,<br/>checksum, signature, is_active)
    DB-->>BE: build_id
    BE-->>CI: Upload job accepted; CLI waits for result
    Note over DASH: Operator opens dashboard
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: Build rows
    BE-->>DASH: Render build list
```

मैनेजमेंट अपलोड फ़ाइल का हैश निकालता है, मेटाडेटा जाँचता है, डेटा रखता है और बिल्ड रिकॉर्ड बनाता है। CLI मैनेजमेंट एक्सेस टोकन लेता है; डिवाइस ऐप API कुंजी से बिल्ड प्रकाशित नहीं हो सकता। कॉलर हस्ताक्षर दे तो होस्टेड बैकएंड उसे कॉलर की सार्वजनिक कुंजी से सत्यापित किए बिना दर्ज करता है। इंस्टॉल ऐप सक्रिय करने से पहले उसकी जाँच करता है।

दो बातें ध्यान दें। पहली, अपडेट फ़ाइलें अभी सार्वजनिक FilesHub ऑब्जेक्ट हैं। सामान्य डिवाइस डाउनलोड कम अवधि के हस्ताक्षरित बैकएंड रूट से होते हैं, जहाँ डाउनलोड प्रमाणित और दर्ज होता है। सीधा FilesHub URL लीक हो तो वह रूट पार किया जा सकता है; बंडल हस्ताक्षर डेटा की अखंडता बचाता है, उसे पढ़ने से नहीं रोकता। दूसरी, हस्ताक्षर इंस्टॉल ऐप सत्यापित करता है। कॉलर हस्ताक्षर न हो तो बैकएंड अपनी निर्धारित कुंजी से हस्ताक्षर कर सकता है, लेकिन ऐप की केवल बाइनरी में मौजूद सार्वजनिक कुंजी से कॉलर हस्ताक्षर जाँच नहीं सकता।

## रनटाइम प्रवाह — डिवाइस शुरू होने पर

यह अधिकतर इंजीनियरों का मुख्य रास्ता है। शुरुआत और नया बंडल दिखने के बीच SDK के दस काम चित्र में हैं:

```mermaid
sequenceDiagram
    autonumber
    participant APP as Your app code
    participant SDK as native-update SDK
    participant BE as Backend API
    participant OS as Object store
    participant FS as Local filesystem

    Note over APP,FS: First launch on installed binary
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read previously-staged bundle?
    FS-->>SDK: None (first run)
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: Update metadata
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET <signed downloadUrl>
    BE->>OS: Read stored bundle
    OS-->>BE: Bundle ZIP bytes
    BE-->>SDK: Bundle ZIP bytes (streamed)
    SDK->>SDK: SHA-256 check (rejects on mismatch)
    SDK->>SDK: RSA-SHA256 verify when required<br/>against the app's trusted public key
    SDK->>FS: Verify and store bundle as READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Verified bundle
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Mark bundle for next cold start
    Note over APP,FS: App process ends; user starts it again
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read pending bundle path
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Load staged WebView root<br/>from /bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Flip 1.4.0 from `pending` to `verified`
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

यह उदाहरण अगली पूरी शुरुआत के लिए बंडल तैयार करता है। पहली शुरुआत में जाँच, डाउनलोड और सत्यापन होता है; दूसरी में नया बंडल लगता है। सफल रेंडर पर `notifyAppReady()` पुष्टि करता है। बिना पुष्टि की दो नई शुरुआतों के बाद रोलबैक होता है। अभी लागू करना हो तो डाउनलोड के बाद `applyUpdate(bundle.bundleId)` बुलाएँ; ऐप उसी सत्र में फिर लोड होगा।

## भरोसे की सीमाएँ

हर सिस्टम में कुछ सीमाएँ केवल अलग अधिकार वाला पक्ष पार कर सकता है। ये जानने से कौन क्या प्रभावित कर सकता है, स्पष्ट होता है।

```mermaid
flowchart TB
    subgraph TRUSTED[Your control]
        DEV[Developer machine]
        CI[CI runner<br/>+ secret manager]
        BE[Backend server]
        DB[Database]
    end

    subgraph SEMI[Operated by you, exposed to attackers]
        OS[Object store]
    end

    subgraph DEVICE[End-user device]
        APP[Your app's WebView]
        NATIVE[Capacitor native layer]
    end

    subgraph HOSTILE[Hostile environment]
        NET[Network<br/>ISP, WiFi, captive portals]
    end

    DEV -->|push code| CI
    CI -->|signed bundle + .sig| BE
    BE -->|metadata write| DB
    BE -->|store bytes| OS
    BE -->|API contract| NET
    OS -->|bundle bytes via signed URL| NET
    NET -->|HTTPS-secured payloads| APP
    APP -->|bridge calls| NATIVE
```

“आपका नियंत्रण” और “बाहर से प्रभावित हो सकने वाला” भाग स्टोरेज पर अलग होते हैं। सार्वजनिक FilesHub ऑब्जेक्ट URL सामने आए तो सीधे पढ़े जा सकते हैं। कम अवधि वाला हस्ताक्षरित बैकएंड रूट सामान्य डाउनलोड बचाता है और बंडल हस्ताक्षर डिवाइस को बदला डेटा अस्वीकार करने देता है। इनसे लीक सार्वजनिक URL निजी नहीं हो जाता।

नेटवर्क और डिवाइस की सीमा पर HTTPS और वैकल्पिक प्रमाणपत्र पिनिंग है। पिनिंग बिना, आपके डोमेन के वैध TLS प्रमाणपत्र वाला नेटवर्क संचालक बीच में आ सकता है। [सर्टिफ़िकेट पिनिंग](/reference/sdk/security/certificate-pinning) में SDK निर्धारित हैश से न मिलने वाले प्रमाणपत्र वाले सर्वर से बात करने से मना करता है, भले ही दूसरे CA ने वैध प्रमाणपत्र दिया हो।

डिवाइस के भीतर WebView कोड और Capacitor नेटिव परत के बीच Capacitor ब्रिज है। नेटिव परत स्टोरेज और नेटवर्क के OS API बुलाती है। Android निर्धारित उपलब्धता जाँच के लिए WorkManager लेता है; iOS Background App Refresh पंजीकृत करता है। JavaScript परत प्लगइन मेथड से नेटिव कोड बुलाती है, इसलिए ब्रिज मेथड ऐप के विश्वसनीय कोड का हिस्सा हैं।

## संस्करण एक साथ कैसे चलते हैं

दो संस्करण स्वतंत्र रूप से बदलते हैं।

**नेटिव SDK संस्करण** अंतिम इंस्टॉल स्टोर बाइनरी में संकलित प्लगइन कोड है। Kotlin या Swift बदलने के लिए नई बाइनरी चाहिए। नए npm पैकेज की JavaScript बाद के वेब बंडल में हो सकती है, लेकिन डिवाइस पर पहले से मौजूद नेटिव कोड से संगत रहनी चाहिए। नेटिव SDK सुधार नई बाइनरी से पहुँचता है।

**बैकएंड संस्करण** अपना सर्वर फिर डिप्लॉय करने पर या होस्टेड सेवा बदलने पर बदलता है। वायर अनुबंध सक्रिय SDK संस्करणों की ज़रूरतों का मेल होना चाहिए: बैकएंड फ़ील्ड जोड़े, आवश्यक पुराने फ़ील्ड न हटाए। पुराने SDK द्वारा न पढ़े नए फ़ील्ड हानिरहित हैं; आवश्यक फ़ील्ड का न होना उसे तोड़ता है।

इसलिए बैकएंड को उपयोगकर्ताओं के डिवाइस पर अभी सक्रिय सबसे पुराने SDK संस्करण का समर्थन करना होगा। अधिकतर ऐप में यह पिछले 6–12 महीनों की स्टोर रिलीज़ होती हैं; धीरे अपडेट होने वाले एंटरप्राइज़ ऐप में कई साल पुरानी भी हो सकती हैं। वायर अनुबंध बदलते समय इसकी योजना बनाएँ; [API अनुबंध](/backend/api-contract) देखें।

## आगे पढ़ें

- [OTA अपडेट कैसे काम करते हैं](./how-ota-updates-work.md) — इन चित्रों की पूरी प्रक्रिया।
- [सुरक्षा मॉडल](./security-model.md) — जिन खतरों से यह ढाँचा बचाता है।
- [API अनुबंध](/backend/api-contract) — SDK और बैकएंड के बीच सटीक फ़ॉर्मैट।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
