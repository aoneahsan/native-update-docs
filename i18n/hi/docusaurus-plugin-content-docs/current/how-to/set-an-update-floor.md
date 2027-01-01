---
sidebar_position: 4.5
title: "न्यूनतम वर्शन तय करें"
description: "वह सबसे पुराना वर्शन तय करें जिसे ऐप का हर प्लेटफ़ॉर्म अब भी स्वीकार करता है। उससे नीचे ऐप पहले ख़ुद को अपडेट करता है, फिर सूचना दिखाता है, और ब्लॉक मोड में अपडेट होने तक रुक जाता है।"
keywords: [minimum app version, force update capacitor, न्यूनतम वर्शन, अनिवार्य अपडेट स्क्रीन, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# कैसे करें: न्यूनतम वर्शन तय करें

कुछ डिवाइस कभी अपडेट नहीं होते। स्टोर का अपडेट Wi-Fi का इंतज़ार करता रहता है, लाइव अपडेट बार-बार असफल होता है, या कोई स्टोर खोलता ही नहीं। न्यूनतम वर्शन ऐसे ही डिवाइसों के लिए है: वह सबसे पुराना वर्शन जिसे आपके ऐप का हर प्लेटफ़ॉर्म अब भी स्वीकार करता है।

यह आख़िरी परत है। पहले लाइव अपडेट और Play का इन-ऐप अपडेट काम करते हैं; न्यूनतम वर्शन केवल उस डिवाइस पर असर करता है जो इनसे पीछे छूट गया हो। जब तक आप इसे तय नहीं करते, ऐप में कुछ नहीं बदलता।

## न्यूनतम वर्शन से नीचे का डिवाइस क्या करता है

| कब | क्या होता है |
|---|---|
| न्यूनतम वर्शन से नीचे पहली शुरुआत | डिवाइस ख़ुद को अपडेट करता है: Android पर Play का तुरंत अपडेट, और लाइव अपडेट की जाँच। इसके लिए 10 मिनट मिलते हैं; उसके बाद आपका ऐप सूचना दिखाता है। |
| बाद की हर शुरुआत | डिवाइस फिर कोशिश करता है, और सूचना बताती है कि कितनी शुरुआतें बची हैं। |
| उनमें से तीसरी शुरुआत | डिवाइस अपने अपडेट लॉग के साथ आपको एक अटका-डिवाइस रिपोर्ट भेजता है। ब्लॉक मोड में आपका ऐप पूरी स्क्रीन भी दिखाता है, जिसमें एक ही बटन होता है: अभी अपडेट करें। |
| अपडेट होने के बाद | डिवाइस एक रिकवरी संकेत भेजता है, और उसकी रिपोर्ट में “अपडेट हुआ” दिखता है। |

ऐप पर लौटना कभी शुरुआत नहीं गिना जाता। न्यूनतम वर्शन शुरुआत पर और ऐप पर लौटने पर पढ़ा जाता है, केवल डिवाइस के ऑनलाइन होने पर, और टाइमर पर कभी नहीं। ब्राउज़र एक्सटेंशन शुरुआतों के बजाय दिन गिनता है, डिफ़ॉल्ट 7। वेब ऐप कभी न्यूनतम वर्शन से नीचे नहीं होता, क्योंकि वह ख़ुद अपडेट हो जाता है।

## 1. सूचना और ब्लॉक स्क्रीन बनाएँ

फ़ैसला प्लगइन करता है; स्क्रीन आपका ऐप बनाता है। `checkUpdateFloor()` एक नतीजा लौटाता है, और स्क्रीन पर शब्द और रंग आपके ही रहते हैं।

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### डेस्कटॉप ऐप और ब्राउज़र एक्सटेंशन {#desktop-and-extensions}

Tauri ऐप और ब्राउज़र एक्सटेंशन का अपना पैकेज है, [`native-update-client`](https://www.npmjs.com/package/native-update-client)। इसे Capacitor की ज़रूरत नहीं, यह न्यूनतम वर्शन सही समय पर पढ़ता है और बताता है कि क्या दिखाना है।

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

Tauri का सेटअप और सभी विकल्प [पैकेज के README](https://www.npmjs.com/package/native-update-client) में हैं।

## 2. न्यूनतम वर्शन तय करें

डैशबोर्ड में ऐप खोलें, फिर **न्यूनतम वर्शन** → **न्यूनतम वर्शन तय करें** पर जाएँ। न्यूनतम वर्शन लिखें। वर्शन कोड का सुझाव वर्शन के दूसरे अंक से मिलता है, इसलिए `1.16.0` के लिए `16` आता है; आपके कोड अलग तरह से गिने जाते हों तो इसे बदल दें।

शुरुआत **निगरानी और रिपोर्ट** से करें। तब अटका हुआ डिवाइस सूचना दिखाता है और अपना लॉग भेजता है, और कुछ भी ब्लॉक नहीं होता। जब किसी पुराने वर्शन को रोकना ज़रूरी हो, तब **निगरानी और ब्लॉक** चुनें। टर्मिनल या CI से:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. अटके डिवाइस की रिपोर्ट पढ़ें

**अटके डिवाइस** में वे डिवाइस दिखते हैं जो शुरुआतें ख़त्म होने के बाद भी न्यूनतम वर्शन से नीचे हैं। हर रिपोर्ट में डिवाइस की पिछली 50 अपडेट कोशिशें और उनके नतीजे, वर्शन, OS और डिवाइस मॉडल होते हैं। डिवाइस केवल एक अनाम लेबल है: कोई नाम, खाता या जगह नहीं भेजी जाती। हर ऐप के लिए दिन में ज़्यादा से ज़्यादा एक ईमेल आता है।

## ब्लॉक मोड चालू करने से पहले

- पहले नया वर्शन प्रकाशित करें। न्यूनतम वर्शन आपकी सबसे नई रिलीज़ से ऊपर हो, तो वे डिवाइस भी रुक जाते हैं जिनके पास अपडेट करने के लिए कुछ नहीं है।
- ब्लॉक मोड को स्टोर पेज चाहिए, क्योंकि स्क्रीन का इकलौता बटन वही खोलता है। Android पर इसे ख़ाली छोड़ सकते हैं: तब ऐप का Play पेज इस्तेमाल होता है।
- ब्लॉक आपका ऐप लागू करता है, इसलिए यह सहायता का साधन है, सुरक्षा की सीमा नहीं। डेटा की रक्षा करने वाली जाँचें अपने सर्वर पर रखें।

## यह किन ऐप में है

| ऐप | क्या चाहिए |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 या नया |
| Tauri और ब्राउज़र एक्सटेंशन | `native-update-client` 1.0.0 या नया |
| Flutter, React Native और नेटिव iOS | SDK 1.4.0 या नया |
| नेटिव Android | SDK 1.3.0 या नया |
| वेब | कुछ नहीं: वेब ऐप ख़ुद अपडेट होता है |

Capacitor 8 वाले ऐप को यह Capacitor 9 के साथ `native-update` 5 पर जाने से मिलता है।

## संबंधित पेज

- [खराब बंडल वापस लें](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [नेटिव Android](/frameworks/native-android#update-floor) · [नेटिव iOS](/frameworks/native-ios#update-floor)

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
