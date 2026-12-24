---
sidebar_position: 1
title: App Review — परिचय
description: Android पर Google Play In-App Review और iOS पर SKStoreReviewController के लिए Native Update API, स्थानीय सीमाएँ और प्लेटफ़ॉर्म के निर्णय।
keywords: [native-update app review, capacitor in-app review, SKStoreReviewController, play in-app review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — परिचय

`native-update` का App Review API, Android पर Google Play In-App Review और iOS पर `SKStoreReviewController` से समीक्षा का अनुरोध करता है। पहले प्लगइन अपनी स्थानीय सीमाएँ जाँचता है; फिर स्टोर तय करता है कि शीट दिखेगी या नहीं। अनुरोध का समय किसी तटस्थ, पूरे हुए काम से जोड़ें, उपयोगकर्ता की रेटिंग या भावना से नहीं।

- [तरीके](./methods.md): `requestReview()` और `canRequestReview()`
- [कॉन्फ़िगरेशन](./config.md): `AppReviewConfig` के सभी फ़ील्ड

## कब इस्तेमाल करें

| उद्देश्य | उपयुक्त? | कारण |
|---|---|---|
| ऐप के भीतर ईमानदार समीक्षा माँगना | हाँ | नेटिव शीट खुल सकती है; ब्राउज़र पर नहीं भेजना पड़ता। |
| स्टोर पेज पर समीक्षा लिखवाना | कभी-कभी | नेटिव शीट उपलब्ध न हो तो [कॉन्फ़िगरेशन](./config.md) में `webReviewUrl` दें। |
| लॉन्च पर 5-स्टार रेटिंग माँगना | नहीं | किसी खास अंक की माँग न करें; इंस्टॉल की उम्र और लॉन्च संख्या की जाँच भी लागू है। |
| हर अपडेट के बाद माँगना | नहीं | प्लगइन और प्लेटफ़ॉर्म दोनों बार-बार अनुरोध रोक सकते हैं। |
| किसी काम के पूरा होने पर माँगना | हाँ | वही तटस्थ नियम सभी उपयोगकर्ताओं पर लगाएँ, चाहे उनकी प्रतिक्रिया जैसी भी हो। |

## प्लेटफ़ॉर्म का व्यवहार

| पहलू | Android (Play In-App Review) | iOS (`SKStoreReviewController`) |
|---|---|---|
| नेटिव शीट | ऐप के भीतर | ऐप के भीतर |
| प्रदर्शन की सीमा | Google तय करता है; API कोटा संख्या नहीं देता। | iOS तय करता है; प्लगइन अपनी स्थानीय सीमा भी लगाता है। |
| शीट सच में दिखी या नहीं | पता नहीं चल सकता। | पता नहीं चल सकता। |
| विकास में जाँच | असली डिवाइस पर Play से वितरित टेस्ट बिल्ड। | असली डिवाइस पर development build; OS फिर भी तय करता है। |
| वेब फ़ॉलबैक | `webReviewUrl` नया टैब खोलता है। | `webReviewUrl` नया टैब खोलता है। |

नेटिव परिणाम में `shown` (`displayed` उसका संगतता नाम है) का मतलब प्लेटफ़ॉर्म अनुरोध पूरा होना है। यह शीट दिखने का प्रमाण नहीं है। प्लगइन 365 दिनों की अवधि में अधिकतम तीन अनुरोध दर्ज करता है; प्लेटफ़ॉर्म इन्हें अलग से दबा सकता है। इस संख्या को **अनुरोध** समझें, पक्के प्रदर्शन नहीं।

## डिफ़ॉल्ट सीमाएँ

इनको [कॉन्फ़िगरेशन](./config.md) में बदला जा सकता है:

| विकल्प | डिफ़ॉल्ट | काम |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | इंस्टॉल के बाद थोड़ा उपयोग होने तक रुकना। |
| `minimumDaysSinceLastPrompt` | `90` | अपने अनुरोधों के बीच अंतर रखना। |
| `minimumLaunchCount` | `3` | तुरंत ऐप छोड़ देने वाले नए इंस्टॉल पर अनुरोध न करना। |

[`canRequestReview()`](./methods.md#canrequestreview) किसी नेटिव शर्त के पूरा न होने पर `allowed: false` और `canRequest: false` लौटाता है। `requestReview()` से पहले इसे जाँचें।

## अनुरोध का क्रम

```mermaid
sequenceDiagram
    participant App as आपका Capacitor ऐप
    participant SDK as native-update SDK
    participant Plat as Play / iOS
    Note over App: व्यक्ति एक सामान्य पड़ाव पूरा करता है
    App->>SDK: canRequestReview()
    alt सभी शर्तें पूरी
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: नेटिव समीक्षा संदेश खोलता है
        Plat-->>SDK: केवल "OK" (दिखा या नहीं, पता नहीं)
        SDK-->>App: { shown: true, displayed: true }
    else अभी सीमा लागू है
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

हर फ़्लो में तीन चीज़ें रखें: काम पूरा होने के बाद तटस्थ ट्रिगर, `allowed` जाँचने वाला `canRequestReview()`, और वेब, कियोस्क या Play Services रहित डिवाइस के लिए `webReviewUrl`। हर लॉन्च, पेज बदलने या टाइमर पर अनुरोध न करें।

## आम सवाल

### विकास में कैसे जाँचें?

Android पर असली डिवाइस में Play से वितरित टेस्ट बिल्ड लें। iOS पर असली डिवाइस में development build लें। सफल अनुरोध शीट दिखने की पुष्टि नहीं करता। `debugMode: true` केवल development में प्लगइन की अपनी सीमाएँ हटाता है, स्टोर की नहीं।

### शीट क्यों नहीं दिखी?

इंस्टॉल को 7 दिन न हुए हों, स्थानीय तीन-अनुरोध सीमा पूरी हो गई हो, प्लेटफ़ॉर्म ने शीट दबाई हो, Android पर Play Services न हों, या डिवाइस सेटिंग में समीक्षा बंद हो। प्लगइन `shown: true` लौटाने के बाद भी वास्तविक प्रदर्शन नहीं जान सकता।

### क्या पहले अपना रेटिंग फ़ॉर्म दिखा सकते हैं?

प्रतिक्रिया अलग से ली जा सकती है। लेकिन thumbs-up, NPS या किसी भावना वाले उत्तर के आधार पर तय न करें कि नेटिव समीक्षा अनुरोध किसे मिलेगा। सब पर एक ही तटस्थ नियम लगाएँ।

### क्या यह स्टोर की समीक्षा संख्या में जाता है?

हाँ। नेटिव शीट से दी गई समीक्षा उसी App Store या Play Store लिस्टिंग पर जाती है।

### App Update से क्या संबंध है?

दोनों स्वतंत्र हैं। App Review वर्तमान बाइनरी की समीक्षा माँगता है; App Update नई बाइनरी पर जाने को कहता है। ज़रूरत हो तो एक सत्र में दोनों चल सकते हैं, पर उनकी साझा स्थिति नहीं है।

### क्या शीट का अनुवाद करना होगा?

नहीं। OS डिवाइस की मुख्य भाषा के अनुसार नेटिव शीट दिखाता है।

<div className="nu-author-card">
Native Update team का संदर्भ पेज। परिभाषाओं का स्रोत: प्लगइन रिपॉज़िटरी में <code>src/definitions.ts</code>।
</div>
