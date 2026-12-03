---
sidebar_position: 4
title: bundle create — वेब बिल्ड से OTA बंडल
description: बने हुए वेब फ़ोल्डर को संस्करण वाले ZIP और SHA-256, चैनल व रिलीज़ मेटाडेटा वाली JSON फ़ाइल में बदलें।
keywords: [native-update bundle create, ota bundle zip, capacitor live update package, native-update sha256, ota bundle metadata]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — वेब बिल्ड से OTA बंडल बनाएँ

`native-update bundle create <webDir>` आपके `./dist` या `./www` जैसे बने हुए वेब फ़ोल्डर से संस्करण वाला ZIP और SHA-256 चेकसम सहित साथ की JSON मेटाडेटा फ़ाइल बनाता है। रिलीज़ का क्रम है: बिल्ड → बंडल → हस्ताक्षर → अपलोड। यह कमांड नेटवर्क पर कुछ नहीं भेजता; अपलोड डैशबोर्ड या आपके बैकेंड की रिलीज़ प्रक्रिया से होगा।

## कमांड

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

| तर्क | ज़रूरी | जाँच |
|---|---|---|
| `<webDir>` | हाँ | बना हुआ वेब फ़ोल्डर हो, उसमें ऊपर `index.html` हो; प्रोजेक्ट की जड़ न दें। |

## विकल्प

| विकल्प | डिफ़ॉल्ट | काम |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | ZIP और JSON रखने का फ़ोल्डर; न हो तो बनाया जाता है। |
| `-v, --version <version>` | निकटतम `package.json` का `version`; न मिले तो `YYYY.MM.DD` तारीख | मेटाडेटा में बंडल संस्करण; संभव हो तो SemVer दें। |
| `-c, --channel <channel>` | `production` | `production`, `staging`, `beta`, `canary` जैसे चैनल। |
| `-m, --metadata <json>` | `{}` | अतिरिक्त JSON फ़ील्ड, मानक फ़ील्ड के साथ मर्ज होते हैं। |
| `-h, --help` | — | सहायता दिखाकर बंद हो। |

## उदाहरण

डिफ़ॉल्ट आउटपुट:

```bash
npx native-update bundle create ./www
```

यह `./update-bundles/bundle-<version>-<epoch>.zip` और उसी नाम की `.json` फ़ाइल लिखता है। Staging संस्करण के लिए:

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

अपना रिलीज़ मेटाडेटा जोड़ें:

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

अपने फ़ील्ड दें। `version`, `channel`, `created`, `platform`, `checksum`, `size`, `filename` आरक्षित हैं; `--metadata` में देने पर भी CLI इन्हें अपने मान से बदल देगा। CI में संस्करण `package.json` से लेने के लिए:

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

`package.json` का संस्करण न मिले तो उस दिन की `2026.05.11` जैसी तारीख इस्तेमाल होती है।

## ZIP और मेटाडेटा

`<webDir>` की हर फ़ाइल ZIP की जड़ में जाती है: `<webDir>/index.html` ZIP में `index.html` होगा। zlib स्तर 9 से संपीड़न होता है। JSON का रूप:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` ZIP का hex SHA-256 है। SDK डाउनलोड के दौरान बदलाव पकड़ने और वही बंडल पहले से मौजूद हो तो दोबारा काम छोड़ने के लिए इसे देखता है।

## संवेदनशील फ़ोल्डर की जाँच

स्रोत या गुप्त फ़ाइलें डिवाइस तक न जाएँ, इसलिए कमांड ऊपर के स्तर पर `node_modules`, `.git`, `.env`, `.env.local` या `.env.production` वाला फ़ोल्डर अस्वीकार करता है। ऐसा संदेश मिले तो संभव है आपने बिल्ड आउटपुट के बजाय प्रोजेक्ट की जड़ दी हो। `./dist` या `./www` दें; यह सुरक्षा जाँच बंद नहीं की जा सकती।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `<webDir> is not a directory` | पथ फ़ाइल है या मौजूद नहीं। | बिल्ड आउटपुट फ़ोल्डर दें। |
| `No index.html found in <webDir>` | जड़ में `index.html` नहीं। | bundler का आउटपुट पथ जाँचें। |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | प्रोजेक्ट जड़ दी गई। | `.` के बजाय `./dist` या `./www` दें। |
| `Invalid JSON in --metadata: <reason>` | दिया JSON गलत है। | कुंजियों और टेक्स्ट में double quotes तथा shell escaping जाँचें। |
| `Failed to create bundle: EACCES …` | लिखने या पढ़ने की अनुमति नहीं। | अनुमति सुधारें या लिखने योग्य `--output` दें। |

इन त्रुटियों पर exit code `1`, सफलता पर `0` है। सफल कमांड संस्करण, चैनल, ZIP पथ, आकार, चेकसम और JSON पथ दिखाती है, फिर साइन और अपलोड का अगला कदम बताती है:

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## ध्यान दें

- Node का `crypto.createHash` ZIP को stream करके SHA-256 बनाता है; 100 MB से बड़े बंडल भी पूरे मेमोरी में नहीं आते।
- ID `bundle-<version>-<epoch_ms>` है; मिलीसेकंड टाइमस्टैम्प एक ही संस्करण के दो जल्दी बने बंडलों को अलग करता है।
- एक ही स्रोत के दो रन के चेकसम अलग हो सकते हैं: `created` समय और `archiver` क्रम बदलते हैं। बनने के बाद बंडल न बदलें।
- CLI पुराने प्रकाशित संस्करण नहीं ढूँढ़ता। आपका बैकेंड एक ही `version` और `channel` को दो बार अस्वीकार करे; होस्टेड सेवा ऐसा करती है।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
