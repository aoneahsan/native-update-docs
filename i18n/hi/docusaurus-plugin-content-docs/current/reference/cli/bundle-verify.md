---
sidebar_position: 6
title: bundle verify — हस्ताक्षरित बंडल की जाँच
description: सार्वजनिक कुंजी से OTA बंडल का RSA-SHA256 हस्ताक्षर जाँचें। गलत हस्ताक्षर पर कमांड exit code 1 देता है।
keywords: [native-update bundle verify, ota signature verification, capacitor bundle integrity, native-update ci safety net]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — सार्वजनिक कुंजी से बंडल जाँचें

`native-update bundle verify <bundlePath> --key <public-key>` बंडल का RSA-SHA256 हस्ताक्षर उसी तरह दोबारा जाँचता है जैसे डिवाइस का SDK। अपलोड से पहले इसे CI में चलाएँ: गलत हस्ताक्षर वाला बंडल डिवाइस भी अस्वीकार करेगा। यह कमांड केवल स्थानीय फ़ाइलें पढ़ता है, नेटवर्क अनुरोध नहीं करता।

## कमांड

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

| तर्क या विकल्प | ज़रूरी | काम |
|---|---|---|
| `<bundlePath>` | हाँ | बंडल ZIP का पथ; उसी नाम की `.sig` फ़ाइल अपने आप पढ़ी जाती है। |
| `-k, --key <path>` | हाँ | SPKI PEM सार्वजनिक कुंजी का पथ, जैसी `keys generate` बनाता है। |
| `-h, --help` | नहीं | सहायता दिखाकर बंद होता है। |

## हस्ताक्षर फ़ाइल कहाँ मिलेगी

कमांड ZIP पथ के `.zip` को `.sig` से बदलकर फ़ाइल ढूँढ़ता है:

| बंडल | अपेक्षित हस्ताक्षर |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

फ़ाइल न हो तो `No signature file found at <path>` के साथ exit code `1` मिलता है। पथ बदलने का विकल्प नहीं है; साइडकार का नाम बंडल से मिलाएँ।

## उदाहरण

नया साइन किया बंडल जाँचें:

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

सही हस्ताक्षर पर:

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

गलत हस्ताक्षर पर:

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

तब exit code `1` होगा। CI में इसे अपलोड से पहले गेट बनाएँ:

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

इससे निजी/सार्वजनिक कुंजी का न मिलना, साइन करने के बाद ZIP बदलना, और `.sig` फ़ाइल का गायब या गलत बंडल से जुड़ा होना पहले ही पकड़ में आता है।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `No signature file found at <path>` | बंडल के पास `.sig` नहीं है। | `bundle sign` चलाएँ या उसी मूल नाम से साइडकार रखें। |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | बंडल पथ गलत है। | `bundle create` या `bundle sign` का दिखाया सही पथ दें। |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | `--key` पर PEM सार्वजनिक कुंजी नहीं है। | `keys generate` की मेल खाती `public-*.pem` फ़ाइल दें। |
| `Failed to verify bundle: <other>` | फ़ाइल सिस्टम या OpenSSL त्रुटि। | संदेश से पथ और अनुमति जाँचें। |
| `Bundle signature is INVALID` | दिए सार्वजनिक कुंजी से हस्ताक्षर और बंडल के बाइट नहीं मिलते। | सही निजी कुंजी से फिर साइन करें; साइन होने के बाद ZIP बदलने की जाँच करें। |

## जाँच कैसे होती है

1. `<bundlePath>` के पूरे बाइट पढ़े जाते हैं।
2. साथ की `.sig` JSON फ़ाइल से base64 `signature` लिया जाता है।
3. `--key` की PEM सार्वजनिक कुंजी पढ़ी जाती है।
4. `crypto.createVerify('RSA-SHA256')` से बाइट जाँचकर `.verify(publicKey, signature, 'base64')` चलाया जाता है।
5. सही होने पर `0`, गलत होने पर `1` के साथ कमांड बंद होता है।

डिवाइस का SDK यही क्रम डिवाइस पर रखे बंडल और ऐप में शामिल सार्वजनिक कुंजी से चलाता है। इस कमांड का `0` तभी डिवाइस पर भी मान्य होगा जब ऐप में **यही** सार्वजनिक कुंजी हो।

## सीमाएँ

- निजी और सार्वजनिक कुंजी एक ही जोड़ी की हों। फ़ाइल नामों में `private-X.pem` और `public-X.pem` के टाइमस्टैम्प मिलाएँ।
- पूरा ZIP मेमोरी में पढ़ा जाता है; टुकड़ों में या स्ट्रीम से जाँच नहीं होती। 100 MB से बड़े बंडल पर बिल्ड मशीन की मेमोरी देखें।
- हस्ताक्षर पूरे ZIP पर है; अलग-अलग हिस्सों के हस्ताक्षर समर्थित नहीं हैं। ऐसी ज़रूरत हो तो मुद्दा दर्ज करें।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
