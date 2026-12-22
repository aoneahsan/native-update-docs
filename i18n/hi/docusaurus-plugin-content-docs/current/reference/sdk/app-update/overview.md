---
sidebar_position: 1
title: App Update — परिचय
description: Google Play In-App Updates और iOS App Store संस्करण जाँच के लिए native-update का साझा API और प्लेटफ़ॉर्म के अनुसार उसका व्यवहार।
keywords: [native-update app update, capacitor in-app updates, play in-app updates, ios app store version check, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — परिचय

`native-update` का App Update API एक ही इंटरफ़ेस से Google Play के इन-ऐप अपडेट और iOS की App Store संस्करण जाँच उपलब्ध कराता है। Android ऐप के भीतर Play अपडेट शुरू कर सकता है। iOS इंस्टॉल के लिए App Store खोलता है। नेटिव कोड में बदलाव के लिए नया स्टोर बाइनरी चाहिए; Live Update उसे नहीं पहुँचा सकता।

- [तरीके](./methods.md): TypeScript सिग्नेचर सहित पाँचों तरीके
- [प्रकार](./types.md): `AppUpdateInfo` और `OpenAppStoreOptions`
- [इवेंट](./events.md): सात जीवनचक्र इवेंट
- [कॉन्फ़िगरेशन](./config.md): `AppUpdateConfig` के सभी फ़ील्ड

## कब इस्तेमाल करें

| उद्देश्य | उपयुक्त? | तरीका |
|---|---|---|
| नेटिव कोड की ज़रूरी मरम्मत | हाँ | Android पर `immediateUpdateAllowed` हो तो `performImmediateUpdate()`; iOS पर App Store खोलें। |
| बिना बाधा वाला डाउनलोड | केवल Android | `startFlexibleUpdate()`। |
| स्टोर पेज खोलना | सभी प्लेटफ़ॉर्म | `openAppStore()`। |
| केवल JavaScript या वेब एसेट बदलना | नहीं | [Live Update](../live-update/overview.md) लें। |
| अपडेट फ़ाइल स्वयं पहुँचाना | नहीं | App Update केवल स्टोर के प्रबंधित फ़्लो शुरू करता है। |

## प्लेटफ़ॉर्म के अनुसार व्यवहार

| तरीका | Android (Play Core) | iOS (App Store) | वेब |
|---|---|---|---|
| `getAppUpdateInfo()` | उपलब्ध संस्करण, प्राथमिकता और अनुमत Play फ़्लो। | बंडल ID से App Store संस्करण जाँच। | कोई स्टोर बाइनरी अपडेट नहीं। |
| `performImmediateUpdate()` | Play का तत्काल अपडेट फ़्लो माँगता है। | App Store खोलता है; iOS में ऐसा इन-ऐप इंस्टॉल फ़्लो नहीं है। | नेटिव स्टोर इंस्टॉल नहीं होता। |
| `startFlexibleUpdate()` | Play से पृष्ठभूमि में डाउनलोड और सामने प्रॉम्प्ट। | समर्थित नहीं; `PLATFORM_NOT_SUPPORTED`। | समर्थित नहीं। |
| `completeFlexibleUpdate()` | डाउनलोड पूरा होने पर Play से इंस्टॉल की माँग। | समर्थित नहीं। | समर्थित नहीं। |
| `openAppStore()` | कॉन्फ़िगर किए `packageName` का Play लिंक। | कॉन्फ़िगर किए `appStoreId` का App Store लिंक। | स्टोर का वेब पेज नए टैब में। |

ज़रूरी नेटिव सुधार के लिए पहले उपलब्धता जाँचें:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## अपडेट प्राथमिकता (Android)

Play हर रिलीज़ को 0–5 प्राथमिकता देता है; बड़ी संख्या अधिक ज़रूरी संकेत है। Android इसे `AppUpdateInfo.updatePriority` में लौटाता है। iOS में कॉन्फ़िगर किया `minimumVersion` इंस्टॉल संस्करण से आगे हो तो 5 आ सकता है। किसे क्या दिखाना है और पहुँच कब रोकनी है, यह आपका ऐप तय करता है।

| प्राथमिकता | सामान्य स्थिति | UI का विकल्प |
|---|---|---|
| 0 | जल्दी नहीं | अगली रिलीज़ तक प्रॉम्प्ट छोड़ें। |
| 1–2 | छोटे सुधार | बंद किया जा सकने वाला बैनर। |
| 3 | ज़रूरी सुधार | एक बार टाला जा सकने वाला डायलॉग। |
| 4 | गंभीर सुधार | अपडेट माँगें; अनुमत Play फ़्लो चुनें। |
| 5 | सुरक्षा या डेटा की शुद्धता | अनुमत होने पर तत्काल Play फ़्लो माँगें; ऐप स्तर की संस्करण शर्त स्वयं लागू करें। |

Android की प्राथमिकता Play रिलीज़ में तय करें। iOS को Play प्राथमिकता नहीं मिलती; App Store जाँच `clientVersionStalenessDays` लौटा सकती है और `minimumVersion` से 5 का संकेत मिल सकता है। ये फ़ील्ड स्वयं ऐप की पहुँच नहीं रोकते।

## फ़्लो का क्रम

```mermaid
sequenceDiagram
    participant App as आपका Capacitor ऐप
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: Play Core / iTunes में खोज
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, तुरंत अपडेट की अनुमति
        App->>SDK: performImmediateUpdate()
        SDK->>Store: पूरी स्क्रीन वाला अपडेट खोलता है
        Store-->>App: इंस्टॉल Play सँभालता है
    else कम ज़रूरी (Android, लचीला)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: बैकग्राउंड में डाउनलोड
        SDK-->>App: appUpdateProgress इवेंट
        Store-->>SDK: appUpdateReady इवेंट
        App->>SDK: completeFlexibleUpdate()
    else iOS या दूसरा रास्ता
        App->>SDK: openAppStore()
        SDK->>Store: स्टोर का सीधा लिंक
    end
```

हर फ़्लो में काम करने वाला स्टोर गंतव्य रखें। Android इंस्टॉल पैकेज नाम ले सकता है। iOS को कॉल का App Store ID, `storeUrl.ios` या ऐप का `AppStoreId` चाहिए; [कॉन्फ़िगरेशन](./config.md) देखें। न्यूनतम संस्करण की शर्त चाहिए तो Play प्राथमिकता और iOS `minimumVersion` केवल संकेत देते हैं; रोक अपने ऐप में लागू करें। तत्काल और flexible फ़्लो Android तक सीमित हैं, इसलिए `openAppStore()` फ़ॉलबैक रखें।

## आम सवाल

### iOS में तत्काल या flexible अपडेट क्यों नहीं?

प्लगइन iOS पर App Store संस्करण जाँचता और इंस्टॉल के लिए स्टोर खोलता है। Play जैसी बाइनरी इंस्टॉल प्रक्रिया वहाँ शुरू नहीं कर सकता।

### Android के दोनों फ़्लो में क्या अंतर है?

Immediate में Play सामने अपडेट फ़्लो दिखाता है। Flexible में ऐप के चलते हुए डाउनलोड होता है; डाउनलोड के बाद `completeFlexibleUpdate()` से Play को इंस्टॉल पूरा करने के लिए कहें। रद्द होने या असफल अनुरोध को होस्ट ऐप सँभालता है।

### Play Store रहित डिवाइस कैसे पहचानें?

ऐसे डिवाइस पर `getAppUpdateInfo()` में `updateAvailable`, `flexibleUpdateAllowed` और `immediateUpdateAllowed` `false` होंगे। अपडेट शुरू करने से पहले फ़्लैग जाँचें।

### क्या tvOS, watchOS या wearOS समर्थित हैं?

नहीं। लक्ष्य iOS, iPadOS और Android फ़ोन व टैबलेट हैं।

### उत्पादन से पहले कैसे जाँचें?

Play से वितरित टेस्ट बिल्ड और उससे ऊँचे उपलब्ध संस्करण को असली डिवाइस पर जाँचें। iOS का स्टोर लिंक अलग से जाँचें। नकली मेटाडेटा उत्तर को सफल नेटिव अपडेट का प्रमाण न मानें।

### क्या यह समीक्षा प्रॉम्प्ट की सीमा में गिना जाता है?

नहीं। App Update और App Review स्वतंत्र हैं; [App Review](../app-review/overview.md) की सीमाएँ अलग हैं।

<div className="nu-author-card">
Native Update team का संदर्भ पेज। स्रोत: प्लगइन रिपॉज़िटरी में <code>src/definitions.ts</code>। अंतर दिखे तो <a href="https://nativeupdate.aoneahsan.com/contact">हमें बताएँ</a>।
</div>
