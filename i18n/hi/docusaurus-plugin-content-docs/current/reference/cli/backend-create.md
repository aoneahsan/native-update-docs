---
sidebar_position: 9
title: backend create — अपना Express अपडेट सर्वर बनाएँ
description: native-update backend create express एक छोटा Express सर्वर बनाता है, जो प्लगइन की अपडेट जाँच का जवाब देता है, अपलोड किए गए हर बंडल पर हस्ताक्षर करता है और आपके HTTPS प्रॉक्सी के पीछे से उसे डिवाइस तक भेजता है।
keywords: [native-update backend create, अपना OTA सर्वर, Capacitor अपडेट सर्वर, native-update Express सर्वर, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — अपना Express अपडेट सर्वर बनाएँ

**`native-update backend create express` एक छोटा Node.js सर्वर बनाता है, जो प्लगइन की अपडेट जाँच (`GET /v1/updates/check`) का जवाब देता है, अपलोड किए गए हर बंडल पर आपकी निजी कुंजी से हस्ताक्षर करता है और ZIP को डिवाइस तक भेजता है।** यह एक डिवाइस कुंजी के साथ एक ऐप सँभालता है, बंडल JSON इंडेक्स के साथ डिस्क पर रखता है और आपके अपने HTTPS रिवर्स प्रॉक्सी के पीछे चलता है। 5.0.4 से यह पैकेज रिपॉज़िटरी के `example-apps/node-express` वाला ही कोड है; दोनों में अंतर आते ही एक टेस्ट पैकेज का बिल्ड रोक देता है।

खाते, डैशबोर्ड, रोलआउट प्रतिशत, डेल्टा पैच और ऑब्जेक्ट स्टोरेज इसमें नहीं हैं। ये सब होस्टेड सेवा [Native Update](/backend/overview) में मिलते हैं।

## कमांड

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## आर्ग्युमेंट और विकल्प

| आर्ग्युमेंट या विकल्प | डिफ़ॉल्ट | विवरण |
|---|---|---|
| `<type>` | — | `express`, एकमात्र टेम्पलेट। |
| `-o, --output <dir>` | `./native-update-backend` | वह फ़ोल्डर जिसमें फ़ाइलें लिखी जाती हैं। अगर वह पहले से मौजूद है, तो कमांड एग्ज़िट कोड `1` के साथ रुक जाती है और कुछ भी ओवरराइट नहीं करती। |
| `-h, --help` | — | मदद दिखाकर बाहर निकलती है। |

## कौन-सी फ़ाइलें बनती हैं

```
native-update-backend/
├── server.js        # पूरा सर्वर
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # सर्वर जो भी सेटिंग पढ़ता है
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # सेटअप, अपलोड और जाँच की कमांड
```

## रूट

| रूट | कौन बुलाता है | क्या करता है |
|---|---|---|
| `GET /v1/updates/check?channel=production` | प्लगइन | `X-API-Key` और `X-Device-ID` ज़रूरी हैं; `X-Current-Version` पढ़ता है। चैनल का सबसे नया सक्रिय बंडल तभी देता है जब वह डिवाइस के संस्करण से नया हो। |
| `GET /v1/bundles/:id/download` | प्लगइन | बंडल का ZIP भेजता है। |
| `POST /api/bundles/upload` | आप, `X-Admin-Key` के साथ | सिमैंटिक संस्करण वाला 100 MB तक का एक ZIP लेता है, उसका SHA-256 चेकसम निकालता है और ठीक उन्हीं बाइट्स पर RSA-SHA256 से हस्ताक्षर करता है। |
| `GET /api/bundles` | आप, `X-Admin-Key` के साथ | सभी अपलोड की सूची देता है। |
| `GET /api/health` | आपकी निगरानी | `{ "status": "ok" }` लौटाता है। |

अपडेट के जवाब में `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` और `releaseNotes` होते हैं; इन फ़ील्ड का विवरण [API अनुबंध](/backend/api-contract) में है।

## सेटअप

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

`.env` भरें:

| सेटिंग | मान |
|---|---|
| `PUBLIC_BASE_URL` | आपके प्रॉक्सी का HTTPS ऑरिजिन, जैसे `https://updates.example.com`। डाउनलोड URL इसी से बनते हैं। |
| `API_KEY` | एक लंबा रैंडम मान। ऐप इसे `X-API-Key` में भेजता है। |
| `ADMIN_KEY` | अपलोड और सूची के लिए एक अलग लंबा रैंडम मान। |
| `SIGNING_PRIVATE_KEY_FILE` | `keys generate` से बनी `private-….pem` फ़ाइल। |
| `PORT`, `HOST` | प्रॉक्सी प्रोसेस तक कहाँ पहुँचे: डिफ़ॉल्ट `3000` और `127.0.0.1`। `HOST=0.0.0.0` तभी रखें जब प्रॉक्सी किसी दूसरे कंटेनर में चलता हो। |

इसके बाद `npm start` चलाएँ। कोई ज़रूरी मान न हो, या `PUBLIC_BASE_URL` HTTPS न हो, तो सर्वर तुरंत रुक जाता है और बताता है कि क्या गड़बड़ है। प्लगइन बिना एन्क्रिप्शन वाला HTTP स्वीकार नहीं करता, localhost पर भी नहीं, इसलिए डिवाइस हमेशा प्रॉक्सी के रास्ते ही सर्वर तक पहुँचते हैं।

## रिलीज़ अपलोड करें और जाँचें

```bash
npx native-update bundle create ./www --version 1.1.0
# यह जो "File:" पथ दिखाए, वही लें, जैसे:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

जाँच का जवाब ऊपर के फ़ील्ड के साथ `available: true` होता है। जो डिवाइस पहले से `1.1.0` पर है, या किसी दूसरे चैनल की जाँच, उसे `available: false` मिलता है।

## ऐप को सर्वर से जोड़ें

निजी कुंजी की जोड़ीदार सार्वजनिक कुंजी ऐप में रखें और प्लगइन को एक बार कॉन्फ़िगर करें। `serverUrl` में `PUBLIC_BASE_URL` का मान जाता है और `apiKey` में `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## जब अपडेट नहीं दिया जाता

| स्टेटस | बॉडी | कब |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | `X-API-Key` के बिना जाँच। |
| `401` | `{ "code": "API_KEY_INVALID" }` | किसी दूसरी कुंजी से जाँच। कुंजियों की तुलना स्थिर समय में होती है। |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | `X-Device-ID` के बिना जाँच। |
| `401` | `Invalid or missing X-Admin-Key header` | एडमिन कुंजी के बिना अपलोड या सूची। |
| `400` | कारण, जैसे `Only ZIP bundles are accepted` | ऐसा अपलोड जो एक ZIP न हो या जिसमें सिमैंटिक संस्करण न हो। |
| `413` | `Bundle exceeds the 100 MB limit` | 100 MB से बड़ा बंडल। |
| `404` | `Bundle not found` | अनजान बंडल ID। ID पता हो पर फ़ाइल डिस्क से हट चुकी हो, तो जवाब `Not Found` होता है। |

## भरोसा करने से पहले

- एक ही इंस्टेंस चलाएँ। दो प्रोसेस एक साथ `metadata.json` लिखें, तो कोई अपलोड खो सकता है।
- `bundles/` और `metadata.json` का बैकअप रखें। `.gitignore` इन्हें, और `.env` तथा `keys/` को, git से बाहर रखता है।
- निजी कुंजी सर्वर पर ही रहे। जिसके पास यह कुंजी है, वह ऐसे बंडल पर हस्ताक्षर कर सकता है जिसे आपका ऐप स्वीकार करेगा।
- सभी डिवाइस एक ही `API_KEY` इस्तेमाल करते हैं, और डाउनलोड URL जिसके पास भी हो, उसके लिए काम करता है। बड़े डिप्लॉयमेंट में क्या जोड़ें, यह [Node और Express संदर्भ बैकएंड](/backend/node-express-minimal) पेज पर है।

## 5.0.4 से पहले

5.0.3 तक यह कमांड Express, Firebase और Vercel के शुरुआती ढाँचे बनाती थी, जो प्लगइन की अपडेट जाँच का कभी जवाब नहीं देते थे; `--with-monitoring` और `--with-admin` ऐसे रूट जोड़ते थे जो गढ़े हुए आँकड़े लौटाते थे। 5.0.4 में Express टेम्पलेट की जगह इस पेज वाला चलने वाला सर्वर आया और बाकी सब हटा दिया गया:

| हटाया गया | अब क्या होता है |
|---|---|
| `backend create firebase`, `backend create vercel` | एग्ज़िट कोड `1` के साथ रुकता है और `backend create express` या होस्टेड सेवा की ओर भेजता है। |
| `--with-monitoring`, `--with-admin` | एक सूचना दिखाता है, बदलता कुछ नहीं। |

## आम त्रुटियाँ

| संदेश | कारण | समाधान |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | आउटपुट फ़ोल्डर पहले से मौजूद है। | कोई दूसरा `--output` दें। |
| `The firebase template was retired in 5.0.4: …` | हटाया गया प्रकार (`firebase` या `vercel`)। | `express` या होस्टेड सेवा इस्तेमाल करें। |
| `Unknown backend type "<type>". The one template is express.` | कोई और प्रकार। | `express` इस्तेमाल करें। |
| `Could not write the server: <message>` | फ़ाइल सिस्टम की त्रुटि, जैसे अनुमति न मिलना या डिस्क भर जाना। | कारण ठीक करके फिर चलाएँ। |

इनमें से हर स्थिति में एग्ज़िट कोड `1` होता है और सफलता पर `0`।

## सफल होने पर क्या दिखता है

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
