---
sidebar_position: 5
title: bundle sign — निजी कुंजी से OTA बंडल साइन करना
description: native-update bundle sign ZIP पर RSA-SHA256 हस्ताक्षर बनाकर स्थानीय .sig JSON फ़ाइल लिखता है; डिवाइस अपडेट मेटाडेटा से हस्ताक्षर जाँचता है।
keywords: [native-update bundle sign, rsa sha256 ota signing, capacitor bundle signature, native-update sig sidecar]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — निजी कुंजी से बंडल साइन करें

`native-update bundle sign <bundlePath> --key <private-key>` ZIP के बाइट पर RSA-SHA256 हस्ताक्षर बनाकर साथ की स्थानीय `.sig` JSON फ़ाइल लिखता है। रिलीज़ भेजते समय CLI उस फ़ाइल से हस्ताक्षर लेकर ZIP के साथ अपलोड करता है। बैकेंड उसे बिल्ड मेटाडेटा में रखता है; डिवाइस अपडेट-जाँच उत्तर का हस्ताक्षर, ऐप की विश्वसनीय सार्वजनिक कुंजी से सत्यापित करता है। इस स्थानीय कमांड में नेटवर्क अनुरोध नहीं है।

## कमांड

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

| तर्क या विकल्प | ज़रूरी | डिफ़ॉल्ट | काम |
|---|---|---|---|
| `<bundlePath>` | हाँ | — | `bundle create` से बने ZIP का पथ। |
| `-k, --key <path>` | हाँ | — | PKCS#8 PEM **निजी** कुंजी; `keys generate` यही बनाता है। |
| `-o, --output <path>` | नहीं | मूल `.zip` की जगह `.signed.zip` | साइन किए बंडल का पथ; `.sig` उसके साथ बनती है। |
| `-h, --help` | नहीं | — | सहायता दिखाकर बंद हो। |

## उदाहरण

डिफ़ॉल्ट आउटपुट:

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

इससे सामग्री में समान `bundle-1.2.0-1715450096000.signed.zip` और साथ में `bundle-1.2.0-1715450096000.signed.sig` बनेंगे। अपना पथ दें तो:

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

आउटपुट `./releases/bundle-v1.2.0.zip` और `./releases/bundle-v1.2.0.sig` होगा। CI में गुप्त कुंजी फ़ाइल उपलब्ध कराकर:

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## `.sig` में क्या है

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

`signature` पूरे ZIP के कच्चे बाइट पर बना RSA-SHA256 हस्ताक्षर है, base64 में। `bundleSha256` से CLI अपलोड से पहले बासी या गलत फ़ाइल से जुड़ा हस्ताक्षर पकड़ता है। डिवाइस `.sig` फ़ाइल नहीं पढ़ता; उसे अपडेट-जाँच उत्तर में हस्ताक्षर मिलता है और वह डाउनलोड किए ZIP को ऐप की सार्वजनिक कुंजी से जाँचता है।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | ZIP पथ गलत या बंडल बना नहीं। | पहले `bundle create` करें; उसका दिखाया सही पथ दें। |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | `--key` फ़ाइल नहीं है। | `keys generate` करें या पथ सुधारें। |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | फ़ाइल PEM निजी कुंजी नहीं; गलत फ़ाइल या PKCS#1/PKCS#8 अंतर। | `keys generate` की PKCS#8 PEM निजी कुंजी लें। |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | कुंजी कटी या बिगड़ी हुई। | सुरक्षित संग्रह से सही फ़ाइल फिर लें। |
| `Failed to sign bundle: <other>` | अनुमति, डिस्क या OS की त्रुटि। | मूल संदेश देखकर जगह या अनुमति सुधारें। |

इन त्रुटियों पर exit code `1`, सफलता पर `0` है। सफल आउटपुट ZIP और हस्ताक्षर पथ दिखाता है:

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI picks up the sibling .sig and uploads its signature value.
```

## रिलीज़ मेटाडेटा में हस्ताक्षर

`native-update deploy` चलाते समय `.sig` को ZIP के साथ रखें। CLI उसे अपने आप पढ़ता है; `--signature` से अलग पथ भी दिया जा सकता है। होस्टेड अपलोड हस्ताक्षर को बिल्ड में रखकर अपडेट-जाँच मेटाडेटा में लौटाता है। अपने बैकेंड में भी यही करें; अलग `.sig` फ़ाइल परोसना ज़रूरी नहीं। [backend create](./backend-create.md) से बना सर्वर हर अपलोड पर खुद हस्ताक्षर करता है और जाँच के जवाब में वह हस्ताक्षर लौटाता है। हस्ताक्षर अनिवार्य हो और उत्तर में वैध हस्ताक्षर न हो तो डिवाइस बंडल अस्वीकार करेगा।

अपलोड से पहले मेल खाती **सार्वजनिक** कुंजी से [`bundle verify`](./bundle-verify.md) चलाएँ:

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## सीमाएँ

- v5.x में केवल `RSA-SHA256` है। 2048 और 4096-बिट RSA कुंजियाँ चलती हैं; EC कुंजियाँ CLI, बैकेंड, वेब, Android और iOS सत्यापन में अस्वीकार होती हैं।
- साइन किया ZIP मूल बंडल का बाइट-दर-बाइट प्रतिरूप है; नई चीज़ हस्ताक्षर है। आउटपुट पथ मूल से समान हो तो उसी फ़ाइल का उपयोग हो सकता है।
- वही बंडल उसी कुंजी से दोबारा साइन करने पर Node `crypto` का deterministic RSA-SHA256 वही हस्ताक्षर देता है।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
