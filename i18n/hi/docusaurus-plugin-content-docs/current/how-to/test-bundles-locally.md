---
sidebar_position: 6
title: रिलीज़ से पहले OTA बंडल जाँचें
description: हस्ताक्षरित बंडल स्थानीय रूप से सत्यापित करें, स्थानीय मेटाडेटा देखें और टेस्ट चैनल पर जाँच, डाउनलोड तथा लागू करने की प्रक्रिया चलाएँ।
keywords: [native-update local testing, bundle verify, ota test channel, capacitor bundle testing]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# रिलीज़ से पहले OTA बंडल जाँचें

पहले CLI से स्थानीय हस्ताक्षर जाँच करें, फिर होस्टेड टेस्ट चैनल और इंस्टॉल ऐप से डिवाइस प्रक्रिया जाँचें। `native-update server start` निरीक्षण सर्वर है: इसका `/api/latest` रिस्पॉन्स SDK का `/v1/updates/check` अनुबंध **नहीं** है। `serverUrl` इसकी ओर करने से OTA इंस्टॉलेशन की जाँच नहीं होती।

## 1. हस्ताक्षरित ZIP सत्यापित करें

वेब बिल्ड से बंडल बनाएँ, हस्ताक्षर करें और ऐप बाइनरी में निर्धारित सार्वजनिक कुंजी से जाँचें:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

सफल जाँच बताती है कि आर्काइव का हस्ताक्षर इस सार्वजनिक कुंजी से मेल खाता है। इससे यह साबित नहीं होता कि JavaScript चलेगा, सर्वर सही बंडल चुनेगा या डिवाइस उसे इंस्टॉल कर पाएगा।

## 2. स्थानीय बंडल फ़ोल्डर देखें

CLI की फ़ोल्डर सूची और मेटाडेटा रूट देखना हो तो चलाएँ:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

स्थानीय HTTP क्लाइंट से `GET /health`, `GET /api/bundles`, `GET /api/latest?channel=test` और `GET /bundles/<filename>` देखें। यह सर्वर प्रमाणित v5 अपडेट जाँच या हस्ताक्षरित, डिवाइस-संबद्ध डाउनलोड प्रक्रिया लागू नहीं करता। इसे localhost पर रखें; डिवाइस अपडेट बैकएंड की तरह न चलाएँ।

## 3. डिवाइस की वास्तविक प्रक्रिया जाँचें

हस्ताक्षरित बंडल होस्टेड सेवा के **टेस्ट चैनल** या वर्तमान [API अनुबंध](/backend/api-contract) लागू करने वाले दूसरे बैकएंड पर प्रकाशित करें। उसी चैनल, सर्वर URL, ऐप ID, API कुंजी और हस्ताक्षर सार्वजनिक कुंजी वाला टेस्ट बिल्ड इंस्टॉल करें। अपडेट सर्वर HTTPS पर हो।

डिवाइस पर अग्रभूमि मेथड इसी क्रम में चलाएँ:

1. `checkForUpdate()` चलाकर देखें कि टेस्ट बंडल उपलब्ध है या नहीं।
2. उपलब्ध बंडल के लिए `downloadUpdate()` चलाएँ और डाउनलोड परिणाम सत्यापित करें।
3. चुने डाउनलोड किए बंडल ID के साथ `applyUpdate()` चलाएँ।
4. ऐप नया बंडल रेंडर करे तो सामान्य readiness बिंदु से `notifyAppReady()` बुलाएँ।

नेटिव `sync()` केवल उपलब्धता जाँचता है। वह बंडल डाउनलोड, तैयार, लागू या पुष्टि नहीं करता। सही अपडेट और गलत हस्ताक्षर से अस्वीकार बंडल, दोनों जाँचें। अस्वीकार बंडल प्रोडक्शन चैनल पर न डालें।

Android पर `adb logcat` और ऐप UI देखें। iOS पर Xcode में डिवाइस लॉग देखें। लागू या फिर शुरू होने के बाद ऐप में चल रहे बंडल का संस्करण जाँचें और जहाँ उपलब्ध हो, सर्वर का इंस्टॉल रिकॉर्ड भी जाँचें। नेटिव लागू करने और रोलबैक के लिए डिवाइस जाँच आवश्यक है; CLI हस्ताक्षर जाँच या वेब प्रीव्यू इसका प्रमाण नहीं दे सकते।

## संबंधित पेज

- [CLI `server start`](/reference/cli/server-start)
- [पहला OTA अपडेट](/tutorials/first-ota-update)
- [Live Update मेथड](/reference/sdk/live-update/methods)

## रखरखाव

यह गाइड [Native Update टीम](/about) संभालती है।
