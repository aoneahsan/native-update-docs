---
sidebar_position: 1
title: परिचय
description: native-update एक Capacitor प्लगइन है जो वेब बंडल के OTA अपडेट, स्टोर अपडेट जाँच, समीक्षा अनुरोध और पृष्ठभूमि जाँच करता है।
keywords: [capacitor, native-update, OTA, live updates, hot reload, app updates, in-app updates, app review, code-push alternative]
last_update:
  date: 2026-12-20
  author: Native Update टीम
---

# परिचय

**`native-update` वेब बंडल के OTA अपडेट, स्टोर अपडेट जाँच, मूल समीक्षा अनुरोध और पृष्ठभूमि जाँच के लिए Capacitor प्लगइन है।** OTA से संगत वेब संसाधन भेजे जा सकते हैं, बिना मूल ऐप बाइनरी फिर बनाए। मूल कोड बदलने पर नई स्टोर रिलीज़ चाहिए। SDK होस्टेड Native Update सेवा या दस्तावेज़ित HTTP अनुबंध वाले आपके सर्वर से काम करता है।

पैकेज npm पर [`native-update`](https://www.npmjs.com/package/native-update) नाम से है और Native Update टीम इसे बनाती और रखती है। संस्करण 4.1.2 से पैकेज मालिकाना Native Update License के अंतर्गत है; पुराने संस्करण अपनी प्रकाशित लाइसेंस शर्तें रखते हैं।

Capacitor उपयोग नहीं करते? वही खाता, योजनाएँ और डैशबोर्ड [React Native SDK](/frameworks/react-native), [Flutter SDK](/frameworks/flutter) और [Android](/frameworks/native-android) व [iOS](/frameworks/native-ios) के मूल SDK के लिए भी हैं। हर गाइड बताती है कि किस प्लेटफ़ॉर्म पर क्या अपडेट होता है।

## क्या करता है

| सुविधा | किसका विकल्प | काम |
|---|---|---|
| **लाइव OTA अपडेट** | CodePush / EAS Update / cap-go.com | इंस्टॉल ऐप में JS और संसाधन बंडल भेजता है; चैनल, हस्ताक्षर और rollback सहित। |
| **ऐप के भीतर स्टोर अपडेट** | `itunes.apple.com` और `play.google.com` पर अलग-अलग संस्करण जाँच | Google Play In-App Updates और iOS App Store संस्करण जाँच को एक API से पहुँचाता है। |
| **समीक्षा अनुरोध** | स्वयं बनाए `SKStoreReviewController` और Play Core wrappers | चुने समय पर मूल समीक्षा शीट माँगता है; डिफ़ॉल्ट अंतराल बार-बार अनुरोध रोकते हैं। |
| **पृष्ठभूमि अपडेट** | स्वयं बनाया WorkManager और BGTaskScheduler scheduling | बैटरी और नेटवर्क के अनुसार चुपचाप उपलब्धता जाँचता है; नोटिफ़िकेशन वैकल्पिक हैं। |

पैकेज इन क्षेत्रों को एक सार्वजनिक API से देता है। Android, iOS और web में कुछ settings तथा व्यवहार अलग हैं। रिलीज़ से पहले प्लेटफ़ॉर्म गाइड और [configuration संदर्भ](/reference/sdk/core/config) देखें।

## किसके लिए

- **Capacitor ऐप टीमें** जो Microsoft के बंद App Center पर निर्भर हुए बिना Capacitor 9 पर CodePush जैसे OTA चाहती हैं।
- **React, Vue, Angular या साधारण JavaScript वाले Capacitor ऐप**; SDK किसी एक framework से नहीं बँधा, लेकिन उदाहरण अलग-अलग हैं।
- **अपना अपडेट सर्वर चलाने वाली टीमें**; HTTP अनुबंध पूरा दस्तावेज़ित है और CLI एक छोटा Express सर्वर बनाती है जो इस अनुबंध का जवाब देता है।
- **होस्टेड सेवा चाहने वाली टीमें**; वही SDK एक configuration बदलाव से [Native Update सेवा](https://nativeupdate.aoneahsan.com) से जुड़ता है।

## इसकी सीमाएँ

- **यह CodePush का सीधा बदला नहीं है।** HTTP अनुबंध अलग है। [माइग्रेशन गाइड](/how-to/migrate-from-codepush) देखें।
- **अकेला SDK पूरा सिस्टम नहीं है।** दूसरी ओर होस्टेड Native Update या दस्तावेज़ित अनुबंध लागू करने वाला आपका सर्वर चाहिए।
- **यह मूल बाइनरी अपडेट स्वयं इंस्टॉल नहीं करता।** “ऐप अपडेट” OS को App Store या Play Store से बाइनरी अपडेट करने को कहता है; यह उपयोगकर्ता की ओर से APK डाउनलोड और इंस्टॉल नहीं करता।
- **यह स्टोर समीक्षा का विकल्प नहीं है।** OTA ऐप की मौजूदा बाइनरी के संगत वेब संसाधनों के लिए है। मूल कोड बदलने पर स्टोर में नई रिलीज़ जमा करें। वितरित सामग्री और सुविधाओं पर स्टोर के वर्तमान नियम देखें।

## एक मिनट में बनावट

```mermaid
flowchart LR
    A[आपका Capacitor ऐप] -- जाँच --> B[अपडेट सर्वर]
    B -- बंडल URL --> A
    A -- डाउनलोड और हस्ताक्षर जाँच --> A
    A -- WebView फिर खोलना --> A
    C[CLI: बंडल, हस्ताक्षर, प्रकाशन] --> B
    D[डैशबोर्ड] --> B
```

1. CLI आपके बने वेब ऐप (`dist/`, `build/` आदि) से बंडल बनाती है, विकास फ़ाइलें हटाती है, निजी कुंजी से हस्ताक्षर करके अपलोड करती है।
2. ऐप खोलते या फिर सामने आते समय `NativeUpdate.checkForUpdate()` उपलब्ध बंडल जाँचता है। मूल background workers OS के समय पर उपलब्धता जाँच सकते हैं, पर ऐप बंद होने पर आपका JavaScript flow नहीं चलाते।
3. उपलब्ध बंडल इंस्टॉल करने के लिए `checkForUpdate()`, फिर `downloadUpdate()`, फिर `applyUpdate()` बुलाएँ। प्लगइन HTTPS से डाउनलोड करके लागू करने से पहले डिवाइस पर checksum और सार्वजनिक कुंजी से हस्ताक्षर जाँचता है।

## आगे कहाँ जाएँ

- **पहली बार?** [इंस्टॉलेशन](/getting-started/installation), फिर [त्वरित शुरुआत](/getting-started/quick-start) पढ़ें।
- **इंस्टॉल कर चुके हैं?** [Live Update](/reference/sdk/live-update/overview), [App Update](/reference/sdk/app-update/overview), [App Review](/reference/sdk/app-review/overview) और [Background Update](/reference/sdk/background-update/overview) का संदर्भ देखें।
- **सर्वर चुन रहे हैं?** [सर्वर अवलोकन](/backend/overview) पढ़ें।

## अक्सर पूछे सवाल

### क्या `native-update`, CodePush का विकल्प है?

हाँ। CodePush भी JavaScript बंडल डाउनलोड, सत्यापित और बदलता था। `native-update` Capacitor 9 पर वही प्रक्रिया आपके नियंत्रण वाले दस्तावेज़ित HTTP अनुबंध के साथ देता है।

### क्या यह Capacitor 7 या 6 पर चलता है?

वर्तमान प्रमुख संस्करण (`v5.x`) को Capacitor 9 चाहिए। `package.json` में `@capacitor/core` peer dependency `^9.0.0` है। पुराने Capacitor के लिए Native Update का संगत पुराना प्रमुख संस्करण उपयोग करें, जब तक ऐप की मूल परत अपग्रेड न हो। Capacitor 8 के लिए `native-update@^4.4.7` उपयोग करें (npm टैग `capacitor8`)।

native-update 4.x (Capacitor 8) को केवल 14 फ़रवरी 2027 तक सुरक्षा सुधार मिलेंगे। उसके बाद कोई रिलीज़ नहीं आएगी; Capacitor 9 के साथ native-update 5 इस्तेमाल करें।

### मूल्य क्या है?

Native Update License के तहत npm पैकेज अपने बनाए ऐप में बिना शुल्क इंस्टॉल और उपयोग किया जा सकता है। [होस्टेड सेवा](https://nativeupdate.aoneahsan.com) में Free और मूल्य पन्ने पर दिए सशुल्क प्लान हैं। दस्तावेज़ित अनुबंध लागू करने वाला अपना सर्वर भी जोड़ा जा सकता है; बदलने के लिए एक configuration मान बदलें।

### क्या Apple या Google ऐसे ऐप को मंज़ूरी देगा?

हर ऐप और रिलीज़ पर फ़ैसला संबंधित स्टोर करता है। SDK मौजूदा ऐप में संगत वेब संसाधन बदलने के लिए बनाया गया है, लेकिन इससे मंज़ूरी की गारंटी नहीं मिलती। मूल कोड और क्षमताओं के लिए नई स्टोर रिलीज़ चाहिए। अपने मामले के लिए [App Store दिशानिर्देश](https://developer.apple.com/app-store/review/guidelines/) और [Google Play नीतियाँ](https://play.google.com/about/developer-content-policy/) देखें।

### क्या बंडल पर हस्ताक्षर किए जा सकते हैं?

हाँ; v5 में हस्ताक्षरित अपडेट डिफ़ॉल्ट रूप से आवश्यक हैं। CLI में `keys generate`, `bundle sign` और `bundle verify` हैं। हस्ताक्षर और सत्यापन RSA-SHA256 (SHA-256 के साथ RSASSA-PKCS1-v1_5) उपयोग करते हैं; RSA 2048 और 4096-bit कुंजियाँ समर्थित हैं। बंडल लोड करने से पहले डिवाइस सत्यापन करता है।

### गलत अपडेट कैसे वापस करें?

`NativeUpdate.reset()` डिवाइस को स्टोर वाली ऐप बाइनरी के साथ आए बंडल पर लौटाता है। डैशबोर्ड या API से बंडल निष्क्रिय करने पर नए डाउनलोड रुकते हैं; पहले से इंस्टॉल डिवाइस अपने आप नहीं बदलते। उन्हें स्थानीय `reset()` या सुधार वाली नई रिलीज़ चाहिए। शुरू होने में विफल बंडल के बाद rollback पिछला सही बंडल भी बहाल कर सकता है।

### स्रोत कोड कहाँ है?

Native Update SaaS उत्पाद है, खुला स्रोत नहीं। संकलित कोड और type definitions सहित प्रकाशित पैकेज [npm](https://www.npmjs.com/package/native-update) पर है; उत्पाद का स्रोत कोड निजी है। यह दस्तावेज़ साइट सार्वजनिक संदर्भ है।

---

<div className="nu-author-card">
<strong>Native Update के बारे में</strong>

Native Update और ये दस्तावेज़ Native Update टीम बनाती और रखती है। कोई सवाल या दस्तावेज़ में कमी मिली? <a href="https://nativeupdate.aoneahsan.com/contact">संपर्क पन्ने</a> से लिखें।
</div>
