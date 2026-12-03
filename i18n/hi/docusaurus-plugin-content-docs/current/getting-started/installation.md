---
sidebar_position: 1
title: इंस्टॉलेशन
description: नए या मौजूदा Capacitor 9 प्रोजेक्ट में native-update प्लगइन लगाएँ। पैकेज इंस्टॉल, iOS pod, Android सिंक और सत्यापन समझें।
keywords: [native-update install, capacitor plugin install, native-update setup, OTA install]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# इंस्टॉलेशन

यह गाइड मौजूदा Capacitor 9 प्रोजेक्ट में `native-update` लगाती है। अभी Capacitor प्रोजेक्ट नहीं है तो पहले [आधिकारिक Capacitor गाइड](https://capacitorjs.com/docs/getting-started) से बनाएँ। v5 के लिए Node.js 24.16+, Capacitor 9, iOS 16+ और Android API 26+ चाहिए।

## आवश्यकताएँ

| चीज़ | न्यूनतम | विवरण |
|---|---|---|
| Node.js | 24.16.0 | पैकेज यही न्यूनतम घोषित करता है और CI में जाँचता है। |
| Yarn | 4.x (सुझाया गया) | यह रिपॉज़िटरी Yarn 4.18.1 लेती है; पैकेज लेने वाले अपना ऐप पैकेज मैनेजर ले सकते हैं। |
| Capacitor | `@capacitor/core ^9.0.0` | प्लगइन की peer dependency; v5 पुराने प्रमुख संस्करणों का समर्थन नहीं करता। |
| Xcode | 15+ | केवल iOS बिल्ड के लिए; Apple Silicon Mac समर्थित। |
| Android Studio | Hedgehog (2023.1) या नया | केवल Android बिल्ड के लिए। |
| JDK | 21 | Android बिल्ड और CI में इस्तेमाल। |
| Android | API 26+ | प्लगइन API 37 से संकलित है; होस्ट ऐप अपना target SDK तय करता है। |

## चरण 1 — पैकेज जोड़ें

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

इसमें शामिल हैं:

- TypeScript SDK (`dist/esm/`)
- CLI (`cli/index.js`, `native-update` कमांड)
- Android स्रोत (`android/src/main/`, Capacitor Gradle प्लगइन अपने आप खोजता है)
- iOS स्रोत (`ios/Plugin/`, `NativeUpdate.podspec` में संदर्भित)

## चरण 2 — नेटिव प्रोजेक्ट सिंक करें

```bash
npx cap sync
```

यह एक कमांड:

- प्लगइन का Android मॉड्यूल पंजीकृत करती है, ताकि उसका manifest ऐप बिल्ड में मिले;
- प्लगइन को `android/app/capacitor.build.gradle` में जोड़ती है;
- `ios/App/Podfile` में pod जोड़ती है;
- Xcode हो तो iOS पर `pod install` चलाती है।

केवल एक प्लेटफ़ॉर्म चाहिए तो `npx cap sync ios` या `npx cap sync android` चलाएँ।

## चरण 3 — iOS सेटअप

`cap sync` के बाद iOS workspace एक बार खोलें:

```bash
cd ios/App && open App.xcworkspace
```

Pod अब प्रोजेक्ट में है। Live Update के लिए सामान्यतः `Info.plist` बदलने की ज़रूरत नहीं। लेकिन **बैकग्राउंड अपडेट** के लिए ये क्षमताएँ और Info.plist कुंजियाँ चाहिए; [iOS गाइड](/platforms/ios) में विस्तार है:

- Xcode में होस्ट क्षमता: **Background Modes** → **Background fetch**। प्लगइन रनटाइम `BGTaskScheduler` से `BGAppRefreshTask` पंजीकृत करता है; पुराना app delegate fetch callback या `BGProcessingTask` नहीं लेता।
- Info.plist: प्लगइन का task पहचानकर्ता रखने वाली `BGTaskSchedulerPermittedIdentifiers` सूची।

## चरण 4 — Android सेटअप

`npx cap sync` प्लगइन मॉड्यूल पंजीकृत करता है। Android बिल्ड के बाद मिला हुआ manifest देखें। एक्शन बटन वाली बैकग्राउंड सूचनाएँ चालू करते हैं तो होस्ट ऐप के लिए `android/manifest-additions.xml` में receiver प्रविष्टि देखें। प्लगइन घोषित करता है:

- `INTERNET` (हमेशा अनुमति);
- `ACCESS_NETWORK_STATE` (नेटवर्क के अनुसार बैकग्राउंड जाँच);
- `POST_NOTIFICATIONS` (Android 13+, केवल बैकग्राउंड अपडेट सूचनाएँ चालू होने पर);
- `FOREGROUND_SERVICE` प्लगइन manifest में घोषित है। वर्तमान बैकग्राउंड वर्कर केवल उपलब्धता जाँचते हैं; वे बंडल डाउनलोड या foreground service शुरू नहीं करते। ऐप के वास्तविक व्यवहार के अनुसार मिले हुए होस्ट manifest की समीक्षा करें।

बिल्ड के बाद `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml` देखें। अनुमति जाँच [Android गाइड](/platforms/android) में है।

## चरण 5 — इंस्टॉलेशन सत्यापित करें

ऐप के प्रवेश बिंदु पर छोटी जाँच जोड़ें:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

ऐप चलाएँ:

```bash
npx cap run ios     # or: npx cap run android
```

सही इंस्टॉलेशन पर `[native-update] initialized? false` दिखेगा। `false` इसलिए कि आपने अभी `initialize()` नहीं बुलाया; यह [त्वरित शुरुआत](/getting-started/quick-start) में होगा। “Plugin not implemented on android/ios” आए तो नेटिव स्रोत शामिल नहीं हुए। `npx cap sync` फिर चलाएँ और नेटिव बिल्ड साफ़ करें (Android पर `./gradlew clean`, iOS पर `Product → Clean Build Folder`)।

## चरण 6 — वैकल्पिक वैश्विक CLI इंस्टॉल

CLI `native-update` पैकेज में ही है और चरण 1 के बाद `npx native-update <command>` से चल जाता है। वैश्विक कमांड चाहिए तो:

```bash
npm install -g native-update

native-update --help
```

[त्वरित शुरुआत](/getting-started/quick-start) में CLI से हस्ताक्षर कुंजी और पहला बंडल बनाएँगे।

---

## आम इंस्टॉलेशन त्रुटियाँ

### “Plugin not implemented on android”

`npx cap sync android` चलाएँ, फिर Android Studio में **Build → Clean Project** और **Build → Rebuild Project** करें। फिर भी समस्या हो तो `android/app/build.gradle` में `implementation project(':native-update')` देखें; Capacitor Gradle प्लगइन सामान्यतः इसे खुद जोड़ता है।

### “Plugin not implemented on ios”

`cd ios/App && pod install --repo-update` चलाएँ। Apple Silicon पर आर्किटेक्चर त्रुटि आए तो `arch -x86_64` पहले लगाकर फिर चलाएँ।

### “Cannot find module 'native-update' or its corresponding type declarations”

TypeScript सर्वर फिर शुरू करें। VS Code में Cmd+Shift+P → **TypeScript: Restart TS Server**। पैकेज में `dist/esm/index.d.ts` है और `package.json` का `types` फ़ील्ड इसे उपलब्ध कराता है, लेकिन एडिटर कैश देर से बदल सकता है।

### इंस्टॉल पर `peerDependencies` चेतावनी

`native-update` v5 को `@capacitor/core ^9.0.0` चाहिए। आपका प्रोजेक्ट पुराने Capacitor प्रमुख संस्करण पर हो तो पहले नेटिव शेल अपग्रेड करें: `npx @capacitor/cli@latest migrate`।

### बंडल आकार की चिंता

ऐप के प्रोडक्शन बिल्ड में लगाए जाने वाले संस्करण का आकार जाँचें। पैकेज का अलग “lite” बिल्ड नहीं है।

---

## अगले चरण

- **[त्वरित शुरुआत](/getting-started/quick-start)** — लगभग 5 मिनट में पहला OTA अपडेट जोड़ें (इनमें से 3 मिनट नेटिव बिल्ड टूल डाउनलोड में लग सकते हैं)।
- **[CLI संदर्भ](/reference/cli/overview)** — `keys generate`, `bundle create`, `bundle sign` के लिए।
- **[बैकएंड परिचय](/backend/overview)** — होस्टेड सेवा या अपना सर्वर।

---

<div className="nu-author-card">
यह गाइड Native Update टीम संभालती है। कोई गलती या अस्पष्ट चरण मिला? <a href="https://nativeupdate.aoneahsan.com/contact">हमें बताएँ</a>।
</div>
