---
sidebar_position: 3
title: Web प्लेटफ़ॉर्म गाइड
description: Browser में Native Update का व्यवहार और प्रकाशित web ऐप नया build कैसे पाता है।
keywords: [native-update web, capacitor web, service worker updates, PWA]
last_update:
  date: 2026-12-02
  author: Native Update टीम
---

# Web प्लेटफ़ॉर्म गाइड

Browser, Android या iOS bridge के बजाय प्लगइन का web implementation उपयोग करता है। इससे web विकास और deploy में साझा ऐप कोड चल सकता है, लेकिन अपडेट प्रक्रिया मूल OTA से अलग है।

## अपडेट जाँच

Web पर `getLatest()` वर्तमान service-worker registration में प्रतीक्षा कर रहे worker को जाँचता है। `checkForUpdate()` सामान्य उपलब्धता परिणाम देता है। `sync()` registration से अपडेट माँगता है और प्रतीक्षा करने वाला worker हो तो उसे `SKIP_WAITING` भेजकर `UPDATE_AVAILABLE` लौटाता है। यह मूल बंडल ZIP डाउनलोड या खोलता नहीं है।

Browser के नए संसाधन web deploy से आते हैं। Cache न रखने वाला PWA worker नया build तैयार होने पर खुले टैब सँभाल सकता है; ऐप को पन्ना जबरन reload किए बिना ताज़ा डेटा फिर पढ़ना चाहिए। Worker को अपने web ऐप की startup प्रक्रिया में पंजीकृत करें। `setInterval` से अपडेट poll न करें और browser में मूल बंडल इंस्टॉल करने के लिए `sync()` पर निर्भर न रहें।

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // ऐप का service worker नया build सँभालता है; ज़रूरत के अनुसार डेटा फिर पढ़ें।
}
```

## Browser के अन्य methods

`current()`, `list()`, `set()` और `delete()` SDK संगतता के लिए browser में बंडल सूची रखते हैं। यह स्थानीय सूची है; प्रकाशित web फ़ाइलों को नहीं बदलती। `notifyAppReady()` वर्तमान काल्पनिक बंडल को सही चिह्नित करता है। Host ऐप स्पष्ट रूप से बुलाए तो `reload()` browser पन्ना फिर खोलता है।

Web पर `getAppUpdateInfo()` किसी स्टोर binary अपडेट की सूचना नहीं देता। `performImmediateUpdate()`, `startFlexibleUpdate()` और `completeFlexibleUpdate()` उपलब्ध नहीं हैं। `requestReview()` मूल स्टोर शीट नहीं दिखा सकता; उसका परिणाम `shown: false` और `displayed: false` होता है। Web समीक्षा के लिए ऐप का अपना स्टोर लिंक उपयोग करें।

`configure({ config })` प्लगइन की configuration स्वीकार करता है। उपयोग होने पर update server URL HTTPS होना चाहिए। संवेदनशील कुंजियाँ browser sessions के बीच सहेजी नहीं जातीं; हर initialization में फिर दें। `getSecurityInfo()` सुरक्षा settings बताता है, कुंजी का fingerprint नहीं।

## सही रास्ते का परीक्षण

Web के लिए वास्तविक output बनाकर serve करें, फिर नए deploy पर service worker और network उत्तर जाँचें। Android/iOS बंडल डाउनलोड, हस्ताक्षर सत्यापन, सक्रिय करना और failed-start rollback मूल build पर जाँचें। CLI का स्थानीय `server start` निरीक्षण के लिए metadata देता है; वह v5 डिवाइस अपडेट server नहीं है।

प्लेटफ़ॉर्म अनुबंध के लिए [Live Update methods](/reference/sdk/live-update/methods) और [Background Update overview](/reference/sdk/background-update/overview) देखें।

## रखरखाव

[Native Update टीम](/about) `native-update` और इस पन्ने को बनाए रखती है।
