---
sidebar_position: 1
title: Live Update — परिचय
description: Live Update API इंटरनेट के ज़रिए इंस्टॉल किए हुए Capacitor ऐप तक JavaScript बंडल पहुँचाता है। विधियों और प्रकारों का संदर्भ पढ़ने से पहले यह पृष्ठ देखें।
keywords: [native-update live update, capacitor OTA api, live update overview, native-update sync, native-update bundle]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — परिचय

**`native-update` का Live Update API इंटरनेट के ज़रिए इंस्टॉल किए हुए Capacitor ऐप में JavaScript बंडल पहुँचाता है। रनटाइम पर ऐप के साथ आए वेब assets बदल जाते हैं, इसलिए ऐप दोबारा बनाकर स्टोर में जमा नहीं करना पड़ता।** प्लगइन की चार सुविधाओं (App Update, App Review और Background Update सहित) में इसका दायरा सबसे बड़ा है: 20 विधियाँ, 11 प्रकार, 5 enum, 2 इवेंट और एक कॉन्फ़िगरेशन ऑब्जेक्ट।

पहले यहाँ से अवधारणा समझें; पूरा संदर्भ इन पृष्ठों पर है:

- [विधियाँ](./methods.md) — हर सार्वजनिक विधि का TypeScript हस्ताक्षर, पैरामीटर, परिणाम, त्रुटियाँ और उदाहरण
- [प्रकार](./types.md) — `BundleInfo`, `SyncOptions`, `SyncResult`, `DownloadOptions` आदि
- [Enum](./enums.md) — `UpdateStrategy`, `UpdateMode`, `BundleStatus`, `SyncStatus`, `ChecksumAlgorithm`
- [इवेंट](./events.md) — `downloadProgress`, `updateStateChanged`
- [कॉन्फ़िगरेशन](./config.md) — `LiveUpdateConfig` के हर फ़ील्ड का विवरण

## Live Update कब इस्तेमाल करें {#when-to-use-live-update}

| आपका उद्देश्य | क्या यह उपयुक्त है? | विवरण |
|---|---|---|
| App Store/Play Store में नया बिल्ड भेजे बिना JS/CSS/asset सुधार देना | ✅ हाँ | यही मुख्य उपयोग है। |
| डाउनलोड पूरा होने पर ज़रूरी सुधार लागू करना | ✅ हाँ | उपयोगकर्ता जब ऐप फिर लोड होने की अपेक्षा करे, तब `applyUpdate()` चलाएँ। |
| चैनल के अनुसार सुविधाओं का A/B परीक्षण | ✅ हाँ | `production`, `staging`, `beta` आदि चैनल और `setChannel()` इस्तेमाल करें। |
| तय प्रतिशत उपयोगकर्ताओं तक धीरे-धीरे रिलीज़ पहुँचाना | ✅ हाँ | बैकएंड का rollout उत्तर sync प्रवाह से जोड़ें। |
| उपयोगकर्ता से App Store binary अपडेट करवाना | ❌ नहीं | इसके लिए App Update API है। |
| नेटिव Kotlin/Swift कोड बदलना | ❌ नहीं | नेटिव कोड के लिए नया स्टोर बिल्ड चाहिए। |
| उपयोगकर्ता offline हो तब चुपचाप ऐप अपडेट करना | ❌ नहीं | अपडेट के लिए HTTP अनुरोध चाहिए। |

## काम करने का मॉडल {#the-mental-model}

```mermaid
stateDiagram-v2
    state "सक्रिय" as Active
    state "डाउनलोड हो रहा है" as Downloading
    state "तैयार" as Ready
    state "विफल" as Failed
    [*] --> Active: binary के साथ आया बंडल
    Active --> Downloading: जाँच के बाद downloadUpdate()
    Downloading --> Ready: checksum और हस्ताक्षर सही
    Downloading --> Failed: सत्यापन या नेटवर्क त्रुटि
    Ready --> Active: applyUpdate() या अगले cold start पर सक्रिय
    Active --> Active: notifyAppReady() से नए बंडल की पुष्टि
    Active --> [*]: reset() से मूल बंडल पर वापसी
```

डिवाइस पर हर बंडल पाँच स्थितियों में से एक में होता है ([Enum](./enums.md#bundlestatus) पृष्ठ पर परिभाषाएँ)। विधियाँ स्थिति पढ़ती हैं, उसे आगे बढ़ाती हैं या पिछली स्थिति पर लौटाती हैं।

## जीवनचक्र सरल भाषा में {#the-lifecycle-in-plain-english}

1. **ऐप शुरू होता है** और binary के साथ आया या हाल में सक्रिय हुआ OTA बंडल लोड करता है।
2. **`checkForUpdate()` चलता है**, आम तौर पर लॉन्च या resume पर। प्लगइन डिवाइस के चैनल पर नवीनतम संस्करण सर्वर से पूछता है। Android और iOS पर `sync()` भी जाँचता है, लेकिन इंस्टॉल नहीं करता।
3. अपडेट मिलने पर **आपका कोड `downloadUpdate()` चलाता है**। संभव हो तो प्लगइन delta patch, नहीं तो पूरा ZIP डाउनलोड करता है; SHA-256 और RSA-SHA256 हस्ताक्षर जाँचकर बंडल को `READY` रखता है।
4. जब उपयोगकर्ता ऐप फिर लोड होने की अपेक्षा करे, **आपका कोड `applyUpdate()` चलाता है**। बाद में बदलना हो तो डाउनलोड के बाद `set({ ...bundle, applyOn: 'next-start' })` इस्तेमाल करें।
5. नया बंडल सही दिखने पर **आपका कोड `notifyAppReady()` चलाता है**। इसके बिना दो cold start पूरे होने पर प्लगइन पिछले बंडल पर लौटता है।
6. **Rollback** (`reset()`) डिवाइस को App Store/Play Store binary के साथ आए बंडल पर लौटाता है।

## विधियों के समूह {#method-groupings}

20 विधियाँ छह कामों में बँटी हैं:

| समूह | विधियाँ | कार्य |
|---|---|---|
| **जाँच** | `sync`, `getLatest`, `checkForUpdate` | सर्वर से पूछना और अगला कदम तय करना |
| **डाउनलोड** | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | बंडल डाउनलोड, चल रहे हस्तांतरण देखना या रोकना |
| **लागू करना और rollback** | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | डाउनलोड किया बंडल सक्रिय करना, स्वस्थ घोषित करना या वापस लौटना |
| **निरीक्षण** | `current`, `list` | डिवाइस पर मौजूद बंडल पढ़ना |
| **कॉन्फ़िगरेशन** | `setChannel`, `setUpdateUrl` | चैनल बदलना; `setUpdateUrl` अप्रचलित और निष्क्रिय है, क्योंकि सर्वर कॉन्फ़िगरेशन लॉक है |
| **रखरखाव** | `delete`, `validateUpdate` | पुराने बंडल हटाना और सहेजे बंडल को फिर सत्यापित करना |

## हर Live Update प्रवाह में क्या चाहिए {#what-every-live-update-flow-needs}

Production में ये तीन बातें अनिवार्य हैं:

1. **हस्ताक्षर किया हुआ बंडल।** [कॉन्फ़िगरेशन](./config.md) में `requireSignature: true` और `publicKey` रखें। बिना हस्ताक्षर बंडल केवल development में उपयोगी हैं।
2. **पहली सार्थक rendering के बाद `notifyAppReady()`।** इसके बिना नया बंडल असफल शुरुआत माना जा सकता है और बार-बार असफल cold start के बाद rollback हो सकता है।
3. **`serverUrl` के लिए HTTPS।** साधारण HTTP शुरुआत में अस्वीकार होता है। iOS App Transport Security भी अनुरोध रोकता; प्लगइन हर प्लेटफ़ॉर्म पर एक समान त्रुटि देता है।

## इस्तेमाल की लागत {#what-it-costs-to-use}

SDK के लिए कोई शुल्क नहीं: [Native Update License](/about) के तहत आपके बनाए ऐप में npm पैकेज मुफ़्त इस्तेमाल किया जा सकता है। सर्वर के लिए दो विकल्प हैं:

- **होस्ट की गई [Native Update सेवा](https://nativeupdate.aoneahsan.com)** — Free योजना छोटे ऐप के लिए है; paid योजनाएँ pricing पृष्ठ पर हैं।
- **अपना सर्वर चलाएँ**, जो [API अनुबंध](/backend/api-contract) लागू करे।

SDK में किसी तीसरे पक्ष को डेटा भेजने वाले telemetry hook नहीं हैं।

## अक्सर पूछे जाने वाले प्रश्न {#frequently-asked-questions}

### बंडल कितना बड़ा हो सकता है? {#how-big-can-a-bundle-be}

डिफ़ॉल्ट `maxBundleSize` 100 MB और `maxUncompressedBundleSize` 500 MB हैं; दोनों [Live Update कॉन्फ़िगरेशन](./config.md) में बदले जा सकते हैं। OTA रिलीज़ की सामग्री तय करते समय उपयोगकर्ताओं के नेटवर्क की स्थिति भी देखें।

### क्या Live Update से नेटिव कोड भेज सकता हूँ? {#can-i-push-native-code-via-live-update}

नहीं। प्लगइन केवल वेब परत बदलता है: JavaScript, HTML, CSS, fonts, images, JSON और वेब बिल्ड के अन्य assets। कम्पाइल किए Kotlin या Swift कोड के बदलाव के लिए नया स्टोर बिल्ड चाहिए।

### Rollback कैसे तय करता है कि क्या ख़राब है? {#how-does-rollback-decide-what-is-broken}

नए बंडल का हर cold start जो `notifyAppReady()` के बिना समाप्त होता है, असफल शुरुआत गिना जाता है। लगातार दो बार ऐसा होने पर अगला cold start बंडल को असफल मानकर पिछले पर लौटता है। ख़राब रिलीज़ आगे न पहुँचे, इसके लिए सर्वर पर उसका rollout रोकें। जिन डिवाइस में वह इंस्टॉल हो चुका है, उन्हें अपना rollback या सुधार वाली रिलीज़ चाहिए।

### क्या delta update समर्थित हैं? {#does-it-support-delta-updates}

हाँ। बैकएंड के पास डिवाइस के मौजूदा बंडल का patch हो तो v5 सत्यापित `NUDELTA/1` copy/literal patch डाउनलोड कर सकता है। क्लाइंट patch checksum, source checksum, संचालन सीमाएँ, target size और अंतिम target checksum जाँचता है; फिर सामान्य बंडल हस्ताक्षर सत्यापित करता है। Patch की कोई भी विफलता होने पर हस्ताक्षर किए पूरे ZIP का डाउनलोड अपने आप होता है। केवल पूरे बंडल चाहिए तो `enableDeltaUpdates: false` रखें।

### डिफ़ॉल्ट चैनल कौन से हैं? {#what-channels-ship-by-default}

SDK चैनल नामों की निश्चित सूची लागू नहीं करता। आम नाम हैं `production`, `staging`, `beta`, `dev`। बैकएंड अक्सर मनचाही channel string स्वीकार करता है; अपने बैकएंड की अनुमति डैशबोर्ड में ऐप की channel सूची से पुष्टि करें।

### क्या emulator/simulator में अपडेट कर सकता हूँ? {#can-i-update-on-emulators-simulators}

परीक्षण के लिए [कॉन्फ़िगरेशन](./config.md) में `allowEmulator: true` रखें। डिफ़ॉल्ट `false` है।

---

<div className="nu-author-card">
Native Update टीम के संदर्भ पृष्ठ। मुख्य स्रोत: प्लगइन रिपॉज़िटरी में <code>src/definitions.ts</code>। कोई अंतर दिखे? <a href="https://nativeupdate.aoneahsan.com/contact">हमें बताएँ</a>।
</div>
