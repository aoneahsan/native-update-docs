---
sidebar_position: 4
title: CodePush से माइग्रेट करें
description: Microsoft CodePush (App Center) से native-update पर आने की व्यावहारिक गाइड। मिलते-जुलते विचार, बदलाव के दौरान दोनों को साथ चलाना और आम गलतियाँ।
keywords: [codepush migration, native-update vs codepush, app center retirement migration, capacitor codepush alternative, react-native-code-push migration]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# कैसे करें: CodePush से माइग्रेट करें

Microsoft ने App Center को 31 मार्च 2025 को बंद किया। प्रोडक्शन में CodePush चलाते थे तो सेवा बदलनी पड़ी होगी। यह गाइड उसे `native-update` से बदलने के चरण देती है। अधिकतर काम यांत्रिक है—API कॉल बदलना, नया बैकएंड चुनना—लेकिन बंडल हस्ताक्षर का एक ढाँचागत अंतर पहले समझें।

## यह गाइड कब लागू है

आपका Capacitor या Cordova ऐप `cordova-plugin-code-push` या Capacitor wrapper से CodePush चलाता है और कम व्यवधान से OTA जारी रखना चाहता है। `react-native-code-push` वाले React Native ऐप का बंडल फ़ॉर्मैट अलग है, इसलिए माइग्रेशन अलग होगा; नीचे की अवधारणाओं का मेल फिर भी उपयोगी है।

CodePush मुख्यतः एनालिटिक्स या staging deployment के लिए लेते थे तो केवल यह गाइड पर्याप्त नहीं। `native-update` में बराबर सुविधाएँ हैं, लेकिन बैकएंड और चैनल गाइड विस्तार से पढ़ें।

## अवधारणाओं का मेल

| CodePush में | `native-update` में |
|---|---|
| Deployment (`Staging` / `Production`) | चैनल (`staging` / `production`)। |
| Deployment key | API कुंजी (एक ऐप की, सभी चैनलों पर लागू)। |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`, फिर `downloadUpdate()` और `set({ ...bundle, applyOn: 'next-start' })` या `applyUpdate()`। नेटिव `sync()` केवल जाँचता है। |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`। |
| `codePush.allowRestart()` / `disallowRestart()` | अभी उपलब्ध नहीं; जीवनचक्र नियंत्रण के लिए [SDK Core](/reference/sdk/core/lifecycle) देखें। |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`। |
| अनिवार्य अपडेट | बंडल का `mandatory` मान (डैशबोर्ड या अपलोड API में)। |
| Rollout (% deployment) | हर बिल्ड का `Rollout %` फ़ील्ड। |
| खराब रोलआउट रोकना | बिल्ड का `Rollout %` `0` करें या `Is Active` बंद करें, ताकि नया डिवाइस न ले। पहले से इंस्टॉल डिवाइस को स्थानीय रोलबैक या सुधार रिलीज़ चाहिए; [खराब बंडल वापस लें](./roll-back-bundle.md)। |
| Diff packages | डेल्टा पैच: केवल बदली फ़ाइलों का डेटा जाता है; पैच न लग सके तो पूरा बंडल आता है। |
| हस्ताक्षर (CodePush में वैकल्पिक) | कॉलर हस्ताक्षर या सर्वर की कुंजी से समर्थित। ज़रूरत के अनुसार विश्वसनीय सार्वजनिक कुंजी और `requireSignature` से डिवाइस सत्यापन लगाएँ। |

## चरण 1 — बैकएंड तैयार करें

`native-update` बैकएंड चुनें; अनुबंध के लिए [बैकएंड परिचय](/backend/overview) देखें।

[nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) की होस्टेड सेवा CodePush-as-a-service के सबसे करीब है। मुफ़्त और सशुल्क प्लान हैं; आपको सर्वर नहीं चलाना होता।

अपने डेटा पर पूरा नियंत्रण चाहिए तो [API अनुबंध](/backend/api-contract) लागू करने वाला अपना सर्वर चलाएँ।

माइग्रेशन जाँच के लिए होस्टेड या अपने बैकएंड पर अलग टेस्ट चैनल रखें। स्थानीय CLI निरीक्षण सर्वर v5 डिवाइस अपडेट अनुबंध लागू नहीं करता।

होस्टेड डैशबोर्ड में ऐप बनाएँ। उसकी बैकएंड-दी `app_id` UUID और बनाते समय मिली API कुंजी कॉपी करें। होस्टेड ऐप ID, `capacitor.config.ts` के नेटिव पैकेज पहचानकर्ता से अलग है।

## चरण 2 — CodePush के साथ `native-update` लगाएँ

```bash
yarn add native-update
npx cap sync
```

पहले माइग्रेशन टेस्ट में `cordova-plugin-code-push` या आपका Capacitor wrapper लगा रहने दें। एक रास्ता जाँचते समय दूसरा बंद रखें। व्यापक रोलआउट से पहले अपने ऐप में दोनों प्लगइन का जीवनचक्र जाँचें।

## चरण 3 — हस्ताक्षर कुंजियाँ बनाएँ

होस्ट ऐप विश्वसनीय सार्वजनिक कुंजी दे और `requireSignature` चालू करे तो Native Update हस्ताक्षर सत्यापित कर सकता है। होस्टेड सेवा अपनी कुंजी से हस्ताक्षर कर सकती है या डिप्लॉय से पहले स्थानीय हस्ताक्षर किए जा सकते हैं। कॉलर हस्ताक्षर के लिए कुंजी जोड़ी बनाएँ:

```bash
npx native-update keys generate --type rsa --size 4096
```

`keys/private-*.pem` को CI के गुप्त भंडार में रखें। सार्वजनिक PEM को `NativeUpdate.initialize()` की विश्वसनीय कॉन्फ़िगरेशन में दें और इस प्रक्रिया में `requireSignature` चालू करें। CLI से बनी `native-update.config.js` इस्तेमाल करते हैं तो उसे startup कोड में आयात करें; SDK फ़ाइल अपने आप नहीं पढ़ता। `keys/private-*.pem` को `.gitignore` में जोड़ें।

निजी कुंजी ऐप और रिपॉज़िटरी से बाहर रखें। CLI स्थानीय `.sig` फ़ाइल बनाता है; `deploy` उसका हस्ताक्षर मान पढ़ता है और बैकएंड अपडेट मेटाडेटा में देता है। डिवाइस `.sig` फ़ाइल नहीं पढ़ता।

## चरण 4 — कॉल बदलें

हर CodePush एकीकरण में ये दो मेथड होते हैं:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

अपडेट जीवनचक्र बदलता है: नेटिव जाँच अब उसी कॉल में डाउनलोड या इंस्टॉल नहीं करती। हर पुरानी CodePush कॉल देखें और डाउनलोड व लागू करने का समय चुनें। लौटे ऑब्जेक्ट भी अलग हैं; [Live Update टाइप](/reference/sdk/live-update/types) देखें।

### `sync` विकल्पों का मेल

| CodePush विकल्प | `native-update` में |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | डाउनलोड के बाद `applyUpdate(bundle.bundleId)`; ऐप फिर लोड होगा। |
| `installMode: InstallMode.ON_NEXT_RESTART` | डाउनलोड के बाद `set({ ...bundle, applyOn: 'next-start' })`। |
| `installMode: InstallMode.ON_NEXT_RESUME` | नेटिव `sync()` में स्वतः विकल्प नहीं; ऐप resume handler बनाकर तब लागू करें। |
| `mandatoryInstallMode` | अपलोड के समय बंडल-स्तर का `mandatory: true`। |
| `updateDialog` | उपलब्ध नहीं; अपनी React/Vue आदि UI में `checkForUpdate()` और पुष्टि पर `downloadUpdate()` बुलाएँ। |

## चरण 5 — पहला बंडल बनाएँ, हस्ताक्षर और अपलोड करें

CodePush में `code-push release ...` था। Native Update में बंडल बनाकर स्थानीय हस्ताक्षर और मैनेजमेंट CLI से डिप्लॉय करें:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

CI के लिए [CI/CD एकीकरण](./ci-cd-github-actions.md) देखें; उदाहरण तीनों चरण और अपलोड चलाता है।

## चरण 6 — साथ चलाएँ, फिर CodePush हटाएँ

सुरक्षित बदलाव का क्रम:

1. एक रिलीज़ में `cordova-plugin-code-push` और `native-update` दोनों लगाएँ। CodePush सक्रिय OTA रास्ता रहे; `native-update` कोई जाँच या डाउनलोड न करे।
2. आंतरिक dev/staging समूह को `native-update` पर लाएँ। उन्हें नए रास्ते से अपडेट मिले; उनके लिए CodePush रुका हो।
3. लगभग एक सप्ताह आँकड़े देखें। क्रैश, सफल इंस्टॉल और रोलबैक दर को CodePush के पुराने आँकड़ों से मिलाएँ।
4. ठीक हो तो ऐसी रिलीज़ दें जो `checkForUpdate()`, `downloadUpdate()` और `set({ ...bundle, applyOn: 'next-start' })` या `applyUpdate()` ले। CodePush कॉल हटाएँ; प्लगइन अभी लगा लेकिन निष्क्रिय रहे।
5. लगभग दो और सप्ताह बाद, धीमे अपडेट लेने वाले उपयोगकर्ताओं को समय देकर, CodePush प्लगइन पूरी तरह हटाने वाली रिलीज़ दें।

किसी समूह को बदलने से पहले समर्थित डिवाइसों पर दोनों साथ लगे होने की जाँच करें। प्लगइन के अपडेट API अलग हैं, पर ऐप की शुरुआत, WebView सामग्री और रोलबैक आपके एकीकरण पर निर्भर हैं। बदलाव के दौरान स्टोरेज मापें और हर प्लगइन के समर्थित सफ़ाई रास्ते से पुराने बंडल हटाएँ।

## आम गलतियाँ

**App Center / CodePush deployment कुंजियाँ सीधे नहीं मिलतीं।** CodePush हर deployment की अलग कुंजी देता था; `Staging` और `Production` अलग थे। `native-update` में डिफ़ॉल्ट एक ऐप की एक कुंजी सभी चैनलों पर चलती है। प्रति चैनल कुंजी चाहिए तो issue दर्ज करें; schema समर्थित है, डैशबोर्ड UI अभी नहीं।

**दोनों `sync()` अलग काम करते हैं।** CodePush एक कॉल में डाउनलोड और लागू कर सकता था। Android और iOS पर `native-update.sync()` केवल जाँचता है। उसके बाद `downloadUpdate()` और अगली शुरुआत के लिए `set(...)` या तत्काल रीलोड के लिए `applyUpdate()` चलाएँ। बदलाव के दौरान हर पुरानी कॉल देखें।

**डेल्टा डिलीवरी में पूरे बंडल का विकल्प है।** सर्वर के पास वर्तमान संस्करण हो और संगत `NUDELTA/1` पैच दे तो Native Update उसे डाउनलोड और सत्यापित करता है, फिर बने बंडल को सत्यापित करता है। अन्यथा पूरा ZIP आता है। बचत संस्करणों के अंतर पर निर्भर है।

**अनिवार्य अपडेट के लिए ऐप प्रक्रिया चाहिए।** CodePush `sync({mandatoryInstallMode: IMMEDIATE})` से अनिवार्य अपडेट लगा सकता था। Native Update जाँच में रिलीज़ का `mandatory` फ़्लैग देता है। डाउनलोड और लागू करने का समय तथा ज़रूरी पुनः शुरुआत समझाना आपका ऐप तय करता है। एक-कॉल नेटिव `sync()` इंस्टॉल नहीं है।

**ब्राउज़र डिप्लॉय का अपना रिलीज़ रास्ता है।** Native Update वेब लक्ष्य नेटिव बाइनरी इंस्टॉल या साइट का service worker नहीं सँभालता। ब्राउज़र बिल्ड से पहले [वेब गाइड](/platforms/web) पढ़ें।

## सत्यापन

साथ चलाने के चरण 4 के बाद:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

टेस्ट समूह सिंक करे तो डैशबोर्ड के Build पेज पर डाउनलोड और इंस्टॉल संख्या बढ़ेगी। उसी समूह को CodePush अभी भी अपडेट देता है तो नया Native Update बंडल प्रतिस्पर्धा करेगा, लेकिन ऐप में सक्रिय कोड रास्ता ही बंडल लागू करेगा।

## संबंधित पेज

- [आपका पहला OTA अपडेट](/tutorials/first-ota-update) — हर ऐप में दोहराने वाली पूरी सफल प्रक्रिया।
- [Live Update मेथड](/reference/sdk/live-update/methods) — बची CodePush कॉल मिलाने की पूरी सूची।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
