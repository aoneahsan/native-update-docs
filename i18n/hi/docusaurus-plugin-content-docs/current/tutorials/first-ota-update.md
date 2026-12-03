---
sidebar_position: 1
title: आपका पहला OTA अपडेट
description: टेस्ट चैनल पर हस्ताक्षरित वेब बंडल प्रकाशित करें, फिर Capacitor 9 डिवाइस पर उसे जाँचें, डाउनलोड करें, लागू करें और पुष्टि करें।
keywords: [native-update tutorial, Capacitor 9 OTA, first live update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# आपका पहला OTA अपडेट

इस गाइड में एक वेब बदलाव OTA से टेस्ट बिल्ड तक पहुँचता है। आपको चलता हुआ Capacitor 9 ऐप, Android या iOS टेस्ट डिवाइस और [होस्टेड Native Update सेवा](https://nativeupdate.aoneahsan.com) का खाता चाहिए। अपडेट सर्वर HTTPS पर हो। पूरी प्रक्रिया उपयोगकर्ताओं तक पहुँचाने से पहले टेस्ट चैनल पर जाँचें।

## 1. ऐप और हस्ताक्षर कुंजी तैयार करें

प्लगइन लगाकर नेटिव प्रोजेक्ट सिंक करें:

```bash
yarn add native-update
npx cap sync
```

रिपॉज़िटरी के बाहर RSA कुंजी जोड़ी बनाएँ। निजी कुंजी से बंडल हस्ताक्षरित होते हैं; ऐप को केवल सार्वजनिक कुंजी मिलती है:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

होस्टेड डैशबोर्ड में ऐप बनाएँ और बैकएंड से मिली उसकी **ऐप ID UUID** तथा डिवाइस जाँच की **ऐप API कुंजी** कॉपी करें। `capacitor.config.ts` का नेटिव पैकेज पहचानकर्ता इससे अलग है। CLI डिप्लॉयमेंट के लिए **मैनेजमेंट एक्सेस टोकन** बनाएँ और शेल या गुप्त भंडार से `NATIVE_UPDATE_TOKEN` के रूप में CLI को दें। निजी कुंजी कमिट न करें।

## 2. ऐप शुरू होते समय एक बार initialize करें

सपाट `PluginInitConfig` फ़ील्ड दें। होस्टेड सर्वर URL में `/api` है; SDK इसके बाद `/v1/updates/check` जोड़ता है।

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // hosted dashboard app_id
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

बिल्ड वातावरण में `VITE_NATIVE_UPDATE_PUBLIC_KEY` को PEM पाठ दें। ऐप API कुंजी एक ऐप से जुड़ी है; डैशबोर्ड में उसे अनुमत मूल पतों या ऐप पहचान तक सीमित करें। [API कुंजी सीमित करें](/how-to/restrict-api-keys) देखें।

ऐप सफलतापूर्वक रेंडर होने के बाद `notifyAppReady()` बुलाएँ। नया लगा बंडल स्वस्थ शुरुआत की पुष्टि करे; लगातार बिना पुष्टि की नई शुरुआतों पर रोलबैक हो सकता है।

## 3. बनाएँ, हस्ताक्षर करें, जाँचें और भेजें

ऐप प्रोजेक्ट से वेब बिल्ड और CLI चलाएँ:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

मैनेजमेंट टोकन `deploy` की अनुमति देता है; ऐप API कुंजी डिवाइस जाँच की। सफल स्थानीय हस्ताक्षर जाँच से कुंजियों और आर्काइव का मेल पता चलता है, लेकिन डिवाइस टेस्ट फिर भी चाहिए।

## 4. डिवाइस प्रक्रिया जाँचें

`test` चैनल वाली टेस्ट बाइनरी इंस्टॉल करें। ऐप UI में सुरक्षित समय पर यह स्पष्ट अग्रभूमि प्रक्रिया चलाएँ:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

नए बंडल के पहले सफल रेंडर पर `NativeUpdate.notifyAppReady()` बुलाएँ। ऐप में दिखता संस्करण और होस्टेड डैशबोर्ड का इंस्टॉल रिकॉर्ड देखें। Android पर `adb logcat`, iOS पर Xcode डिवाइस लॉग देखें। नेटिव प्लेटफ़ॉर्म पर `sync()` केवल उपलब्धता जाँचता है; ऊपर के डाउनलोड और लागू करने की कॉल का विकल्प नहीं है।

अपडेट न मिले तो ऐप ID, चैनल, API कुंजी की सीमाएँ, न्यूनतम नेटिव संस्करण और बंडल का इंस्टॉल संस्करण से नया होना जाँचें। हस्ताक्षर जाँच विफल हो तो बाइनरी की सार्वजनिक कुंजी का `bundle sign` वाली निजी कुंजी से मेल जाँचें। समस्या सुलझाते समय टेस्ट चैनल प्रोडक्शन से अलग रखें।

## अगले चरण

- इवेंट लिसनर और लागू करने के समय के लिए [त्वरित शुरुआत](/getting-started/quick-start)।
- विफलता और रोलबैक जाँच के लिए [रिलीज़ से पहले बंडल जाँचें](/how-to/test-bundles-locally)।
- मेथड हस्ताक्षरों के लिए [Live Update मेथड](/reference/sdk/live-update/methods)।

## रखरखाव

यह गाइड [Native Update टीम](/about) संभालती है।
