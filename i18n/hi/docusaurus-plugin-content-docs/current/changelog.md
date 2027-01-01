---
title: बदलावों का इतिहास
description: native-update प्लगइन की प्रकाशित रिलीज़ों का इतिहास।
sidebar_position: 10
mdx:
  format: md
---

इस फ़ाइल में प्रोजेक्ट के प्रमुख बदलाव दर्ज हैं। इसका प्रारूप [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) पर आधारित है और संस्करण [Semantic Versioning](https://semver.org/spec/v2.0.0.html) का पालन करते हैं।

“विकास मसौदा” चिह्नित प्रविष्टियाँ npm पर कभी प्रकाशित नहीं हुईं। प्रकाशित रिलीज़ की तारीखें npm रजिस्ट्री के अनुसार हैं; 1.0.6, 1.0.7 और 1.4.0 की तारीखें सुधारी गई हैं।

## [अभी जारी नहीं]

- डेस्कटॉप ऐप और ब्राउज़र एक्सटेंशन का अब अपना पैकेज है: [`native-update-client`](https://www.npmjs.com/package/native-update-client) (पहली रिलीज़ 1.0.0, 2026-12-31)। `native-update/update-floor` जैसा था वैसा ही है।

## [5.3.0] - 2026-12-31

### जोड़ा

- **न्यूनतम वर्शन की स्थिति में `opensLeft`:** रुकने से पहले ऐप और कितनी बार खुलेगा, सीधे दिखाने लायक संख्या। observe मोड में, जो कभी नहीं रोकता, और एक्सटेंशन के लिए यह `null` है। `startsLeft` वैसा ही है; उसकी आख़िरी शुरुआत पर ही ऐप रुकता है, इसलिए उसे सीधे दिखाने वाले ऐप एक बार ज़्यादा का वादा करते थे।
- **`extensionUpdateNow` और `tauriUpdateNow` आपका अपना स्टोर या डाउनलोड पेज लेते हैं,** तीसरे आर्ग्युमेंट के रूप में। सर्वर पर स्टोर लिंक न हो तो यही खुलता है।
- **`native-update floor check-policy [folder]`** जाँचता है कि बने हुए ऐप का Content-Security-Policy टैग न्यूनतम वर्शन की जाँच को सर्वर तक पहुँचने देता है या नहीं।

### सुधार

- सर्वर पर स्टोर लिंक न होने पर एक्सटेंशन का Update Now कुछ नहीं करता था, इसलिए block मोड में लोग अटक सकते थे। अपना स्टोर पेज तीसरे आर्ग्युमेंट में दें।

## [5.2.5] - 2026-12-25

### बदलाव

- **Native Update का अब अपना डोमेन है।** डैशबोर्ड `nativeupdate.com` पर, दस्तावेज़ `docs.nativeupdate.com` पर और API `https://api.nativeupdate.com/api` पर है। CLI अब अपने-आप नया API पता इस्तेमाल करता है।
- लोगों के पास मौजूद ऐप में कुछ बदलना नहीं है: पुराना API पता `nativeupdatebe.aoneahsan.com` अब भी हर कॉल का जवाब देता है। अगली रिलीज़ में `serverUrl` को नए पते पर सेट करें।
- CLI को पुराने पते पर चलाने पर वह stderr पर एक पंक्ति में नया पता बताता है। stdout का आउटपुट वही है।

## [5.2.4] - 2026-12-22

### बदलाव

- सिर्फ़ अंदरूनी बदलाव: सबसे बड़ी सोर्स फ़ाइलें छोटी फ़ाइलों में बाँट दी गई हैं। सार्वजनिक API, इवेंट, एरर कोड और नेटिव व्यवहार पहले जैसे ही हैं।
- Android: AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 और Gson 2.15.0। इनके लिए आपके ऐप को SDK या Gradle का नया वर्शन नहीं चाहिए।

## [5.2.3] - 2026-12-22

### नया

- **चलाकर देखने लायक सैंपल प्रोजेक्ट।** एक Capacitor ऐप और उसे अपडेट देने वाला Express सर्वर अब [native-update-examples](https://github.com/aoneahsan/native-update-examples) पर सार्वजनिक हैं। npm का रिपॉज़िटरी लिंक अब यहीं खुलता है।
- README का लाइसेंस वाला हिस्सा बताता है कि मुफ़्त प्लान में क्या मिलता है: हर सुविधा, 30 ऐप और 5,000 मासिक सक्रिय उपयोगकर्ता।

### बदलाव

- बिल्ड अब Rollup 5 से होती है। पैकेज के एंट्री पॉइंट और API वही हैं जो 5.2.2 में थे।

## [5.2.2] - 2026-12-22

### सुधार

- **वेब: पहली विज़िट पर `checkForUpdate()` अब एरर नहीं देता।** जिस ब्राउज़र में अभी कुछ इंस्टॉल नहीं है, उसे एरर की जगह जवाब मिलता है।
- **प्लगइन जिस डाउनलोड URL को अस्वीकार करता है, उसे अस्वीकृत ही बताया जाता है,** उसके अपने एरर कोड के साथ, नेटवर्क की खराबी के रूप में नहीं।
- **Swift Package Manager से इंस्टॉल फिर से होता है।** 5.2.0 और 5.2.1 में `Package.swift` हमारे उदाहरण ऐप के फ़ोल्डर की ओर इशारा करता था; अब वह फिर से प्लगइन की ओर इशारा करता है।

### नया

- **`native-update deploy --platform android|ios|all`।** अब एक ही Native Update ऐप में हर प्लेटफ़ॉर्म के लिए अलग बंडल रखा जा सकता है, जिसकी ज़रूरत React Native के Hermes बंडल को होती है। डिफ़ॉल्ट `all` ही रहता है।

### सुरक्षा

- प्लगइन के पीछे की सेवा में 2026-12-20 को कई सुधार हुए: टनल किए गए IPv6 वेबहुक पते अस्वीकार होते हैं, खाता हटाने और कीस्टोर डाउनलोड करने के लिए हाल का साइन इन चाहिए, और कोई दूसरा खाता अब यह पता नहीं लगा सकता कि कौन-से ऐप ID मौजूद हैं। आपके ऐप में कुछ बदलने की ज़रूरत नहीं है।

## [5.2.1] - 2026-12-19

### सुधार

- **iOS: सिस्टम ऐप को दोबारा शुरू करे, तब भी बैकग्राउंड जाँच चलती है।** सेटिंग्स, सर्वर URL और कुंजी डिवाइस पर रखी जाती हैं, इसलिए जाँच के लिए पहले वेब कोड का चलना ज़रूरी नहीं रहा। अपने AppDelegate में `NativeUpdateBackgroundTask.register()` जोड़ें।
- **iOS और Android: जो रिलीज़ रोलबैक हो चुकी है, वह उस डिवाइस को दोबारा नहीं दी जाती।** सुधारी गई बिल्ड पहले की तरह दी जाती है।
- **iOS: बैकग्राउंड मोड `fetch` है।** पुरानी गाइड में ऐसा मोड लिखा था जो Apple में है ही नहीं। अपनी `Info.plist` जाँच लें।

## [5.2.0] - 2026-12-18

### जोड़ा

- **iOS लाइव अपडेट दोबारा बनाए गए और परखे गए**, iPhone 17 Simulator (iOS 26) पर। ये Android जैसे ही नियमों पर चलते हैं। हस्ताक्षरित बंडल लागू होता है और कोल्ड स्टार्ट के बाद भी बना रहता है; सक्रिय बंडल पहला पेज लोड होने से पहले ही परोसा जाता है, इसलिए बिल्ट-इन फ़ाइलें कभी नहीं झलकतीं। दो अपुष्ट कोल्ड स्टार्ट पर रोलबैक होता है, अखंडता जाँच विफल होने पर तुरंत रोलबैक होता है, App Store की नई बिल्ड पुराने बंडल हटा देती है, और `notifyAppReady()` सक्रिय बंडल और उसके रोलबैक लक्ष्य को छोड़कर सब कुछ साफ़ कर देता है। बंडल अब Application Support में रहते हैं और बैकअप में शामिल नहीं होते; 5.1.0 और उससे पहले के बंडल पहली शुरुआत पर वहाँ ले जाए जाते हैं।
- **Swift Package Manager।** पैकेज में `Package.swift` है, जिसे Capacitor 9 पर `npx cap add ios` इस्तेमाल करता है। CocoaPods (`NativeUpdate.podspec`) अब भी काम करता है।
- **प्राइवेसी मैनिफ़ेस्ट।** iOS प्लगइन UserDefaults और फ़ाइल टाइमस्टैम्प का अपना उपयोग घोषित करता है (`PrivacyInfo.xcprivacy`), जैसा App Store Connect माँगता है।
- **नेटिव iOS SDK।** `NativeUpdateSDK` 1.4.0 एक Swift पैकेज है, जो अपने सार्वजनिक रिपॉज़िटरी ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)) से प्रकाशित होता है। यह नेटिव Swift ऐप में हस्ताक्षरित एसेट अपडेट, डेल्टा पैच और न्यूनतम वर्शन लाता है (`sdk/ios/README.md`)। React Native (`native-update-react-native` 1.4.0) अब उसी Swift कोर पर iOS में काम करता है।

### बदलाव

- iOS पर अपडेट लागू होने के बाद उन्हीं सेटिंग्स के साथ `configure()` अब अस्वीकार होने के बजाय सफल होता है, जैसा Android पर है, इसलिए नए बंडल का स्टार्ट-अप कोड चलता है। अलग कॉन्फ़िगरेशन `reset()` होने तक अब भी अस्वीकार होता है।
- iOS का `requestReview()` अब `AppStore.requestReview(in:)` इस्तेमाल करता है और `shown`/`displayed` तथा `allowed`/`canRequest` लौटाता है, यानी Android वाली ही कुंजियाँ।
- ऐप डिवाइस के क्षेत्र के स्टोर में सूचीबद्ध न हो, तो iOS का `getAppUpdateInfo()` विफल होने के बजाय `updateAvailable: false` लौटाता है। `openAppStore()` केवल संख्या वाली App Store ID लेता है और सीधे `apps.apple.com` खोलता है।
- iOS बैकग्राउंड जाँच तभी पंजीकृत होती है जब ऐप की `Info.plist` उस task ID की अनुमति दे, इसलिए प्रविष्टि छूट जाने पर ऐप शुरू होते ही क्रैश नहीं होता।

### सुधार

- iOS की त्रुटियाँ अब सही `code` और `message` के साथ JavaScript तक पहुँचती हैं। पहले App Store अपडेट कॉल में ये दोनों आपस में बदले हुए थे।
- सर्वर तक पहुँच न होने पर iOS का `getLatest()` अब `NETWORK_ERROR` के साथ अस्वीकार होता है, जैसा Android पर है (ISSUE-14)।

## [5.1.0] - 2026-12-14

### जोड़ा

- न्यूनतम वर्शन (अपडेट प्रवाह की तीसरी परत): ऐप का हर प्लेटफ़ॉर्म जिस सबसे पुराने वर्शन को अब भी स्वीकार करता है। यह सर्वर पर हर ऐप और प्लेटफ़ॉर्म (Android, iOS, डेस्कटॉप, एक्सटेंशन) के लिए तय होता है। `checkUpdateFloor({ trigger })` इसे हर कोल्ड स्टार्ट पर पहले पेंट के बाद और ऐप पर लौटने पर पढ़ता है, केवल ऑनलाइन होने पर, टाइमर पर कभी नहीं। न्यूनतम वर्शन से नीचे होने पर प्लगइन Play का तुरंत इन-ऐप अपडेट (Android) और सामान्य सत्यापित रास्ते से OTA की जाँच और लागू करना चलाता है, पहली बार में 10 मिनट तक इंतज़ार करता है, फिर बची हुई शुरुआतों के साथ `notice` बताता है। अपडेट अनिवार्य होने पर `observe` मोड सूचना बनाए रखता है और `block` मोड `block` बताता है, जिसे ऐप पूरी स्क्रीन पर “अभी अपडेट करें” के इकलौते विकल्प के साथ दिखाता है। वेब ऐप को हमेशा `allow` मिलता है।
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` और `updateFloorChanged` इवेंट। `updateFloorNow()` ऐप का स्टोर पेज खोलता है (लिंक Play या App Store का हो तो वही स्टोर ऐप)।
- अपडेट अनिवार्य होने पर डिवाइस एक अटका-डिवाइस रिपोर्ट भेजता है: ख़ुद को अपडेट करने की पिछली 50 कोशिशें, उनके परिणाम कोड और समय, प्लगइन, OS और डिवाइस मॉडल, नेटवर्क का प्रकार, इंस्टॉल किया गया और न्यूनतम वर्शन, और एक रैंडम इंस्टॉल ID। अपडेट होने के बाद वह एक रिकवरी संकेत भेजता है। दोनों में कोई निजी डेटा नहीं होता।
- `native-update/update-floor`: Capacitor के बिना वही क्लाइंट, Tauri विंडो या ब्राउज़र एक्सटेंशन के लिए, `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` और `tauriUpdateStep` के साथ (एक्सटेंशन शुरुआतों के बजाय दिन गिनते हैं, डिफ़ॉल्ट 7)। शुद्ध फ़ंक्शन `decideFloor()` भी दूसरे रनटाइम के लिए export होता है।
- `native-update floor get <app>` और `native-update floor set <app> --platform <platform>` मैनेजमेंट API से ऐप का न्यूनतम वर्शन पढ़ते और बदलते हैं। जो सेटिंग न दी जाए, उसका मान वही रहता है; नए न्यूनतम वर्शन को सुझाया गया वर्शन कोड मिलता है।
- इसके लिए `/v1/update-floor` देने वाली बैकएंड रिलीज़ चाहिए। पुराने सर्वर पर हर जाँच `allow` लौटाती है, इसलिए न्यूनतम वर्शन तय होने तक ऐप में कुछ नहीं बदलता।

### अप्रचलित

- native-update 4.x (Capacitor 8) को केवल 14 फ़रवरी 2027 तक सुरक्षा सुधार मिलेंगे। उसके बाद कोई रिलीज़ नहीं आएगी; Capacitor 9 के साथ native-update 5 इस्तेमाल करें।

## [5.0.4] - 2026-12-08

### बदलाव

- `native-update jobs status --wait` और `deploy --wait` अब टाइमर पर बार-बार पूछने के बजाय जॉब को सुनते हैं। होस्टेड सेवा जॉब के जवाब में एक `live` ब्लॉक भेजती है (Supabase Realtime, खाते का अपना topic); CLI Node के बिल्ट-इन WebSocket से उससे जुड़ता है, जुड़ते समय और हर सिग्नल पर जॉब दोबारा पढ़ता है, और पहले की तरह दस मिनट की सीमा पर रुक जाता है। जो सर्वर यह ब्लॉक नहीं भेजता, या जिस socket तक मशीन नहीं पहुँच पाती, उनके साथ CLI जॉब को अंतराल पर पढ़ता है: अंतराल 2 सेकंड से शुरू होकर हर बार दोगुना होता है और 30 सेकंड तक जाता है।
- README और AI इंटीग्रेशन गाइड से दस्तावेज़ों तक जाने वाले लिंक अब स्लैश पर ख़त्म होते हैं, यानी ठीक उसी पते पर जो दस्तावेज़ साइट देती है, इसलिए कोई भी लिंक रीडायरेक्ट से होकर नहीं जाता।
- `native-update monitor` स्वयं होस्ट किए गए बैकएंड का `/api/stats` एक बार पढ़कर बंद हो जाता है; अब यह हर पाँच सेकंड पर दोबारा नहीं पढ़ता। जिस सर्वर में यह रूट नहीं है, उसके लिए CLI डैशबोर्ड की ओर ले जाने वाला संदेश दिखाता है।
- `example-apps/node-express` का संदर्भ सर्वर अब `127.0.0.1` पर सुनता है, जब तक `HOST` कुछ और न बताए (पहले यह हर इंटरफ़ेस पर सुनता था, जबकि उसके लॉग में loopback लिखा होता था)। यह कुंजियों की तुलना स्थिर समय में करता है, और कुंजी न होने पर 401 `MISSING_API_KEY`, दूसरी कुंजी होने पर 401 `API_KEY_INVALID` तथा `X-Device-ID` न होने पर 400 `MISSING_DEVICE_ID` लौटाता है। अपडेट के प्रस्ताव में `payloadType: web_bundle` रहता है। अस्वीकार हुए अपलोड या ग़लत बनावट वाले अनुरोध को सामान्य `Invalid upload` के बजाय अपना अलग स्टेटस और संदेश मिलता है, और डिस्क से ग़ायब बंडल फ़ाइल पर 404 लौटता है।

### सुधार

- `native-update backend create express` अब ऐसा सर्वर बनाता है जो चालू होता है और प्लगइन की अपडेट जाँच का जवाब देता है। 5.0.3 तक बनने वाली `server.js` उन फ़ाइलों को import करती थी जिन्हें यह कमांड कभी लिखता ही नहीं था, इसलिए `node server.js` `ERR_MODULE_NOT_FOUND` के साथ रुक जाता था, और इसके रूट गढ़ा हुआ डेटा लौटाते थे। अब कमांड `example-apps/node-express` का संदर्भ सर्वर उसकी `package.json`, `.env.example`, `.gitignore` और README के साथ लिखता है; दोनों प्रतियों में अंतर होने पर `yarn test` विफल होता है (ISSUE-33)।

### हटाया

- `backend create firebase` और `backend create vercel`: इन दोनों में से कोई भी टेम्पलेट प्लगइन की अपडेट जाँच का जवाब नहीं देता था। अब दोनों exit code 1 के साथ रुकते हैं और `backend create express` या होस्टेड सेवा की ओर भेजते हैं। `--with-monitoring` और `--with-admin` एक सूचना दिखाते हैं और कुछ नहीं बदलते; ये ऐसे रूट जोड़ते थे जो गढ़े हुए आँकड़े लौटाते थे।

- `dist/esm/web.js` और उसकी टाइप फ़ाइल: वेब इम्प्लीमेंटेशन की एक अनुपयोगी प्रति, जिसे कहीं भी import नहीं किया जाता था। रजिस्टर किया गया वेब इम्प्लीमेंटेशन पहले जैसा ही है।

## [5.0.3] - 2026-12-03

### सुधार

- Android ऐप में `nativeUpdateNotificationsEnabled=false` सेट करने पर सूचना भेजने वाला कोड और उसकी manifest अनुमतियाँ बिल्ड से हट जाती हैं। अग्रभूमि में OTA अपडेट, ऐप अपडेट और समीक्षा काम करते रहते हैं। इस मोड में बैकग्राउंड अपडेट कॉल सूचना समर्थन चालू करने की ज़रूरत बताती हैं; डिफ़ॉल्ट मोड में बैकग्राउंड सूचनाएँ उपलब्ध रहती हैं।

## [5.0.2] - 2026-12-03

### सुधार

- CLI में अपडेट बंडल बनाते समय, डायरेक्टरी तैनात करते समय और Flutter पैच बनाते समय अब स्ट्रीमिंग ZIP लेखक का उपयोग होता है। इससे असुरक्षित `archiver` निर्भरता शृंखला हट गई है। ZIP में खाली डायरेक्टरी और Unicode फ़ाइल नाम सुरक्षित रहते हैं; प्रतीकात्मक लिंक अस्वीकार किए जाते हैं।

## [5.0.1] - 2026-12-03

### सुधार

- Android अब ऐप में शामिल Capacitor के `plugins.NativeUpdate` कॉन्फ़िगरेशन को पढ़ता है। बाद में `initialize()` से दिए गए फ़ील्ड उस कॉन्फ़िगरेशन से ऊपर रहेंगे। अधूरा नेटिव कॉन्फ़िगरेशन JavaScript कॉल का इंतज़ार करता है।
- Play का flexible अपडेट डाउनलोड पूरा होने पर `appUpdateReady` भेजता है। व्यक्ति के विकल्प चुनने के बाद ऐप `completeFlexibleUpdate()` चलाए, तभी इंस्टॉल शुरू होता है। यह कॉल तैयार डाउनलोड की जाँच करती है और विफलता बताती है।
- संदर्भ अब इस्तेमाल होने वाले error code और अनुकूलता के लिए रखे गए छह code अलग दिखाता है। लाइसेंस, रिलीज़ इतिहास और उदाहरण प्रकाशित कोड से मिलाए गए हैं।

## [5.0.0] - 2026-12-01

### बदलाव

- Capacitor 9 peer dependency अनिवार्य हुई; बिल्ड उसके वर्तमान आधिकारिक प्लगइन से होता है। सार्वजनिक JavaScript API, हस्ताक्षरित OTA प्रारूप, CLI प्रोटोकॉल और सर्वर अनुबंध वैसे ही हैं।
- Android में AGP 9.4.1, Gradle 9.8.2, compile SDK 37 और min SDK 26। Kotlin अब AGP देता है; AndroidX Core में `androidx.core:core` 1.19.1 है। R8 consumer rules शामिल हैं।
- iOS न्यूनतम संस्करण 16 है और CocoaPods Capacitor निर्भरता major 9 तक सीमित है।
- यही प्लगइन `native-update-capacitor` नाम से भी 5.0.0 पर प्रकाशित है। होस्ट ऐप के कदम `docs/MIGRATION.md` में हैं।

## [4.4.7] - 2026-12-04

### सुधार

- Capacitor 8 प्लगइन की peer dependencies अब 8.x पर ही रहती हैं। 4.4.x CLI का नया npm इंस्टॉल अब Capacitor 9 के प्लगइन नहीं चुनता और कमांड शुरू होने से पहले विफल नहीं होता (ISSUE-31)।

## [4.4.6] - 2026-11-21

### बदलाव

- README की “Available on” तालिका npm, वेबसाइट, डैशबोर्ड और दस्तावेज़ों के प्रकाशित स्थान तथा Get Native Update पेज से जोड़ती है। AI integration guide के लिंक भी मेल खाते हैं। कोड नहीं बदला; पैकेज के साथ `SDK_VERSION` 4.4.6 हुआ।

## [4.4.5] - 2026-11-20

### जोड़ा

- `set()` में `applyOn: 'next-start'` आया। बंडल stage होकर अगले cold start पर लोड होता है; काम के बीच reload नहीं होता। उसी प्रक्रिया का `notifyAppReady()` ऐसे अभी न चले बंडल की पुष्टि नहीं करता। बंडल के अपने पहले boot पर पुष्टि होती है और दो अपुष्ट boot पर rollback होता है। डिफ़ॉल्ट `'now'` है। Growthify के Android परीक्षण (2026-11-20) में पहले start पर बिना reload stage और दूसरे पर चलना व पुष्टि साबित हुई।
- iOS में `next-start` चलते WebView को नहीं छेड़ता। cold start पर लागू बंडल लौटाने की जाँच Mac पर अभी बाकी है।

## [4.4.4] - 2026-11-20

### सुधार

- `deploy --ota-tag` और `ota-tag` अब सही `versionName` पढ़ते हैं (ISSUE-20)। पहले CLI `android/app/build.gradle` में कहीं भी पहला `versionName "…"` लेता था; ClearHire के इतिहास वाले comment में `1.12.0` या त्रुटि स्ट्रिंग से टैग व `--min-native` गलत बनते थे। अब केवल comment के बाहर पंक्ति की शुरुआत का कथन पढ़ता है, `versionName appVersionName` से `appVersionName = "3.30.0"` तक जाता है, और केवल साधारण `x.y.z` स्वीकार करता है।

## [4.4.3] - 2026-11-20

### बदलाव

- Android पर `NUDELTA/1` patch से बने बंडल के लिए `NativeUpdate: Built <bundle> from a <n>-byte patch` लॉग आता है। लाइव फ़ोन परीक्षण में 326 KB बंडल के लिए 33 KB और 77 KB patch मिले; यह पंक्ति न हो तो पूरा डाउनलोड हुआ।
- React Capacitor उदाहरण `configure()` के बाद `notifyAppReady()` चलाता है; इसके बिना हर बंडल दो start के बाद rollback हो रहा था।

## [4.4.2] - 2026-11-20

### बदलाव

- `deploy --ota-tag` और `ota-tag` खुद टैग का संस्करण चुनते हैं। `package.json` का संस्करण Android `versionName` या `--native-version` से ऊपर न हो तो अगले patch पर टैग लगता है: वेब 1.1.11 और बाइनरी 1.3.0 वाला ऐप `1.3.1-nu1` प्रकाशित करेगा, जिसे अगली स्टोर रिलीज़ भी लेगी। 4.4.1 यह स्थिति अस्वीकार करता था। स्पष्ट `--version` नेटिव संस्करण से ऊपर न हो तो अब भी मना है।

### सर्वर (marker `2026.11.20.3`)

- अपलोड अब अधिकतम 50 अक्षर वाला `1.16.1-nu2` जैसा टैग स्वीकार करते हैं; इससे पहले 4.4.1 के टैग अपलोड पर 422 आता था। चैनल का शीर्ष `version_compare` से चुनता है, इसलिए स्टोर संस्करण अपने टैग से ऊपर रहता है। डैशबोर्ड अपलोड फ़ॉर्म भी टैग स्वीकार करता है।

## [4.4.1] - 2026-11-20

OTA संस्करण टैग से वेब सुधार `<version>-nu<N>` जैसे `1.16.1-nu2` पर भेजे जा सकते हैं। ऐप दिखा सकता है कि अभी OTA बंडल चल रहा है और उसका स्टोर बिल्ड बाद में आना है।

### जोड़ा

- CLI `deploy --ota-tag nu` `<package.json version>-nu<N>` प्रकाशित करता है। N उसी संस्करण के चैनल में मौजूदा OTA बिल्ड गिनकर बढ़ता है और नया संस्करण आने पर 1 होता है। `--min-native` डिफ़ॉल्ट Android `versionName` है, ताकि पुराने बाइनरी को अनुपलब्ध प्लगइन माँगने वाला कोड न मिले। टैग नेटिव संस्करण से ऊपर न हो तो patch बढ़ाने का संदेश देकर मना होता है: `1.16.0` डिवाइस को `1.16.0-nu1` नहीं मिलेगा, क्योंकि टैग अपने मूल संस्करण से नीचे क्रम में है।
- `deploy --dry-run` संस्करण, चैनल और न्यूनतम नेटिव संस्करण दिखाता है, अपलोड नहीं करता। `ota-tag` स्थानीय बंडल साइन करने वाली स्क्रिप्ट के लिए अगला टैग ही दिखाता है। `compareVersions` ऐप के स्वयं संस्करण तुलना करने के लिए export हुआ।

### सुधार

- एक संस्करण क्रम JavaScript (`src/core/version-order.ts`) और Android (`VersionOrder.kt`) में लागू हुआ। पहले JS टेक्स्ट तुलना से `1.16.1-nu10`, `-nu9` से नीचे आता और दसवाँ OTA अपडेट उपलब्ध न दिखता। कुछ सहायक `1.16.1-nu1` को dot से बाँटकर `1-nu1` को 0 पढ़ते थे। Android टैग अनदेखा करता था; इसलिए cold start पर `-nu1` चलाते समय प्रतीक्षारत `-nu2` को “नया नहीं” मानकर हटाया जा सकता था। PHP सर्वर का `version_compare` पहले से सही था।

## [4.4.0] - 2026-11-20

Flutter ऐप के Dart कोड अपडेट के लिए CLI और प्रोटोकॉल। Capacitor प्लगइन स्वयं नहीं बदला; pub.dev के `native_update` Flutter SDK 1.1.0 से जुड़ी रिलीज़ है।

### जोड़ा

- `bundle flutter-patch <release.apk>` release APK से Dart कोड patch (`lib/<abi>/libapp.so`) निकालता है और साथ की `.runtime-keys` में समर्थित engine का SHA-256 (`libflutter.so`) लिखता है।
- `deploy --payload-type dart_aot` patch भेजता है। `--runtime-keys` engine सूची बदलता है; अन्यथा साथ की `.runtime-keys` पढ़ी जाती है।

### सर्वर (marker `2026.11.20.1`)

- `dart_aot` बिल्ड केवल कोड अपडेट माँगने वाले और समर्थित engine चलाने वाले Flutter ऐप को मिलता है। अलग engine पर `RUNTIME_MISMATCH` और दूसरे SDK को ऐसा बिल्ड कभी नहीं मिलता।

### फ़ोन पर पुष्टि (लाइव सर्वर)

- Patch अगले cold start पर लोड हुआ; दो start में पुष्टि न होने पर rollback होकर फिर नहीं दिया गया (`ROLLED_BACK`)। गलत engine key और नकली हस्ताक्षर दोनों अस्वीकार हुए। नया APK लगाने पर patch हट गया, भले संस्करण फ़ील्ड वही रहें।

## [4.3.0] - 2026-11-19

अपडेट प्रोटोकॉल अब पूछने वाले SDK को पहचानता है। एक ही लाइसेंस और बैकेंड बाँटने वाले नेटिव Android, Flutter और React Native SDK के लिए आधार (`docs/protocol/CLIENT-PROTOCOL.md`)।

### जोड़ा

- हर वेब, Android और iOS जाँच `X-Client-Sdk: capacitor` तथा `X-Sdk-Version` भेजती है। सर्वर केवल इस प्लगइन से चलने वाला बिल्ड देता है। अपडेट-जाँच उत्तर में `payloadType` जोड़ा; Capacitor को केवल `web_bundle` मिलता है। CLI `deploy --payload-type <web_bundle|assets>` (डिफ़ॉल्ट `web_bundle`) और मैनेजमेंट अपलोड का `payload_type` OpenAPI 1.2.0 में है।

### सर्वर

- बिल्ड का `payload_type` दर्ज होता है। `assets` Capacitor या React Native को नहीं, और वेब बंडल नेटिव Android, Flutter या iOS को नहीं मिलता (`PAYLOAD_NOT_SUPPORTED`)। Header से पुराना क्लाइंट Capacitor माना जाता है, इसलिए मौजूदा ऐप वेब बंडल लेते रहते हैं। डिवाइस रिकॉर्ड SDK और उसका संस्करण रखता है।

## [4.2.4] - 2026-11-19

असली Android फ़ोन पर मिले और परखे गए नेटिव सुधार। OTA वेब बंडल इन्हें नहीं ले जा सकता; उपभोक्ता ऐप को नया स्टोर या sideload बाइनरी चाहिए।

### सुधार

- `maxBundleSize` के बिना समतल `configure({ config })` पर OTA नहीं चलता था: वैकल्पिक कुंजी पर `org.json` getter त्रुटि देता था। अब वैकल्पिक फ़ील्ड null-safe पढ़े जाते हैं (ISSUE-14)।
- विफल update check को “अपडेट नहीं” समझा जाता था। अब नेटिव जाँच कारण लॉग करती और वेब की तरह `NETWORK_ERROR` अस्वीकार करती है।
- Android `applyUpdate()` डाउनलोड बंडल नहीं ढूँढ़ पाता था: `list()` बंडल को स्ट्रिंग लौटाता था, अब फिर array है; बंडल लागू होता और दोबारा डाउनलोड नहीं होता (ISSUE-15)।
- लागू बंडल का अपना `configure()` locked होने से रुकता था। एक जैसी दोहराई कॉन्फ़िगरेशन अब सफल, बदली हुई `reset()` तक अस्वीकृत (ISSUE-16)।
- हर cold start पर लागू बंडल खोता था। अब पथ Capacitor की restore जगह रखा जाता है; पुराने नेटिव बाइनरी से जुड़ा बंडल स्टोर अपडेट के बाद हटता है (ISSUE-17)।
- पुराने बंडल हमेशा रहते थे। स्वस्थ boot के बाद सक्रिय बंडल, उसका rollback लक्ष्य और नया staged डाउनलोड ही रहते हैं; `delete({ keepVersions })` सक्रिय या rollback बंडल नहीं हटाता (ISSUE-18)।
- Android और iOS समीक्षा परिणाम में प्रकारयुक्त `displayed` और `canRequest` आए; `shown` और `allowed` एक minor संस्करण तक संगतता के लिए रहे (ISSUE-11)।

## [4.2.3] - 2026-11-16

### बदलाव

- CLI `commander` 15 इस्तेमाल करता है; कमांड और विकल्प वैसे ही। बंडल Node 26.13.1 LTS पर Rollup 4.68 से बने, निर्भरताएँ नवीन स्थिर हैं। API नहीं बदला; पैकेज और CLI को Node 24.16 या नया चाहिए।

## [4.2.2] - 2026-11-04

### सुधार

- हर ऐप में “Capacitor plugin App already registered” आता था: बंडल `@capacitor/app` और `@capacitor/device` को अपने भीतर जोड़ता था। अब सभी `@capacitor/*` बाहरी हैं और दोनों optional peers हैं। API बदलाव नहीं।

### बदलाव

- CLI में `ora` 10, जिसका Node 22 न्यूनतम इस पैकेज से भी नीचे है। निर्भरताएँ नवीन स्थिर।

## [4.2.1] - 2026-10-30

### सुधार

- R8 वाले Android release build के लिए प्लगइन `consumerProguardFiles` से नियम हर उपभोक्ता ऐप तक पहुँचाता है; `minifyEnabled true` पर ऐप को अलग नियम नहीं लिखने पड़ते। पहले classpath में Google Play services न हों तो `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite` मिलता था। ऐप ने इसके लिए `-dontwarn` जोड़ा हो तो हटाएँ। API बदलाव नहीं।

## [4.2.0] - 2026-10-26

### जोड़ा

- होस्टेड सेवा योजना सीमा और grace period के बाद नई रिलीज़ रोक दे तो `checkForUpdate()` और `getLatest()` अब `held: true`, रुका `version`/`latestVersion` और `heldMessage` देते हैं। `available` `false` रहता है, इसलिए डाउनलोड नहीं होता; ऐप चाहें तो उपयोगकर्ता को संदेश दिखाए। वेब, Android, iOS तीनों में। जो सर्वर यह फ़ील्ड नहीं भेजते, वे अप्रभावित हैं।

## [4.1.2] - 2026-10-26

### बदलाव

- पैकेज अब Native Update License में प्रकाशित है (`LICENSE`): Native Update खाते या दस्तावेज़ित अपडेट अनुबंध वाले अपने सर्वर के साथ बने ऐप में मुफ़्त इंस्टॉल और उपयोग, पर अकेले पैकेज का पुनर्वितरण नहीं। 4.1.2 से पहले प्रकाशित संस्करण अपने समय के MIT लाइसेंस पर रहते हैं। Native Update होस्टेड सेवा है, open-source प्रोजेक्ट नहीं।
- README और AI guide अब स्वयं चलाए जा सकने वाले Laravel बैकेंड का दावा नहीं करते। समर्थित विकल्प होस्टेड सेवा या आपका अनुबंध लागू करने वाला सर्वर हैं। कोड/API बदलाव नहीं।

## [4.1.1] - 2026-10-21

### बदलाव

- Capacitor 8, CLI, बिल्ड, lint और test निर्भरताएँ सार्वजनिक प्लगइन API बदले बिना नई हुईं। TypeScript fleet-safe 6.0 पर रहा।
- CLI की Chalk और Express निर्भरताएँ नई हुईं; candidate tarball से ESM, CommonJS प्रवेश बिंदु और इंस्टॉल CLI help पथ जाँचे गए।

## [4.1.0] - 2026-09-05

### सुधार

- स्थानीय हस्ताक्षर वाला बंडल अब अपलोड हो सकता है (ISSUE-08)। पहले `builds.signature` फ़ील्ड, model और `/v1/updates/check` मौजूद थे, पर दोनों अपलोड रास्ते हस्ताक्षर लेते नहीं थे। `bundle sign` की `.sig` सर्वर तक नहीं पहुँचती थी; हर बिल्ड `signature: null` होता और `requireSignature: true` वाला डिवाइस उसे चुपचाप अस्वीकार करता। अब `POST /apps/{app}/builds` डैशबोर्ड और public API दोनों में वैकल्पिक `signature` लेकर सहेजता और जाँच उत्तर में लौटाता है।

### जोड़ा

- `deploy --signature <file>` और साथ की `bundle sign` `.sig` अपने आप पढ़ना जोड़ा गया। `bundle sign` `.sig` में `bundleSha256` रखता है; `deploy` अलग बंडल के चेकसम वाले हस्ताक्षर को अपलोड से पहले मना करता है। सर्वर के पास जाँचने की सार्वजनिक कुंजी नहीं, इसलिए यह सुरक्षा न हो तो बासी `.sig` सभी डिवाइसों पर विफल रिलीज़ बना सकती थी।

### नोट

- कॉलर का दिया हस्ताक्षर सर्वर-साइड हस्ताक्षर से ऊपर रहता है; उसे चुपचाप बदला नहीं जाता। सर्वर की कुंजी से उपभोक्ता का बंडल हस्ताक्षरित करने पर सर्वर पर सब ठीक दिखते हुए भी डिवाइस पर रिलीज़ विफल होगी।
- सर्वर कॉलर के हस्ताक्षर की जाँच नहीं करता, क्योंकि उसके पास वह सार्वजनिक कुंजी नहीं होती। जाँच बाइनरी में शामिल कुंजी के विरुद्ध डिवाइस पर होती है और विफल होने पर अपडेट रुक जाता है।

## [4.0.2] - 2026-08-06

### सुधार

- डिवाइस के मौजूदा बंडल के बराबर या पुराने semantic version वाला active बंडल अपडेट जाँच में नहीं दिखता। सार्वजनिक TypeScript helper भी यही अतिरिक्त जाँच करता है।
- मूल वेब assets चल रहे हों तो `current()` Android बाइनरी का `versionName` देता है। नया store build गलती से `1.0.0` मानकर पुराने संस्करण पर नहीं जाता।

### बैकेंड डिप्लॉय आवश्यक

- अपडेट-जाँच का downgrade guard डिप्लॉय करें और `/api/version` से `2026.08.06.2` की पुष्टि करें।

## [4.0.1] - 2026-08-05

### सुधार

- प्रकाशित tarball से nested Yarn install state हटाई गई; `bin` और repository metadata स्पष्ट किए गए। 4.0.0 से runtime code नहीं बदला।

## [4.0.0] - 2026-08-05

### जोड़ा

- **वास्तविक delta वितरण।** आधिकारिक बैकेंड पिछले तीन संगत active builds से नियतात्मक `NUDELTA/1` copy/literal patches बनाता है। लक्ष्य archive के 85% से छोटे patches ही रखता है और मौजूदा update-check उत्तर में बताता है। Web, Android और iOS patch checksum, स्रोत checksum, operation bounds, लक्ष्य आकार और अंतिम लक्ष्य checksum जाँचते हैं; किसी भी विफलता पर पूरे हस्ताक्षरित बंडल पर लौटते हैं।
- Plugin, website, Laravel backend, Android, iOS, CLI, examples, dependency audit, publish artifact और source-map नीति के GitHub Actions gates।
- TypeScript delta tests और Laravel reconstruction तथा signed-download tests। बैकेंड में 426 सफल tests (1,253 assertions), साथ में 83 Android plugin tests।

### बदलाव

- पूरे monorepo में Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, compile/target SDK 36, Gradle 8.14.5 और वर्तमान समर्थित निर्भरताएँ आवश्यक।
- Wire format और सभी verifiers को बैकेंड signer के अनुरूप `RSA-SHA256` (SHA-256 के साथ RSASSA-PKCS1-v1_5) पर मानकीकृत किया गया। गलत RSA-PSS/ECDSA fallback दावे हटे।
- Initialization के बाद configuration अपरिवर्तनीय है। `setUpdateUrl()` deprecated no-op है; locked settings बदलने के लिए `reset()` के बाद नया `initialize()`/`configure()` करें।
- Android की संवेदनशील configuration अब पुराने EncryptedSharedPreferences की जगह non-exportable Android Keystore AES-256-GCM कुंजी में है। iOS Keychain entries केवल डिवाइस पर रहती हैं।
- वापस पढ़े जा सकने वाले API/access-token secrets के reveal endpoints केवल POST, rate-limited और audited हैं तथा `no-store` headers देते हैं। Keystore बदलते समय ZIP संरचना जाँची जाती है और पुराना निजी object मिटाने से पहले नया अपलोड होता है।

### सुधार

- Native bridge के return/argument आकार में असंगति, छूटे iOS bridge methods, दो बार resolve होने वाले initialization calls, काम न करने वाले background helper instances, नकली worker responses, download cancellation tracking, boot-time signed-ZIP deletion और असंगत HTTPS/host/path checks सुधरे।
- PayPal subscription plan बदलना अब vendor समर्थित revise operation का उपयोग करता है।
- प्रकाशित examples और marketing snippets अब वास्तविक package नाम, v4 configuration, signed manifest fields, delta-aware download helper और Capacitor 8 APIs दिखाते हैं।

### बैकेंड डिप्लॉय आवश्यक

- `2026_08_05_000001_create_delta_patches_table.php` लागू करें, Laravel caches फिर बनाएँ, OPcache के लिए ज़रूरत हो तो PHP-FPM पुनः चालू करें और `/api/version` में `2026.08.05.1` जाँचें।

## [3.4.2] - 2026-07-25

### सुधार

- 🔴 **हर उपभोक्ता का Android release build विफल था।** `android/build.gradle` में `getDefaultProguardFile('proguard-android.txt')` था। वर्तमान Android Gradle Plugin इस फ़ाइल का `-dontoptimize` होने के कारण कड़ा विरोध करता है। यह call configuration समय पर होता है, इसलिए `minifyEnabled false` होने पर भी `:native-update` के मूल्यांकन में `./gradlew :app:processReleaseManifest` और `bundleRelease` विफल होते थे। अब अन्य Capacitor plugins की तरह `proguard-android-optimize.txt` है। स्थानीय Yarn `patch:` लगाने वाले उपभोक्ता उसे हटा सकते हैं।

### बदलाव

- README को आधिकारिक package ढाँचे में लिखा और `Readme.md` से `README.md` किया। पहले 24 sections में heading anchors और contents सूची नहीं थीं; आंतरिक `## Current State` audit block और `./LICENSE`, `./CONTRIBUTING.md`, `./docs/deployment/…` जैसे relative links npm पर टूटते थे। Limitations, Changelog और Keywords sections जोड़े; हर link अब absolute और जाँचा हुआ है।
- `funding` जोड़ा; `description` README के एक-पंक्ति वादे के अनुसार छोटा किया।
- **`.npmignore` हटाया।** वह `files` allowlist के साथ था, जो प्रभावी रहती है; उसमें `CHANGELOG.md` भी था जिसे `files` भेजता है। हटाने से पहले दोनों तरह pack करके समान 136 files मिलने की पुष्टि की गई।

## [3.4.1] - 2026-07-25

### सुधार

- 🔴 **`require('native-update')` खाली object देता था।** हर CommonJS उपभोक्ता को बिना error `{}` मिलता, जबकि ESM को 28 exports। `package.json` का `"type": "module"` सभी `.js` files को ESM मानता है, लेकिन CommonJS artifact `dist/plugin.cjs.js` था। इस `.js` के कारण असल CommonJS output (`exports.X = …`) ES module की तरह लोड होकर named exports नहीं देता था। अब artifact `dist/plugin.cjs` है; `main` और `exports["."].require` भी उसी पर हैं। एक ही directory में समान bytes की जाँच में `.cjs` ने 28 और `.cjs.js` ने 0 exports दिए। `dist/plugin.esm.js` ESM ही है।
- **`repository` दस्तावेज़ वेबसाइट की ओर था**, git remote की ओर नहीं; `npm repo` और registry का Repository link source तक नहीं पहुँचते थे। अब स्पष्ट `"type": "git"` के साथ `git+https://github.com/aoneahsan/native-update.git` है।
- **`cli/CLAUDE.md` और `cli/AGENTS.md` tarball में जा रहे थे।** `files` में `"cli/"` होने से ये आंतरिक निर्देश भी शामिल हो गए। `!**/CLAUDE.md` और `!**/AGENTS.md` से निकाले; 138 की जगह 136 files, सभी वास्तविक artifacts बरकरार।

ESM उपभोक्ताओं का runtime व्यवहार नहीं बदला।

## [3.4.0] - 2026-07-23

### जोड़ा

- **Public Management API पर पूरा app lifecycle।** `/api/public/v1` अब builds के साथ **apps** बनाता, बदलता और मिटाता है; app की **API keys** सूचीबद्ध, बनाता, rotate, reveal, restrict, revoke, deprecate और delete करता है। Secret केवल create/rotate/reveal पर दिखता है। **Signing key** की सार्वजनिक कुंजी और fingerprint दिखती है, और कुंजी create तथा rotate की जा सकती है; private key सर्वर से बाहर नहीं जाती। अधिकतम 10 MB का निजी **keystore backup** `.zip` अपलोड और डाउनलोड होता है; वह private visibility में रहता है और केवल API से stream होता है, public URL से नहीं। CI या agent अब dashboard के बिना app शुरू से चला सकता है। Machine-readable spec <https://docs.nativeupdate.com/openapi/public-api.json> v1.1.0 है; `/raw/manifest.json` में indexed `/raw/*.md` Markdown mirror से frontmatter हटा है।
- **`all_apps` token scope।** Access token अब आपकी मौजूदा और भविष्य की **सभी apps** कवर कर सकता है, केवल चुनी हुई सूची नहीं। विशिष्ट apps के token से नई app बनाने पर वह अपने आप उसमें जुड़ती है। `GET /token` में `all_apps` आता है।
- **दो नई opt-in delete permissions।** `builds.delete` के साथ `apps.delete` और `keys.delete`, दोनों आरंभ में बंद। अनुमति बिना app/key मिटाने पर `403 TOKEN_PERMISSION_DENIED` आता है। Access tokens स्वयं केवल dashboard में बनते/बदलते/मिटते हैं।
- **Build controls:** अपलोड और edit में `mandatory`; upload job पूरा होने से पहले build को `active` करने से रोकने वाला `BUILD_NOT_READY`; `enabled` से rollout pause/resume, साथ में प्रतिशत (`0` रोकता है)।
- पूरे क्षेत्र के नए CLI commands: `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate`, और `apps keystore upload|info|download|delete`। `deploy` की तरह `NATIVE_UPDATE_TOKEN` से authentication।

### बैकेंड

- बैकेंड deploy आवश्यक: app CRUD, API-key प्रबंधन, signing keys और keystore backup के public-plane controllers/routes; keystore backup और `all_apps` token flag की migrations; नई `apps.delete` और `keys.delete` permissions के लिए seeder फिर चलाएँ। 423 PHPUnit tests सफल।

## [3.3.1] - 2026-07-16

### बदलाव

- README में 3.3.0 में जोड़े public management API और `deploy`/release-control CLI commands दर्ज हैं। CI और agent उपयोगकर्ता npm पर आते हैं, इसलिए package का मुख्य पृष्ठ इन्हें बताता है।

### सुधार

- Dashboard access-token form में block `<Badge>` को `<p>` के भीतर रखा गया था; browser paragraph अपने आप बंद करके गलत DOM बनाता था। पृष्ठ चलाकर पकड़ा गया; type-check, lint और build इसे नहीं पकड़ पाए।

## [3.3.0] - 2026-07-16

### जोड़ा

- **Public Management API:** dashboard के काम—apps सूची, bundle अपलोड, publish, channel promotion, rollout adjustment और deletion—अब CI, scripts और agents के लिए `https://api.nativeupdate.com/api/public/v1` पर HTTP API में हैं। Spec: <https://docs.nativeupdate.com/openapi/public-api.json>।
- **Access tokens:** dashboard के **Access Tokens** में बनने वाला नया user-level credential (`nu_pat_…`):
  - **App-scoped।** Token किन apps को संभाले, चुनें। Scope से बाहर 404 मिलता है, 403 नहीं, ताकि दूसरे लोगों की apps खोजी न जा सकें।
  - **अलग permissions।** हर token में read, upload, publish, promote और rollout का निहित `manage` है। `builds.delete` opt-in है और आरंभ में बंद; लीक हुआ CI token रिलीज़ भेज सकता है, इतिहास नहीं मिटा सकता।
  - **फिर पढ़े जा सकने वाले।** Dashboard में token कभी भी copy या rotate करें; पुराना secret तुरंत बंद। App API keys जैसा व्यवहार।
  - ये app API keys (`nu_app_…`) से अलग हैं, जिनसे app का plugin authenticate होता है। दोनों अदला-बदली नहीं हो सकते। Public plane जानबूझकर CORS headers नहीं भेजता; बिना origin restriction वाला access token CI secret में रखें, browser में नहीं।
- **Job के साथ queued uploads।** `POST /apps/{app}/builds` **202** और `{job_id, status_url}` देता है: स्वीकार हुआ, live नहीं। डिवाइस केवल `active` builds लेते हैं; `GET /jobs/{jobId}` में `completed` आने तक रिलीज़ अदृश्य रहती है। विफल होने पर job `error` बताता है, build live नहीं होता और मालिक को ईमेल जाता है।
- **नए CLI commands**, बिना नई निर्भरता:
  - `native-update deploy <webDirOrZip> --app <app> [--wait]` ज़रूरत पर directory को ZIP करता, अपलोड करता है। `--wait` के साथ रिलीज़ live होने तक रुकता है; विफलता पर non-zero exit देकर pipeline भी विफल करता है।
  - `native-update token info` · `apps list` · `builds list|promote|rollout|status|delete` · `jobs status`।
  - Authentication के लिए `NATIVE_UPDATE_TOKEN` बेहतर है (`--token` shell history और CI logs में खुलता है); अपने बैकेंड के लिए `NATIVE_UPDATE_SERVER`।

### बदलाव

- Bundle अपलोड का काम—duplicate/monotonic version guards, sync/queued storage paths, zero-copy promotion—साझे `BuildUploadService` में गया ताकि dashboard और public API अलग न हों। Dashboard व्यवहार नहीं बदला।

### बैकेंड

- Deploy आवश्यक: दो migrations (`access_tokens` + `access_token_app`, `api_jobs`) और नई `access-tokens.manage` permission के लिए `RolesPermissionsSeeder` फिर चलाएँ।

## [3.2.0] - 2026-07-14

### जोड़ा

- **API-key client restrictions:** `nu_app_…` कुंजी सीधे app में रखें; अपना proxy आवश्यक नहीं। Dashboard में Apps → API Keys → Restrictions से हर कुंजी को client से बाँधें:
  - **Web:** ठीक `https://app.example.com` origin या `https://*.example.com` wildcard; browser के `Origin` header से लागू। Public update API (`/v1/updates/check`, analytics, signed download) browser से सीधे बुलाया जा सकता है। उस plane में CORS खुला है; रोक per-key जाँच करती है, CORS नहीं।
  - **Android:** package name तथा signing certificate SHA-256/SHA-1 से अनुमत apps।
  - **iOS:** bundle identifier से अनुमत apps।
  - बिना restriction वाली कुंजी पहले की तरह कहीं भी चलती है। Restriction पूरा न करने वाले client को `403 API_KEY_RESTRICTED` मिलता है; उत्तर allowlist नहीं खोलता।
- **`LiveUpdate.getAppIdentity()`** client पहचान देता है: Android में applicationId और signing-cert SHA-256/SHA-1, iOS में bundle ID, web में `{ platform: 'web' }`। अपनी update-check fetch में `X-Android-*`/`X-Ios-*` headers जोड़ने के लिए इसका उपयोग करें। Plugin की native update-check इन्हें अपने आप जोड़ती है।

### नोट

- Android/iOS restrictions के लिए app **native-update ≥ 3.2.0** से बना हो; पुराने builds identity headers नहीं भेजते और रोके जाएँगे। Web restrictions किसी भी संस्करण पर चलते हैं।
- Native identity headers **client-attested** हैं, Google API-key app restrictions की तरह। वे cross-site/आम पुनः उपयोग और quota दुरुपयोग रोकते हैं; हाथ से headers दोहराने वाले दृढ़ हमलावर को नहीं। केवल web Origin जाँच browser लागू करता है।

## [3.1.5] - 2026-07-14

### बदलाव

- npm का `repository` link private source repo की जगह सार्वजनिक दस्तावेज़ साइट `https://docs.nativeupdate.com` पर गया; पहले npm पृष्ठ के सार्वजनिक उपयोगकर्ता को 404 मिलता था। केवल metadata बदला; plugin code, API और runtime नहीं।

## [3.1.4] - 2026-07-14

### सुधार

- **CLI `bundle create --version <v>` अब चलता है।** Root `-V, --version` विकल्प लंबा `--version` निगल लेता था, क्योंकि commander default रूप से program options को पंक्ति में कहीं भी पकड़ता है। `native-update bundle create ./dist --version 1.2.0` बंडल बनाने के बजाय CLI version दिखाता था। Program और सभी parent commands अब `enablePositionalOptions()` उपयोग करते हैं; subcommand के बाद का flag leaf तक जाता है। छोटा `-v` और root `native-update --version` वैसे ही हैं।
- **CLI `bundle create` का `archiver` import crash सुधरा।** `archiver` v8 ESM में केवल named exports हैं; पुराना `import archiver from 'archiver'` load पर विफल था। v8 के `import { ZipArchive }` और `new ZipArchive({ zlib: { level: 9 } })` अपनाए; `.pipe()`/`.directory()`/`.finalize()` क्रम वही है।

## [3.1.3] - 2026-07-14

### सुधार

- **[CRITICAL] Android/iOS native update checks अब वास्तविक wire contract बोलती हैं।** पहले दोनों `{serverUrl}/check` मृत path को बिना auth headers बुलाते थे; hosted backend पर डिवाइस के `sync()`, `getLatest()` और background checks हमेशा चुपचाप “up to date” कहते थे। अब `GET {serverUrl}/v1/updates/check?channel=…` पर `X-API-Key`, `X-Device-ID` (नई, स्थायी प्रति-install UUID), `X-Current-Version` (active bundle; Android पहले `1.0.0` स्थिर भेजता था), `X-Platform`, `X-App-Version` (binary version) भेजते हैं। v3 उत्तर के `version`/`downloadUrl`/`checksum`/`signature`/`size`/`mandatory`/`releaseNotes` पढ़ते हैं।
- **Flat `initialize(PluginInitConfig)` अब native layers भी configure करता है।** Native `configure`/`initialize` केवल `{ config: {...} }` स्वीकारते थे; flat रूप में serverUrl/apiKey Android/iOS तक नहीं पहुँचते थे। अब nested `UpdateConfig` समेत दोनों रूप स्वीकारकर एक रूप में बदले जाते हैं।
- **`configure({ liveUpdate })` में API key पहुँच सकती है:** नया `LiveUpdateConfig.apiKey` config manager और native layers तक जाता है।
- **Web `getLatest()` लागू:** पहले स्थिर `{available:false}` देता था; अब साझा `/v1/updates/check` उपयोग करता है।
- **`@capacitor/filesystem` और `@capacitor/preferences` peerDependencies घोषित:** web path इन्हें static import करता था, पर ये केवल devDependencies थे; उपभोक्ताओं को install चेतावनी बिना runtime module-resolution error मिलता था।
- Legacy key पर `INVALID_API_KEY_FORMAT` अब dashboard में `nu_app_…` कुंजी बनाने को कहता है।

### जोड़ा

- **Dashboard API-key प्रबंधन:** app पर अधिकतम 3 active keys बनाएँ, rotate करें (secret वहीं बदलता, पुराना तुरंत बंद), delete करें और कभी भी copy/reveal करें। Keys lookup hash के साथ at-rest encrypted हैं। पहले बनी keys reveal नहीं, केवल rotate हो सकती हैं। DB audit trail से per-app limits: create 1/घंटा, हर key rotate 1/घंटा, हर action के लिए 10/30 दिन और 20/180 दिन; retry समय के साथ 429। ConfigPage वास्तविक bundle ID, API key और आधिकारिक backend URL के copy-paste snippets देता है।

### बदलाव

- आधिकारिक `serverUrl` हर जगह `https://api.nativeupdate.com/api` है; plugin `/v1/updates/check` जोड़ता है। Website AI docs का गलत `…/api/updates` और MIGRATION.md का पुराना `api.nativeupdate.com` सुधरा।
- **node-express example वास्तविक contract लागू करता है:** `X-API-Key` auth, सही field names, upload पर SHA-256 checksums और semver comparison। पहले काल्पनिक पुराना आकार था।
- **आधिकारिक दस्तावेज़ [docs.nativeupdate.com](https://docs.nativeupdate.com) पर गए।** GitHub Pages का Docusaurus हर push पर CI से deploy होता है। README और package links वहीं जाते हैं; पुराने `nativeupdate.com/docs/*` URL संबंधित पृष्ठ पर 301 देते हैं।
- **npm tarball छोटा हुआ।** `files[]` पूरे `docs/` की जगह चुने हुए `docs/CHANGELOG.md`, `docs/MIGRATION.md`, `docs/server-requirements.md`, `docs/KNOWN_LIMITATIONS.md` भेजता है: 321 की जगह 134 files; आंतरिक योजना npm पर नहीं जाती।
- **दोहराए docs एक जगह आए और सुधरे।** Repo के quick start, feature, api/, getting-started/, guides/ और examples guides हटे; docs site मुख्य स्रोत है। रखे गए docs में वास्तविक nested `configure` config, `SyncResult.status`, `canRequestReview().canRequest`, event names, `/v1/updates/check` और backend host सुधरे।
- **react-capacitor example** के `capacitor.config.ts` से निष्क्रिय keys और पुराना `analytics: { provider: 'firebase' }` हटे; Firebase SDK से v3.0.0 में हटा था।

## [3.1.2] - 2026-07-14

### सुधार

- **npm README सही किया।** गलत “yarn workspace / workspace:*” और “Firebase backend समेत 3 examples” हटे (दो example apps, `portal:` protocol)। पुराना “What You Need to Build” हिस्सा वास्तविक “What Ships in This Package” से बदला; `startImmediateUpdate` की जगह `performImmediateUpdate`, live-update example में वास्तविक `SyncResult.status` + `getLatest()`, Capacitor 8.x और `api.nativeupdate.com` सुधरे।
- **AI-INTEGRATION-GUIDE.md वास्तविक API के अनुरूप है:** `configure()` में nested `UpdateConfig`, `SyncResult.status` enum, `download({url, version, checksum})`, `canRequestReview().canRequest`, सही events और `/v1/updates/check` (काल्पनिक `GET /api/check` नहीं)। अस्तित्वहीन `bundle upload` command और पुराने `play:core` Gradle निर्देश हटे; plugin में Play App Update और Play Review पहले से हैं।
- **Website docs viewer अब SPA shell को Markdown नहीं दिखाता।** Hosting rewrite missing file पर `200 text/html` देता था। Viewer HTML उत्तर अस्वीकार कर वास्तविक फ़ाइल पर जाता है; `/docs/AI-INTEGRATION-GUIDE` दिखता है और “View Raw Markdown” मौजूदा `.md` पर जाता है।

### बदलाव

- **Version का एक स्रोत: root `package.json`।** CLI इसे पहले से पढ़ता है। Website अब build में इसे `__APP_VERSION__`, JSON-LD `softwareVersion`, `humans.txt` और `llms-full.txt` में `{{PKG_VERSION}}` placeholders से रखती है। `cli/package.json` का अपना version हट गया; कहीं स्थिर version नहीं।
- **Website के `package-docs` build पर repo root से sync होते हैं** (`yarn sync:package-docs`, केवल refresh; आंतरिक docs नए सार्वजनिक नहीं होते)। सार्वजनिक प्रति v2.0.0 समय पर अटकी थी।

## [3.1.1] - 2026-07-13

### सुधार

- **Update checks अब एक wire-contract implementation उपयोग करती हैं।** नया `src/core/update-check.ts` `/v1/updates/check` लागू करता है। `plugin.ts`, version manager और background scheduler का live fallback वहीं जाते हैं। पहले के `/check`, `/updates/latest` paths hosted backend पर नहीं थे, इसलिए remote checks सफल नहीं हो सकते थे।

### बदलाव

- **Native app-store version paths extension points के रूप में दर्ज:** Native app-store update module के `/app-version` endpoints custom-backend extension points हैं, hosted-backend routes नहीं। JSDoc/docs बदले, public API नहीं।

## [3.1.0] - 2026-07-02

### जोड़ा

- **`package.json` में `exports` map।** `types`/`import`/`require` conditional exports और `./dist/*`, `./cli/*` wildcard passthrough से पुराने deep imports चलते हैं। पुराने `main`/`module`/`types`/`unpkg` fields रखे।
- **`website/.env.production`:** Production build में production backend URL आता है; dev `.env` localhost रख सकती है।
- **Composite index `builds(app_id, channel, status, created_at)`:** Update-check lookup की sorting कवर कर सर्वाधिक चलने वाली query से filesort हटाता है।

### बदलाव

- **बैकेंड का update-check hot path:** दो per-request DB writes (device activity, analytics event) उत्तर भेजने के बाद `dispatch(...)->afterResponse()` से चलती हैं। Latest-build lookup model-event invalidation के साथ 45 सेकंड cache होता है; प्रति-device rollout bucketing बिना cache है।
- **`analytics:cleanup` अब `analytics_events` भी 5000-row हिस्सों में साफ़ करता है।** पहले केवल device activity हटती थी और events table बिना सीमा बढ़ती थी।
- **Web `validateUpdate()` डाउनलोड किए bundle bytes फिर उपयोग करता है।** `download()` के तुरंत बाद hash जाँच के लिए पुनः डाउनलोड नहीं होता।
- **Landing page animation engine LazyMotion से देर से लोड होता है:** लगभग 44 KB framer-motion प्रथम render के निर्णायक path से हटता है।
- **Firebase Hosting config** repo root में एकत्र हुई; hashed assets को दीर्घकालीन immutable cache और HTML को revalidation मिलता है।
- CORS `supports_credentials` बंद; bearer-token auth को credentialed CORS नहीं चाहिए।

### हटाया

- `website/.env` से Firebase युग की 9 निष्क्रिय keys, `src/web.ts` से 10 commented debug पंक्तियाँ और framework scaffold की 2 test files।

### सुधार

- Docs का पुराना दावा सुधरा: backend Laravel 13 है, 11 नहीं; tests PHPUnit हैं, Pest नहीं; आधिकारिक backend host `api.nativeupdate.com` है।

## [3.0.1] - 2026-05-11

### जोड़ा

- **सार्वजनिक Docusaurus दस्तावेज़ साइट** marketing site के साथ आई। कुल 58 pages: SDK reference 23, CLI reference 9, Backend setup 5, Platform guides 3, Tutorials 2, How-to 6, Concepts 6, Getting Started 2, About और intro। पूरा Diátaxis ढाँचा। Sibling `native-update-docs/` repo से `docs.nativeupdate.com` पर Firebase Hosting। खोज के लिए `robots.txt` में 30+ AI-bot allowlist, `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt`, `sitemap-index.json`, `sitemap.xml`; हर पृष्ठ पर WebSite, SoftwareApplication और Organization के 3 JSON-LD blocks।
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`:** dependency hygiene, authentication, authorization, CORS/CSRF, bundle integrity, file safety, data handling, operational safety, mobile integration, 9 खास attack paths और अंतिम जाँच वाला 10-section DIY security checklist।
- **`docs/PERFORMANCE.md` और `tools/bench/`:** SHA-256 checksum तथा RSA-SHA256 signature hot paths के Vitest microbench scaffold, calibration लक्ष्य और regression जाँच क्रम।
- **CI example-bundle workflow:** `.github/workflows/example-bundle.yml` GitHub Release के साथ `example-apps/react-capacitor` का OTA bundle बनाता, हस्ताक्षरित करता और जोड़ता है; हर सप्ताह drift जाँच भी।
- **Example app capability cards:** `example-apps/react-capacitor/src/App.tsx` अब Live Update के साथ App Update (`getAppUpdateInfo` + `openAppStore`), App Review (`canRequestReview` + `requestReview`) और Background Update (`allowMeteredConnection` + `nextCheckTime` toggle) दिखाता है; हर क्षेत्र का अलग भाग।

### सुधार

- `website/src/pages/ExamplesPage.tsx` से हटाई जा चुकी `example-apps/firebase-backend` directory का तीसरा card हटा। GitHub link 404 था और “Firestore manifests” v3 architecture से टकराता था।

### दस्तावेज़

- Production-readiness audit Batch 9 से `docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`: 3 आगे के काम (पुराना MDX docs mirror, HomePage पर Screenshots/Demo भाग, DocsPage आकार सीमा) और 7 सही पाए गए surfaces।
- `docs/MARKETING_WEBSITE_TRACKER.md` को SUPERSEDED चिह्नित कर नए findings दस्तावेज़ का link दिया।
- `example-apps/react-capacitor/README.md` में React 18 बनाम 19 चुनाव बताया: plugin React version से स्वतंत्र है; example व्यापक पाठक के लिए React 18 पर है।

### बंद

- 2026-05-08 का 10-batch production-readiness audit 2026-05-11 को पूरा हुआ। आधिकारिक tracker `docs/tracking/production-readiness-audit-tracker.json`; 7 दिन cooldown, अगली समीक्षा 2026-05-18।

## 3.0.0 — विकास मसौदा (प्रकाशित नहीं) — 2026-05-04

### हटाया (BREAKING)

- **Firestore backend:** `backendType: 'firestore'` और `firestore: { … }` config हटे। Plugin अब एक backend से HTTP पर बात करता है: hosted Native Update SaaS अथवा `backend/` का Laravel reference। Firestore उपयोग वाली apps `serverUrl` + `apiKey` अपनाएँ; [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md) देखें।
- **`src/firestore/` module:** `FirestoreClient`, `ManifestReader`, `firestore.rules`, `firestore.indexes.json`, schema types और सार्वजनिक `FirestoreConfig` export हटे।
- **`example-apps/firebase-backend/`:** अलग Firebase Cloud Functions example हटा; `/v1/updates/check` HTTP contract का reference अब `example-apps/node-express/` है।

### बदलाव

- Rollout, device-info और update-check types `src/types/rollout.ts` में गए और package root से पुनः export होते हैं। `FirestoreTimestamp` की जगह `RolloutTimestamp` (`number | string | Date`) और `toEpochMs()` helper।
- Website auth service ने Firestore user-profile mirror हटाया। Laravel का `ValidateFirebaseToken` middleware हर authenticated request में verified token claims से user record पहले ही upsert करता था; client mirror अतिरिक्त था।

## [2.0.0] - 2026-04-18

### नेटिव (Android और iOS)

- **Boot पर bundle फिर जाँचना:** हर cold start में active OTA bundle का hash install-time checksum से मिलाया जाता है। Host app ने public key दी हो और bundle में signature हो तो signature भी फिर जाँचा जाता है। अंतर पर पिछले सही bundle को तुरंत बहाल कर `updateStateChanged` में `status: 'ROLLBACK'` भेजता है। Rooted/jailbroken device पर disk tampering का रास्ता बंद होता है।
- **Crash loop पर अपने आप rollback:** bundle सक्रिय होने पर pending-verify होता है। `notifyAppReady()` से पहले हर cold start counter बढ़ाता है; 2 असफल boots पर पिछला bundle लौटता है। App के साफ़ boot की सूचना देने से पहले crash होने वाला bundle पकड़ा जाता है।
- Bundle metadata checksum के साथ signature भी रखता है ताकि boot जाँच manifest या पुनः डाउनलोड के बिना हो।
- **iOS zip-slip और zip-bomb सुरक्षा:** extraction हर archive entry को disk पर लिखने से पहले जाँचती है। Symlinks, absolute paths और destination से बाहर निकलने वाले paths अस्वीकार हैं; कुल uncompressed आकार अधिकतम 500 MB। दुर्भावनापूर्ण bundle sandbox से बाहर नहीं लिख सकता या storage नहीं भर सकता। Android अभी plugin में bundle extract नहीं करता; जोड़ने पर वही जाँच चाहिए।
- **Secure storage अब हमेशा चालू:** Android secrets केवल Keystore-backed `EncryptedSharedPreferences`, iOS केवल Keychain में रखता है। `secureStorage: false` opt-out हटा; देने पर अनदेखा। Web में `initialize()` config को `localStorage` में रखने से पहले `apiKey`, top-level और `liveUpdate.publicKey`, तथा `security.publicKey` हटते हैं। समझौता किए script या पुराने cache से credential नहीं खुलता। Host apps हर `initialize()` में apiKey/publicKey दें।
- **Android background retries सीमित और backoff-aware:** periodic, one-shot और notification-action तीनों enqueue में `setBackoffCriteria(EXPONENTIAL, 30s)` है। Worker प्रति run अधिकतम 5 retries करता है; लगातार विफल server battery नहीं खपा सकता। विफल run लगभग 15 मिनट में अगले scheduled tick पर जाता है।
- **iOS background-task diagnostics:** `BGTaskScheduler.submit` की `.notPermitted`, `.tooManyPendingTaskRequests`, `.unavailable` errors उपयोगी संदेशों में log होती हैं। `.notPermitted` प्रायः host app `Info.plist` में scheduler ID न होने से आती है; पहले चुप failure था। फिर submit करने से पहले pending request रद्द होती है ताकि कुछ iOS versions का “already-scheduled” मामला बचे। Host app अपने `Info.plist` में `BGTaskSchedulerPermittedIdentifiers` के तहत `com.aoneahsan.nativeupdate.background` घोषित करे; framework plist app bundle में नहीं जाता।

### सुरक्षा (BREAKING)

- **Signature verification विफल होने पर रुकती है:** host app `publicKey`, `requireSignature` या `enableSignatureValidation` दे तो गायब signature अब चुपचाप पास होने की जगह error देता है। पहले manifest से signature field हटाकर सभी integrity checks पार हो सकते थे।
- **Checksum verification विफल होने पर रुकती है:** `verifyChecksum(data, '')` error देता है। हर OTA manifest में SHA-256 checksum आवश्यक है; अनुपस्थित मान tampering माना जाता है।
- **Reinstall के पार monotonic version enforcement:** plugin हर channel का अब तक लगाया सर्वोच्च version Preferences में रखता और उससे पुराना bundle मना करता है, active-bundle state मिटने पर भी। Downgrade attack बंद।
- **`setUpdateUrl()` deprecated और runtime पर अनदेखा:** update server URL `initialize()` पर तय होता है। Runtime mutation XSS रास्ता था; compromised WebView अपडेट को दुर्भावनापूर्ण host पर मोड़ सकता था। Server बदलने को `initialize()` फिर बुलाएँ।
- **`UpdateOptions` से `allowDowngrade` हटा:** downgrade debug/recovery काम है, production option नहीं।
- **सार्वजनिक API से `enableEncryption`, `encryptionKey`, `encryptionSalt` हटे:** bundle encryption केवल web path में जुड़ी थी, Android/iOS में कभी लागू नहीं हुई; विकल्प गलत भरोसा देता था। HTTPS पर bundles भेजें और RSA-PSS/ECDSA से हस्ताक्षर करें; plugin की मौजूदा verification integrity की सही विधि है।

### बैकेंड (`native-update/backend`)

- API key checksum तुलना `hash_equals` से timing-safe है; छोटे suffix पर brute-force के समय रिसाव बंद।
- Bundle download में signed URL के अतिरिक्त `build->app_id === authenticated app->id` फिर जाँचा जाता है।
- Device IDs Eloquent mutator से DB में जाने से पहले `APP_KEY` आधारित HMAC-SHA256 hash होते हैं, `analytics_events` और `device_activities` दोनों में; सामान्य DB access से विशिष्ट डिवाइस पहचानना कठिन होता है।
- स्पष्ट rollback flow के बिना build upload वर्तमान channel head से बराबर/पुराने versions मना करता है; गलती या हमले से live downgrade रुकता है।
- Hostinger uptime probes के लिए unauthenticated `GET /api/health` जोड़ा।
- `/api/v1/*` पर middleware की per-key सीमा के ऊपर route-level `throttle:600,15` लगा।
- `.env.example` में production defaults सख़्त: `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, `LOG_CHANNEL=daily`, `DB_CONNECTION=mysql`।
- **Signed bundle URLs के signed payload में checksum और app_id:** `BundleController::download` streaming से पहले दोनों को `Build` row से फिर मिलाता है। बाद में archived किए build का पुराना URL अब bundle देने के बजाय 403 देता है।
- **Signed URL TTL 5 से 30 मिनट**, `NATIVE_UPDATE_DOWNLOAD_TTL_MIN` से बदलने योग्य। धीमे mobile download में 5 मिनट बीच में समाप्त हो जाते थे।
- **Bundle downloads Laravel से stream होते हैं**, storage URL पर redirect नहीं; comment में invariant दर्ज। Auth, rate limit और audit एक ही बिंदु पर रहते हैं।
- **`SigningKey::getPrivateKey()` की decryption प्रति request memoized:** `rotate()`/`revoke()` cache साफ़ करते हैं ताकि लंबे worker में पुरानी कुंजी न रहे।

### अनुकूलन

- **Resume-download सही हुआ:** `resumeDownload()` HTTP 206 Partial Content मिला या नहीं, दर्ज करता है। 206 पर partial prefix जोड़ता, 200 full response पर prefix छोड़ता है। पहले Range न मानने वाले CDN का 200 उत्तर prefix दो बार लिखकर bundle चुपचाप बिगाड़ता था।
- **Download retry में jittered exponential backoff:** `downloadWithRetry` हर अंतराल में ±25% random jitter देता है। CDN समस्या या server restart के बाद कई clients एक साथ लौटकर server पर दबाव नहीं डालते।
- **Auto-cleanup अब default:** सफल bundle apply के बाद 3 bundles (active और 2 हाल के) रखकर शेष मिटते हैं। सभी bundles रखने के लिए `cleanupOldBundles: false` स्पष्ट दें।

### भुगतान (BREAKING)

- **Stripe और Cashier हटे; PayPal (`srmklive/paypal`) आया।** नया `SubscriptionController` PayPal approval URL के साथ `subscribe → activate → cancel / resume / changePlan` देता है। Webhook `/api/webhooks/stripe` से `/api/webhooks/paypal` गया; `PayPalWebhookController` PayPal के `verifyWebHook` API से transmission जाँचता है।
- नई `2026_04_18_000001_add_paypal_provider_to_subscriptions` migration `subscriptions`, `subscription_items` और `users` में provider-neutral `provider`, `provider_subscription_id`, `provider_status`, `provider_plan_id` fields जोड़ती है। Rollback आसान रखने को पुराने `stripe_*` fields एक रिलीज़ nullable रखे।
- `.env.example` में `STRIPE_*` की जगह `PAYPAL_MODE`, `PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_ENTERPRISE`, `PAYPAL_WEBHOOK_ID` हैं।
- `User` model से Cashier `Billable` trait हटा; नई schema पर `activeSubscription()` helper जुड़ा।

### माइग्रेशन

- `UpdateOptions` में `allowDowngrade: true` देने वाली apps पुराने bundles नहीं लगा सकेंगी। Flag हटाएँ; rollback अलग flow है।
- `initialize()`/`configure()` में `enableEncryption`, `encryptionKey`, `encryptionSalt` देने पर वे चुपचाप हटेंगे। Integrity के लिए signature और checksum जाँच उपयोग करें।
- Runtime `setUpdateUrl()` पर deprecation warning आती है, call no-op है। `serverUrl` को `initialize()` में दें।

## [1.4.9] - 2026-03-11

### जोड़ा

- `backendType: 'firestore'` से Firestore आधारित manifest पढ़ना।
- `apiKeys/{apiKey}/manifests/{channel}` से सुरक्षित manifest lookup।
- `website + Firestore + Google Drive` के लिए बिना लागत वाला ठोस backend guide।

### बदलाव

- Website dashboard publish flow Google Drive asset upload और Firestore manifest publish के अनुरूप हुआ।
- Dashboard configuration/docs अब पुराने `/api/updates` path की जगह Firestore सुझाते हैं।
- Package config types production app integration के लिए Firestore config दिखाते हैं।

### सुधार

- Manifest अब सुरक्षित और compatibility Firestore paths, दोनों पर पूरा आकार लिखता है।
- Google Drive asset uploads ZIP bundles और बने manifest की सही filenames रखते हैं।

## [1.4.5] - 2026-02-25

### बदलाव

- सभी निर्भरताएँ नवीन संस्करणों पर की गईं।
- पूरा verification suite सफल: 81 tests, lint में 0 warnings।
- Android Gradle `assembleDebug` सफल; website और Firebase Functions builds भी जाँचे गए।
- रिलीज़ तैयारी की पुष्टि।

### रखरखाव

- Package versions: Capacitor 8.x, TypeScript 5.9.3, Vitest 4.0.18, ESLint 9.39.2।
- Node.js न्यूनतम >=24.13.0।

## [1.0.7] - 2025-08-15

### सुधार

- **गंभीर Android build समस्याएँ:**
  - Google Play app-update library dependency को variable की जगह स्पष्ट 2.1.0 किया।
  - Gradle plugin में `kotlinVersion` स्पष्ट रखने से resolution समस्या हटी।
  - Google Play Services की सभी निर्भरताओं के versions स्पष्ट किए ताकि resolution errors न हों।
  - बेहतर variable प्रबंधन के लिए `variables.gradle` जोड़ा।
  - उपभोक्ता को हाथ से सुधार न करना पड़े।

### बदलाव

- Package version 1.0.7 किया; Android `build.gradle` की महत्वपूर्ण निर्भरताओं के versions स्पष्ट रखे।

## [1.0.6] - 2025-08-15

### सुधार

- **Android build समस्याएँ:**
  - Google Play app-update library का अस्तित्वहीन 18.2.0 बदलकर सही 2.1.0 किया।
  - `buildscript` के `ext` में `kotlinVersion` परिभाषित कर `MissingPropertyException` हटाया।
  - छूटी Kotlin stdlib dependency जोड़ी।
  - Variable scope सही रहे, इसलिए `build.gradle` की संरचना बदली।

### दस्तावेज़ सुधार

- API method references, signatures और parameters को TypeScript definitions से मिलाया।
- Event names को चार परिभाषित events से मिलाया: `downloadProgress`, `updateStateChanged`, `backgroundUpdateProgress`, `backgroundUpdateNotification`।
- अस्तित्वहीन methods के उल्लेख और टूटे links हटाए।

### Android configuration

- `kotlinVersion`: 1.9.22 (स्थिर)।
- `playAppUpdateVersion`: 2.1.0 (सही Google Play version)।
- `playReviewVersion`: 2.0.1।
- सभी dependencies उचित version variables उपयोग करती हैं।

## [1.4.0] - 2026-01-19

### जोड़ा

- Strict typing वाला पूरा TypeScript implementation; modular core plugin architecture।
- व्यापक error handling और security validation framework।
- Bundle management और retry logic वाला download manager।
- Version और configuration managers।
- कई log levels वाला logging system और cache management।
- Background update support और plugin initialization system।

### बदलाव

- Class-based से functional architecture; types और interfaces बेहतर।
- Input validation से सुरक्षा और error messages/codes बेहतर।

### सुधार

- Circular dependencies और TypeScript compilation errors हटे।
- `tsconfig` में test files ठीक से बाहर कीं; `console.log` की जगह Logger।

## 0.0.2 — विकास मसौदा (प्रकाशित नहीं)

### जोड़ा

- सभी सुविधाओं के व्यापक दस्तावेज़ और bundle signing/security utilities।
- GitHub Actions CI/CD pipeline और example update server implementation।
- TypeScript strict mode और ESLint v9 flat config support।

### सुधार

- Update प्रक्रिया की security vulnerabilities, TypeScript compilation errors और path traversal रोकथाम सुधरी।

### सुरक्षा

- सभी update downloads के लिए HTTPS अनिवार्य; RSA signature verification, checksum validation और certificate pinning support जोड़ा।

## 0.0.1 — विकास मसौदा (प्रकाशित नहीं)

### जोड़ा

- Capacitor Native Update plugin की आरंभिक रिलीज़।
- **Live/OTA updates:** bundle download और प्रबंधन; immediate, background और manual रणनीतियाँ; delta updates; विफल updates पर automatic rollback; production, staging और development channels; end-to-end encryption तथा signature verification; SHA-256/512 checksum से bundle integrity जाँच।
- **Native app updates:** app-store version जाँच; Android में immediate और flexible flows; सीधे store खोलना; version comparison और update priority।
- **App Review:** native APIs के in-app prompts; configurable conditions के साथ समझदार trigger; platform quota का सम्मान करने वाली rate limit।
- **सुरक्षा:** default HTTPS, certificate pinning, public-key signature verification, input validation/sanitization, platform keystores में सुरक्षित storage।
- **Platforms:** Swift वाला iOS, Kotlin वाला Android और Web fallback।
- व्यापक TypeScript definitions और सभी सुविधाएँ दिखाने वाली example app।
- विस्तृत दस्तावेज़: API reference, security guidelines, migration guide और feature overview।

### सुरक्षा

- सभी updates पर default HTTPS; हर bundle download पर checksum आवश्यक; path traversal रोकथाम और संवेदनशील configuration का सुरक्षित storage।

### ज्ञात समस्याएँ

- ESLint config को v9 अनुकूलन चाहिए।
- Certificate pinning के लिए certificate configuration हाथ से करनी होती है।
- Delta updates के लिए server-side implementation चाहिए।
