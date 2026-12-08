---
sidebar_position: 5
title: App Update — कॉन्फ़िगरेशन
description: v5 में App Update सेटिंग Android, iOS और वेब तक कैसे पहुँचती हैं।
keywords: [AppUpdateConfig, native-update config, appStoreId, packageName, in-app update config]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# App Update — कॉन्फ़िगरेशन

`AppUpdateConfig`, `UpdateConfig` का `appUpdate` भाग है। किसी दूसरे SDK मेथड से **पहले** इसी आकार का ऑब्जेक्ट `NativeUpdate.configure()` को दें। नेटिव Android और iOS ब्रिज को यह नेस्टेड भाग मिलता है। वेब संस्करण इसे सपाट इनिशियलाइज़ेशन ऑब्जेक्ट में बदलता है और केवल `appStoreId` तथा `packageName` रखता है।

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` अलग टाइप, `PluginInitConfig`, लेता है। उसमें `appStoreId` और `packageName` ऊपर के स्तर पर होते हैं; टाइप किया हुआ `appUpdate` भाग नहीं लिया जाता। नेटिव प्लेटफ़ॉर्म पर App Update उप-प्लगइन केवल `configure()` के नेस्टेड भाग से कॉन्फ़िगर होता है। सपाट पहचानकर्ताओं से नेटिव स्टोर व्यवहार बदलने की धारणा न बनाएँ। इनिशियलाइज़ेशन के बाद फिर कॉन्फ़िगर करने के लिए `reset()` चाहिए।

## हर फ़ील्ड का प्रभाव

| फ़ील्ड | Android | iOS | वेब |
|---|---|---|---|
| `appStoreId` | Play की ऐप-भीतर अपडेट जाँच पर असर नहीं। | नेटिव स्टोर खोलने वाला `Info.plist` का `AppStoreId` या स्पष्ट `openAppStore({ appId })` पढ़ता है; यहाँ नेस्टेड फ़ील्ड नहीं पढ़ता। संस्करण जाँच इंस्टॉल बंडल पहचानकर्ता देखती है। | `configure()` सपाट इनिशियलाइज़ेशन में भेजता है; वर्तमान वेब अपडेट मैनेजर इसे संस्करण जाँच में नहीं इस्तेमाल करता। |
| `packageName` | नेटिव स्टोर खोलने वाला डिफ़ॉल्ट रूप से इंस्टॉल पैकेज लेता है और `openAppStore({ appId })` भी ले सकता है; Play इंस्टॉल ऐप जाँचता है। | असर नहीं। | सपाट इनिशियलाइज़ेशन में भेजा जाता है; वर्तमान वेब मैनेजर इसे संस्करण जाँच में नहीं इस्तेमाल करता। |
| `minimumVersion` | Play जाँच में इस्तेमाल नहीं। | इंस्टॉल संस्करण इससे कम हो तो `getAppUpdateInfo()` प्राथमिकता 5 बताता है। इससे अनुपलब्ध App Store रिलीज़ उपलब्ध नहीं होती। | `configure()` इसे आगे नहीं भेजता। |
| `updatePriority` | प्राथमिकता Play देता है; यह मान इस्तेमाल नहीं होता। | इस्तेमाल नहीं होता; प्राथमिकता 5 `minimumVersion` से आ सकती है। | `configure()` इसे आगे नहीं भेजता। |
| `storeUrl.ios` | इस्तेमाल नहीं। | नेटिव स्टोर खोलने वाला इस URL से App Store ID निकाल सकता है। | `configure()` इसे आगे नहीं भेजता। |
| `storeUrl.android` | नेटिव स्टोर खोलने वाला इसे नहीं लेता। | इस्तेमाल नहीं। | `configure()` इसे आगे नहीं भेजता। |
| `checkOnAppStart` | अपने आप जाँच लागू नहीं है। | अपने आप जाँच लागू नहीं है। | `configure()` इसे आगे नहीं भेजता। |
| `allowDowngrade` | Play अपडेट जाँच में इस्तेमाल नहीं। | App Store खोज में इस्तेमाल नहीं। | `configure()` इसे आगे नहीं भेजता। |

Android ब्रिज नेस्टेड कॉन्फ़िगरेशन सहेजता है, लेकिन अपडेट मौजूद है या नहीं, कौन सी प्रक्रिया और प्राथमिकता अनुमत है—यह Google Play तय करता है। iOS ब्रिज इंस्टॉल ऐप के बंडल पहचानकर्ता से Apple का कैटलॉग जाँचता है।

## होस्ट ऐप में रिलीज़ नीति लागू करें

ऐप शुरू या फिर सक्रिय होने पर `getAppUpdateInfo()` स्पष्ट रूप से चलाएँ। आपके उत्पाद को नई बाइनरी अनिवार्य चाहिए तो यह नियम होस्ट ऐप में लागू करें और Play अनुमति दे तो `performImmediateUpdate()`, अन्यथा सही स्टोर के लिए `openAppStore({ appId })` दें। ऊपर के फ़ील्ड अपने आप अनिवार्य अपडेट रोक नहीं बनाते।

[App Update मेथड](./methods.md) और [अपडेट कब लागू करें](../../../concepts/update-strategies-compared.md) देखें।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
