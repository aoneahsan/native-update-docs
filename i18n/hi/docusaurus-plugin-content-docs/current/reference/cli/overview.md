---
sidebar_position: 1
title: CLI — परिचय
description: native-update CLI से कॉन्फ़िगरेशन, कुंजियाँ, बंडल, हस्ताक्षर, जाँच, होस्टेड रिलीज़ और स्थानीय निरीक्षण कैसे चलाएँ।
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — परिचय

`native-update` CLI, npm पैकेज में शामिल Node.js कमांड है। इससे कॉन्फ़िगरेशन, साइनिंग कुंजियाँ और बंडल बनते हैं; बंडल साइन और सत्यापित होते हैं; होस्टेड बैकेंड पर रिलीज़ भेजी जाती है; बंडल स्थानीय रूप से जाँचे जा सकते हैं, किसी बैकेंड के डिप्लॉयमेंट आँकड़े पढ़े जा सकते हैं और अपना अपडेट सर्वर बनाया जा सकता है। SDK डिवाइस पर चलता है, CLI आपकी मशीन या CI पर।

वैश्विक इंस्टॉल ज़रूरी नहीं। `native-update` आपके `package.json` में होने पर `npx native-update <command>` काम करता है।

## कौन-सा काम, कौन-सी कमांड

| काम | कमांड | ध्यान दें |
|---|---|---|
| सवालों के साथ `native-update.config.js` बनाना | [`init`](./init.md) | ऐप UUID, सर्वर URL, ऐप API कुंजी और चैनल पूछता है। |
| RSA कुंजी जोड़ी बनाना | [`keys generate`](./keys-generate.md) | टाइमस्टैम्प वाली निजी और सार्वजनिक PEM फ़ाइलें। |
| `./dist` या `./www` से ZIP और मेटाडेटा बनाना | [`bundle create`](./bundle-create.md) | SHA-256, संस्करण, चैनल और अतिरिक्त मेटाडेटा। |
| निजी कुंजी से साइन करना | [`bundle sign`](./bundle-sign.md) | RSA-SHA256 और `.sig` JSON साइडकार। |
| सार्वजनिक कुंजी से जाँचना | [`bundle verify`](./bundle-verify.md) | गलत हस्ताक्षर पर exit code `1`। |
| होस्टेड सेवा पर रिलीज़ भेजना | [`deploy`](./deploy.md) | rollout प्रतिशत और प्रोसेसिंग तक रुकने का विकल्प। |
| स्थानीय फ़ाइलें और मेटाडेटा देखना | [`server start`](./server-start.md) | पूरा v5 डिवाइस अपडेट बैकेंड नहीं है। |
| `/api/stats` देने वाले बैकेंड के आँकड़े एक बार पढ़ना | [`monitor`](./monitor.md) | एक बार पढ़कर बंद। |
| अपने HTTPS होस्ट के लिए अपना Express अपडेट सर्वर बनाएँ | [`backend create`](./backend-create.md) | एक ऐप, एक डिवाइस कुंजी, बंडल डिस्क पर। |

## CLI चलाना

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` इंस्टॉल पैकेज का संस्करण दिखाता है। `-V` भी यही करता है। सहायता:

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

## एक रिलीज़ का क्रम

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

फिर होस्टेड सेवा के लिए [`deploy`](./deploy.md) चलाएँ, या अपने बैकेंड के रिलीज़ फ़्लो से साइन किया ZIP और `.sig` भेजें। प्रकाशन के बाद डिवाइस का SDK आगे काम करता है।

## Exit code और आउटपुट

| कोड | अर्थ |
|---|---|
| `0` | सफलता। |
| `1` | संभाली गई त्रुटि: गलत तर्क, गायब फ़ाइल, JSON समस्या, हस्ताक्षर न मिलना या सर्वर न पहुँचना। संदेश `stderr` पर आता है। |

उत्पादन कमांड त्रुटि पर पढ़ने योग्य संदेश देती हैं; Node stack trace दिखे तो वह दर्ज करने योग्य बग है। स्थिति की पंक्ति में `🔨` बनाना, `🔏` साइन, `🔍` जाँच, `🔑` कुंजियाँ, `🚀` सर्वर/init और `📊` monitor दिखता है। सफलता `✅`, विफलता `❌` से आती है। त्रुटियाँ अलग लेने को `<cmd> 2>error.log` चलाएँ। `server start` चलता रहता है; `Ctrl+C` से बंद करें। `monitor` एक बार पढ़कर बंद हो जाता है।

## फ़ाइलें कहाँ बनती हैं

| बनी चीज़ | डिफ़ॉल्ट पथ | बदलने का विकल्प |
|---|---|---|
| कॉन्फ़िगरेशन | `./native-update.config.js` | नहीं |
| उदाहरण कोड | `./native-update-example.js`, केवल `--example` पर | नहीं |
| `private-<ts>.pem`, `public-<ts>.pem` | `./keys/` | `keys generate --output <dir>` |
| ZIP और JSON मेटाडेटा | `./update-bundles/` | `bundle create --output <dir>` |
| साइन किया ZIP और `.sig` | मूल बंडल के पास | `bundle sign --output <path>` |
| अपना अपडेट सर्वर | `./native-update-backend/` | `backend create express --output <dir>` |

इन फ़ाइलों को बाद में कहीं भी रखा जा सकता है। डिवाइस के SDK को बिल्ड मशीन का पथ नहीं, बंडल देने वाला URL चाहिए।

## CLI की सीमाएँ

- `deploy` बंडल और वैकल्पिक हस्ताक्षर होस्टेड बैकेंड पर भेजकर रिलीज़ बनाता है। `bundle create`, `sign` और `verify` स्थानीय फ़ाइलों पर चलते हैं।
- CLI डिवाइस का SDK नहीं चलाता। `NativeUpdate.checkForUpdate()` जैसे तरीके डिवाइस या ब्राउज़र में हैं।
- `init` नेटिव `AndroidManifest.xml`, `Info.plist` या `capacitor.config.ts` नहीं बदलता; [प्लेटफ़ॉर्म गाइड](/platforms/android) देखें।
- `backend create` कई ऐप वाली सेवा नहीं बनाता। इसका सर्वर एक प्रोसेस से, एक डिवाइस कुंजी के साथ, एक ऐप की अपडेट जाँच का जवाब देता है; खाते, रोलआउट प्रतिशत और डेल्टा पैच होस्टेड सेवा में हैं। [उसका पेज](./backend-create.md) देखें।

## आम सवाल

### क्या वैश्विक इंस्टॉल ज़रूरी है?

नहीं। स्थानीय निर्भरता होने पर `npx native-update` उसे ढूँढ़ता है। वैश्विक इंस्टॉल से सुविधा नहीं बढ़ती और अलग प्रोजेक्ट में संस्करण पीछे रह सकता है।

### क्या दो कमांड साथ चल सकती हैं?

केवल पढ़ने वाली `bundle verify` और `monitor` साथ चल सकती हैं। एक ही फ़ोल्डर में लिखने वाली `bundle create` या `keys generate` साथ न चलाएँ: मिलीसेकंड टाइमस्टैम्प टकरा सकते हैं।

### क्या CLI अपने आप नेटवर्क पर संपर्क करता है?

कोई telemetry, analytics या अपने आप अपडेट जाँच नहीं है। केवल स्पष्ट नेटवर्क कमांड संपर्क करती हैं: `deploy` होस्टेड API पर अपलोड और `monitor --server <url>` दिए URL को एक बार पढ़ता है। `bundle create` नेटवर्क नहीं लेता।

### कौन-सा Node संस्करण चाहिए?

Node 24.16 या नया, जैसा प्लगइन के `engines.node` में है। CLI ESM और `fetch` इस्तेमाल करता है।

### स्रोत कोड कहाँ है?

[`native-update` पैकेज](https://www.npmjs.com/package/native-update) में `cli/` फ़ोल्डर है। हर कमांड `cli/commands/*.js` में और `commander` dispatcher `cli/index.js` में है।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
