---
sidebar_position: 1
title: रिलीज़ चैनल सँभालें
description: ऐप का कोड बदले बिना production, staging, beta या canary चैनलों से अलग डिवाइस समूहों को अलग बंडल संस्करण दें।
keywords: [native-update channels, ota release channels, capacitor staging beta, native-update setChannel, ota canary release]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# कैसे करें: रिलीज़ चैनल सँभालें

इंजीनियरों को `beta`, QA टीम को `staging` और ग्राहकों को `production` बंडल देना चाहते हैं, वह भी ऐप फिर बनाए बिना? इसके लिए चैनल हैं। यह गाइड मानती है कि आपने [पहला OTA अपडेट](/tutorials/first-ota-update) कम से कम एक बार किया है।

## चैनल का ढाँचा

चैनल बंडल पर लगा पाठ लेबल है। हर समय डिवाइस का एक निर्धारित चैनल होता है। `/api/v1/updates/check` उसी चैनल का नया सक्रिय बंडल लौटाता है—दूसरे चैनल का कभी नहीं। `staging` डिवाइस गलती से `production` बंडल नहीं लेगा और उलटा भी नहीं।

कोई तय चैनल नाम नहीं हैं। सामान्य नाम:

| चैनल | डिवाइस समूह | आवृत्ति |
|---|---|---|
| `production` | सभी वास्तविक उपयोगकर्ता | केवल स्थिर रिलीज़। |
| `staging` | QA टीम | प्रोडक्शन में बढ़ाने से पहले RC बिल्ड। |
| `beta` | सहमति से बीटा लेने वाले | साप्ताहिक या सुविधा के साथ। |
| `canary` | इंजीनियर और आंतरिक जाँचकर्ता | हर बिल्ड। |

प्लगइन इन्हें केवल स्ट्रिंग मानता है; अपनी टीम के अनुसार नाम दें।

## चरण 1 — ऐप पर चैनल घोषित करें

डैशबोर्ड या अपने सर्वर के एडमिन में ऐप खोलें। `channels` फ़ील्ड में ऐप के स्वीकृत चैनल नामों की JSON सूची रखें। डिफ़ॉल्ट `["production"]` है। अन्य जोड़ें:

```json
["production", "staging", "beta", "canary"]
```

यह सूची अपलोड रोकती या अनुमति देती है—डैशबोर्ड का “Upload build” फ़ॉर्म इसी से चैनल चयन दिखाता है। डिवाइस किसी भी चैनल स्ट्रिंग के लिए अनुरोध भेज सकते हैं; चैनल न मिलने पर `available: false` आता है।

## चरण 2 — बनाते समय बंडल पर चैनल लगाएँ

CLI का `bundle create`, `--channel` लेता है (डिफ़ॉल्ट `production`):

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

चैनल बंडल के मेटाडेटा JSON में लिखा जाता है। अपलोड उसी आधार पर बंडल को सही चैनल में रखता है और डैशबोर्ड उसे उस चैनल के इतिहास में दिखाता है।

## चरण 3 — चलते ऐप में डिवाइस का चैनल बदलें

SDK का `setChannel()` डिवाइस को दूसरे चैनल पर ले जाता है:

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // checks the new channel
```

नया चैनल अगली शुरुआतों में भी बना रहता है। `checkForUpdate()` `beta` पर नवीनतम पात्र बंडल देता है। उस चैनल पर नया सक्रिय बंडल न हो तो `update.available` `false` होगा और मौजूदा बंडल चलेगा। जाँच इंस्टॉल नहीं करती; उपयोगकर्ता को रीलोड की अपेक्षा हो तब स्पष्ट रूप से डाउनलोड और लागू करें।

## चरण 4 — चैनल चुनने का UI बनाएँ

अधिकतर ऐप चैनल चयन केवल आंतरिक उपयोगकर्ताओं को दिखाते हैं। एक उदाहरण:

```ts
// Settings → "Developer" section, only visible to specific user roles.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // reloads the app
}
```

ग्राहक ऐप में चैनल को सर्वर के फ़्लैग से भी तय कर सकते हैं, ताकि स्विच उपयोगकर्ता को न दिखे। फिर भी आपके कोड को उस फ़्लैग का मान लेकर `setChannel()` बुलाना होगा।

## चरण 5 — चैनलों के बीच रिलीज़ बढ़ाएँ

प्रमोशन का अर्थ है वही फ़ाइल अधिक व्यापक चैनल पर देना। दो तरीके हैं:

**फिर अपलोड करें।** उसी स्रोत से `bundle create --channel production`, फिर हस्ताक्षर और अपलोड। यह सरल है, लेकिन मेटाडेटा टाइमस्टैम्प बदलने से बंडल हैश अलग होगा; ऑडिट इतिहास थोड़ा कठिन होगा।

**डैशबोर्ड में चैनल बदलें।** कुछ बैकएंड, होस्टेड सेवा सहित, `promote` एंडपॉइंट से दोबारा बिल्ड किए बिना बिल्ड रिकॉर्ड नए चैनल पर कॉपी करते हैं। होस्टेड डैशबोर्ड में Build पेज पर “Promote to production” बटन है। इससे फ़ाइल के ठीक वही बाइट रहते हैं—कड़े अनुपालन वाली टीमों के लिए बेहतर।

## आम गलतियाँ

**डिवाइस गलत चैनल पर रह जाए।** उपयोगकर्ता `beta` से बाहर आए। `setChannel('production')` चैनल तुरंत बदलता है, लेकिन दूसरा बंडल लागू होने तक मौजूदा बंडल चलता है। पात्र production बंडल न हो तो चैनल बदलने के बाद `NativeUpdate.reset()` से ऐप में साथ आए बंडल पर लौटें। फिर `production` पर अपडेट जाँचें।

**API कुंजी से चैनल न मिले।** कुछ बैकएंड API कुंजी को खास चैनल तक सीमित करते हैं; होस्टेड सेवा डिफ़ॉल्ट रूप से ऐसा नहीं करती। आपका बैकएंड ऐसा करता हो तो production-केवल कुंजी से `staging` पर जाँच विफल होगी। एक ऐप के सभी चैनलों तक पहुँच वाली कुंजी इस्तेमाल करें; [API कुंजी शर्तें](/backend/api-contract#api-key-requirements) देखें।

**चैनल नाम में अक्षर की गलती।** `Beta` और `beta` अलग हैं। कॉन्फ़िगरेशन, डैशबोर्ड, CLI और SDK में बड़े-छोटे अक्षर मायने रखते हैं। छोटे अक्षर तय रखें।

## सत्यापन

टेस्ट डिवाइस को `staging` पर ले जाने के बाद:

```bash
adb logcat | grep native-update    # Android
# or Console.app filter on the iOS device

# You should see:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

अनुरोध में `channel=production` दिखे तो `setChannel()` बदलाव सहेज नहीं पाया। `await` लगा है या नहीं और उसके आसपास की त्रुटि ने सहेजने से पहले प्रक्रिया रोकी या नहीं, जाँचें।

## संबंधित पेज

- [खराब बंडल वापस लें](./roll-back-bundle.md) — दूसरे समूहों को प्रभावित किए बिना डिलीवरी रोकें।
- [SDK Reference → Live Update → Methods → setChannel](/reference/sdk/live-update/methods#setchannel) — पूरा मेथड हस्ताक्षर।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
