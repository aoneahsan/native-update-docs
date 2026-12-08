---
sidebar_position: 2
title: init — native-update कॉन्फ़िगरेशन बनाना
description: native-update init ऐप UUID, सर्वर URL, API कुंजी और चैनल पूछकर native-update.config.js बनाता है। --example से आरंभिक कोड भी मिलता है।
keywords: [native-update init, capacitor ota config, native-update.config.js, native-update setup]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — native-update कॉन्फ़िगरेशन बनाएँ

`native-update init` इंस्टॉल के बाद चलने वाली इंटरैक्टिव आरंभिक कमांड है। यह चार जवाब लेकर `native-update.config.js` लिखती है। `--example` देने पर साथ में इस्तेमाल करने योग्य उदाहरण फ़ाइल भी बनती है। प्रोजेक्ट में इसे एक बार चलाएँ।

## कमांड

```bash
npx native-update init [options]
```

## विकल्प

| विकल्प | डिफ़ॉल्ट | काम |
|---|---|---|
| `--example` | `false` | जाँच, डाउनलोड और अगली cold start के लिए stage करने वाला `native-update-example.js` भी बनाए। |
| `--backend <type>` | `custom` | केवल अंत की "अगले कदम" सूची बदलता है। `express` पर `backend create express` चलाने का एक कदम जुड़ता है; `custom` पर कुछ नहीं जुड़ता। `firebase` और `vercel` पर सूचना दिखती है कि ये टेम्पलेट 5.0.4 में हटा दिए गए। |
| `-h, --help` | — | सहायता दिखाकर बंद हो। |

## पूछे जाने वाले चार मान

अभी गैर-इंटरैक्टिव मोड नहीं है। `--example` आरंभिक कोड भी लिखता है।

| सवाल | प्रकार | जाँच या डिफ़ॉल्ट | कहाँ जाता है |
|---|---|---|---|
| **App ID** | टेक्स्ट | खाली नहीं | डैशबोर्ड का `app_id` UUID दें, जैसे `550e8400-e29b-41d4-a716-446655440000`। यह `config.appId` बनता है। CLI केवल गैर-खाली होना देखता है; गलत ID अपडेट जाँच पर पकड़ी जाएगी। यह Capacitor की नेटिव ऐप ID से अलग है। |
| **Update server URL** | टेक्स्ट | `https://nativeupdatebe.aoneahsan.com/api` | `config.serverUrl`। अपना सर्वर हो तो उसका HTTPS API URL दें। |
| **App API key** | टेक्स्ट | खाली नहीं | `config.apiKey`। डैशबोर्ड की ऐप कुंजी लें और उसे अपने क्लाइंट तक सीमित करें। |
| **Default update channel** | चयन | `production`, `staging`, `development` | `config.channel`। डिवाइस डिफ़ॉल्ट रूप से इसी चैनल को जाँचेगा। |

## उदाहरण

सामान्य आरंभ:

```bash
npx native-update init
```

चार मान पूछने के बाद `./native-update.config.js` लिखी जाती है। फ़ाइल पहले से हो तो बदलने से पहले CLI पूछता है। दोबारा लिखी फ़ाइल के साथ उदाहरण भी चाहिए तो `--example` दें।

```bash
npx native-update init --example
```

इससे `native-update.config.js` और `native-update-example.js` दोनों बनते हैं। उदाहरण का क्रम है: initialize → मौजूदा boot की पुष्टि → check → download → अगली cold start के लिए stage।

Express बैकेंड के लिए अगले-कदम का सुझाव चाहिए तो:

```bash
npx native-update init --backend express --example
```

यह केवल `npx native-update backend create express` चलाने का संकेत देता है; बैकेंड खुद नहीं बनाता।

## बनी कॉन्फ़िगरेशन फ़ाइल

जवाबों से लिखी फ़ाइल का रूप:

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

`publicKey` को जानबूझकर भरने के लिए छोड़ा गया है। `keys generate` चलाकर उसकी सार्वजनिक PEM कुंजी यहाँ डालें।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `Initialization cancelled.` | मौजूदा फ़ाइल बदलने के सवाल पर `No` चुना। | फिर `init` चलाकर `Yes` दें या पुरानी फ़ाइल स्वयं हटाएँ। |
| `Initialization failed: <message>` | फ़ाइल लिखने में अनुमति, read-only mount या डिस्क की समस्या। | लिखने योग्य फ़ोल्डर से चलाएँ; मौजूदा पथ की अनुमति `ls -l` से देखें। |

## अगले कदम

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

`--backend express` दिया हो तो CLI `npx native-update backend create express` भी सुझाएगा, जो चलने वाला अपना अपडेट सर्वर बनाता है। इसका सेटअप [backend create](./backend-create.md) पेज पर है।

## सीमाएँ

- अभी `init` केवल इंटरैक्टिव है; `--app-id`, `--server-url` और `--channel` फ़्लैग नहीं हैं। स्वचालित पाइपलाइन में जवाबों को स्क्रिप्ट करने की जगह `native-update.config.js` सीधे लिखें।
- फ़ाइल ESM `export default` इस्तेमाल करती है। CommonJS प्रोजेक्ट में export बदलें या इसे `"type": "module"` पैकेज में रखें।
- यह `AndroidManifest.xml`, `Info.plist` और `capacitor.config.ts` नहीं बदलती। प्लेटफ़ॉर्म सेटअप के लिए प्लेटफ़ॉर्म गाइड पढ़ें।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
