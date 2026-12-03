---
sidebar_position: 7
title: अपडेट समस्या सुलझाएँ
description: वास्तविक SDK मेथड से आम समस्याएँ जाँचें—अपडेट न मिलना, डाउनलोड विफल होना, इंस्टॉल अस्वीकार, क्रैश रोलबैक और डैशबोर्ड में अंतर।
keywords: [native-update troubleshooting, capacitor ota not working, update not detected, download fails, rollback after update, native-update debug]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# कैसे करें: अपडेट समस्या सुलझाएँ

ऊपर से नीचे जाँचें। “अपडेट नहीं चल रहा” की अधिकतर शिकायत में चैनल या ऐप ID नहीं मिलती; SDK की गलती नहीं होती।

## अपडेट नहीं मिला

1. **चैनल अपलोड से मिले।** डिवाइस एक चैनल जाँचता है; बिल्ड उसी चैनल पर सक्रिय होना चाहिए।

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **ऐप ID और API कुंजी डैशबोर्ड के उसी ऐप की हों।** दूसरे ऐप की कुंजी से अपडेट नहीं मिलता या 401 आता है। होस्टेड ऐप ID बैकएंड की UUID है, नेटिव पैकेज नाम नहीं।
3. **नए बंडल का संस्करण अधिक हो।** डिवाइस के बताए संस्करण के बराबर या पुराने संस्करण कभी नहीं दिए जाते।
4. **रोलआउट प्रतिशत देखें।** चरणबद्ध रोलआउट के बाहर डिवाइस को सही रूप से `UP_TO_DATE` मिलता है। उसे शामिल करने के लिए डैशबोर्ड में प्रतिशत बढ़ाएँ।
5. **सीधा नेटवर्क अनुरोध देखें।** SDK `GET {serverUrl}/v1/updates/check?channel=…` भेजता है, `X-API-Key`, `X-Device-ID`, `X-Current-Version` और `X-Platform` हेडर के साथ:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   यहाँ `{"available": false}` मिले तो उस चैनल पर बैकएंड के पास नया बंडल नहीं है। अपलोड ठीक करें, ऐप नहीं।

## डाउनलोड विफल है

1. **प्रगति और स्थिति इवेंट देखें।** डाउनलोड से संबंधित इवेंट यही हैं:

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **चेकसम न मिले तो इंस्टॉल जानबूझकर रुकता है।** उसी फ़ाइल को बार-बार भेजने की जगह बंडल फिर बनाकर अपलोड करें।
3. **प्रोडक्शन में HTTPS अनिवार्य है।** साधारण `http` वाला `downloadUrl` अस्वीकार होता है। बंडल HTTPS पर दें।
4. **नेटवर्क अस्थिर हो तो** सर्वर बार-बार जाँचने की जगह डाउनलोड विफल होने पर बढ़ते अंतराल से फिर प्रयास करें:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## इंस्टॉल विफल या अस्वीकार है

1. हस्ताक्षर या चेकसम की समस्या जाँचते समय **बंडल स्पष्ट रूप से सत्यापित करें**:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **हस्ताक्षर सत्यापन:** `liveUpdate.publicKey` की सार्वजनिक कुंजी बंडल पर हस्ताक्षर करने वाली निजी कुंजी से मेल खाए। बदल रहे हैं तो [हस्ताक्षर कुंजियाँ बदलें](/how-to/rotate-signing-keys) देखें।
3. **`minNativeVersion` सीमा:** डिवाइस की बाइनरी से नया नेटिव संस्करण चाहिए तो बैकएंड बंडल नहीं देता। पहले स्टोर अपडेट भेजें।

## अपडेट के बाद ऐप क्रैश हो (रोलबैक)

1. **हर सफल शुरुआत पर `notifyAppReady()` बुलाएँ।** इसके बिना प्लगइन नया बंडल खराब मानकर अपने आप लौटता है:

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **मैन्युअल वापसी:** `await NativeUpdate.reset()` डाउनलोड किए बंडल और initialization स्थिति हटाकर नेटिव डिवाइस को ऐप के मूल बंडल पर लौटाता है। फिर अपडेट जाँच से पहले प्लगइन दोबारा शुरू करें। किसी खास डाउनलोड बंडल पर जाना हो तो `NativeUpdate.list()` से देखें और रीसेट किए बिना उसे लागू करें।
3. पूरी प्रक्रिया के लिए [खराब बंडल वापस लें](/how-to/roll-back-bundle)।

## डैशबोर्ड पर जाँचें

- **बिल्ड “Processing” में अटका:** अपलोड की तैयारी पूरी नहीं हुई। लंबे समय तक “active” न हो तो फिर अपलोड करें।
- **डिवाइस को बिल्ड नहीं मिल रहा:** क्रम से चैनल, ऐप ID, सक्रिय स्थिति और रोलआउट प्रतिशत जाँचें।
- **साइन-इन समस्या:** डैशबोर्ड Google साइन-इन लेता है; उसके डोमेन की कुकी साफ़ करें या निजी विंडो में आज़माएँ।

## डिबग लॉग

विकास में प्लगइन शुरू करते समय विस्तृत SDK लॉग चालू करें:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

फिर वास्तविक निरीक्षण मेथड से स्थिति देखें:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## प्लेटफ़ॉर्म नोट

- **iOS समीक्षा अनुरोध** पर Apple की प्रदर्शन सीमाएँ हैं। डिवाइस पर `requestReview()` जाँचें; `result.shown` या संगतता वाला `displayed` फ़ील्ड अनुरोध पूरा होने की सूचना है, शीट दिखने का प्रमाण नहीं।
- **Android Play ऐप-भीतर अपडेट** (`getAppUpdateInfo()`, `performImmediateUpdate()` आदि) के लिए Play सेवाओं वाले डिवाइस पर ऐप का Play Store से इंस्टॉल होना आवश्यक है।
- **iOS बैकग्राउंड जाँच** के लिए Xcode में होस्ट का Background fetch और प्लगइन की `BGTaskSchedulerPermittedIdentifiers` प्रविष्टि चाहिए। प्लगइन उपलब्धता जाँच के लिए `BGAppRefreshTask` पंजीकृत करता है; बंद ऐप में डाउनलोड या इंस्टॉल नहीं करता।

## अब भी समस्या है?

प्लगइन संस्करण, प्लेटफ़ॉर्म और OS संस्करण, `sync()` परिणाम स्थिति तथा `updateStateChanged` इवेंट इकट्ठे करके [संपर्क पेज](https://nativeupdate.aoneahsan.com/contact) से भेजें।
