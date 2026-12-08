---
sidebar_position: 1
title: Background Update — परिचय
description: Capacitor ऐप बंद होने पर भी Background Update API निर्धारित उपलब्धता जाँच चलाता है और अपडेट मिलने पर वैकल्पिक सूचना दिखा सकता है।
keywords: [native-update background update, capacitor background updates, WorkManager, BGTaskScheduler, silent updates, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — परिचय

**`native-update` का Background Update API, Capacitor ऐप के पृष्ठभूमि में या बंद होने पर भी उपलब्धता जाँच चलाता है। इसके लिए Android `WorkManager` और iOS `BGTaskScheduler` इस्तेमाल होते हैं; अपडेट मिलने पर वैकल्पिक सूचना भी दी जा सकती है।** यह [Live Update](../live-update/overview.md) और [App Update](../app-update/overview.md) को निर्धारित काम में जोड़ता है, जिस पर नेटवर्क, बैटरी और OS की सीमाएँ लागू होती हैं।

यह पृष्ठ अवधारणा समझाता है। पूरा संदर्भ इन पृष्ठों पर है:

- [विधियाँ](./methods.md) — TypeScript हस्ताक्षर सहित सभी 8 विधियाँ
- [कॉन्फ़िगरेशन](./config.md) — `BackgroundUpdateConfig` और `NotificationPreferences` के हर फ़ील्ड का विवरण
- [इवेंट](./events.md) — `backgroundUpdateProgress` और `backgroundUpdateNotification`

## Background Update कब इस्तेमाल करें {#when-to-use-background-update}

| आपका उद्देश्य | क्या यह उपयुक्त है? | विवरण |
|---|---|---|
| ऐप बंद होने पर भी निर्धारित समय पर अपडेट जाँचना | ✅ हाँ | यही इसका मुख्य उपयोग है। OS पर WorkManager/BGTaskScheduler शेड्यूल सँभालते हैं। |
| ऐप खुलने से पहले Wi-Fi पर अपडेट जाँचना | केवल Android | Android पर `requireWifi: true` रखें; iOS यह सेटिंग लागू नहीं करता। डाउनलोड और लागू करने का काम foreground में करें। |
| अपडेट तैयार होने पर नेटिव सूचना दिखाना | ✅ हाँ | `notificationPreferences` कॉन्फ़िगर करें; Android 13+ पर `POST_NOTIFICATIONS` अनुमति माँगें। |
| हर 30 सेकंड में जाँच चलाना | ❌ नहीं | दोनों OS पृष्ठभूमि काम समेटते हैं। Android पर प्रभावी न्यूनतम अंतराल लगभग 15 मिनट और iOS पर कई घंटे हो सकता है; फैसला OS करता है। |
| किसी तय समय तक अपडेट पहुँचने की गारंटी | ❌ नहीं | पृष्ठभूमि शेड्यूल प्रयास के आधार पर चलता है। बैकअप के लिए ऐप खुलने पर [`checkForUpdate()`](../live-update/methods.md#checkforupdate) चलाएँ। |

## प्लेटफ़ॉर्म व्यवहार {#platform-behaviour-matrix}

| पहलू | Android | iOS | Web |
|---|---|---|---|
| मूल व्यवस्था | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | निर्यात किए वेब प्लगइन में scheduler नहीं; `scheduleBackgroundCheck()` अस्वीकार होता है |
| प्रभावी न्यूनतम अंतराल | 15 मिनट | OS तय करता है; कोई निश्चित अंतराल नहीं | निर्धारित जाँच समर्थित नहीं |
| Wi-Fi शर्त | `requireWifi: true` पर `NetworkType.UNMETERED` | मौजूदा scheduler `requireWifi` लागू नहीं करता | मीटर वाली कनेक्टिविटी भरोसे से पता नहीं चलती |
| बैटरी शर्त | `requiresBatteryNotLow` | OS अपने अनुकूल समय में ही काम चलाता है | लागू नहीं |
| ऐप को Force stop करने के बाद | नहीं; दोबारा ऐप खुलने तक निर्धारित काम रुकता है | नहीं; force-quit ऐप का काम रोकता है | नहीं |
| सूचना की अनुमति | Android 13+ पर `POST_NOTIFICATIONS` | iOS सूचना अनुमति | निर्धारित सूचनाएँ समर्थित नहीं |

ऊपर दिए समय अनुमानित सीमाएँ हैं, पक्की गारंटी नहीं। डिवाइस पर दबाव होने पर दोनों OS पृष्ठभूमि काम कम चला सकते हैं। `checkInterval` को अनुरोध मानें, वादा नहीं।

## पृष्ठभूमि जाँच क्या करती है {#what-a-background-check-does}

OS निर्धारित काम शुरू करता है, तो SDK इस क्रम से चलता है:

```mermaid
flowchart TD
    A[OS निर्धारित काम शुरू करता है] --> B{नेटवर्क उपलब्ध?}
    B -- नहीं --> Z[छोड़ें और फिर निर्धारित करें]
    B -- हाँ --> C{बैटरी पर्याप्त?}
    C -- नहीं --> Z
    C -- हाँ --> D[updateTypes के अनुसार<br/>अपडेट जाँचें]
    D --> E{अपडेट मिला?}
    E -- नहीं --> F[lastCheckTime बदलें और समाप्त करें]
    E -- हाँ --> G[पृष्ठभूमि परिणाम दें<br/>और सेट होने पर सूचना दिखाएँ]
    G --> H[ऐप तय करता है कि foreground में<br/>कब डाउनलोड और लागू करना है]
```

OS की शर्तें इस तरह काम करती हैं:

- **`requireWifi`** Android पर `NetworkType.UNMETERED` बनता है। मौजूदा iOS scheduler इसे लागू नहीं करता।
- **`minimumBatteryLevel`** कॉन्फ़िगरेशन में स्वीकार होता है, लेकिन मौजूदा नेटिव worker इसे लागू नहीं करते।
- **`respectBatteryOptimization`** अभी Android WorkManager की `requiresBatteryNotLow` शर्त नियंत्रित करता है। `false` करने से यह शर्त हटती है; API बैटरी optimization से छूट की अनुमति नहीं माँगता।

## हर Background Update प्रवाह में क्या चाहिए {#what-every-background-update-flow-needs}

1. ऐप शुरू होने पर **`enableBackgroundUpdates()` कॉल करें**। SDK कॉन्फ़िगरेशन सहेजता है; हर `appId` के लिए एक बार कॉल पर्याप्त है।
2. **समय की यथार्थ अपेक्षा रखें।** `checkInterval` मिलीसेकंड में है। `900_000` (15 मिनट) पर भी Android बाद में और iOS कई घंटे बाद चला सकता है।
3. **Foreground में बैकअप जाँच रखें।** ऐप खुलने या फिर सक्रिय होने पर [`checkForUpdate()`](../live-update/methods.md#checkforupdate) चलाएँ, फिर उचित समय पर स्पष्ट रूप से डाउनलोड और लागू करें। इससे वे उपयोगकर्ता भी शामिल होंगे जिनकी पृष्ठभूमि जाँच हाल में नहीं चली।
4. **सूचना अनुमति सँभालें।** नेटिव सूचनाओं पर निर्भर होने से पहले [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) चलाएँ। अनुमति न मिले तो भी ऐप ठीक से काम करे।

## सेटअप का उदाहरण {#sample-wiring}

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## अक्सर पूछे जाने वाले प्रश्न {#frequently-asked-questions}

### पृष्ठभूमि काम वास्तव में कितनी बार चलता है? {#how-often-does-the-background-task-actually-run}

कोई प्लेटफ़ॉर्म निश्चित अंतराल की गारंटी नहीं देता। Android पर Doze, बैटरी, नेटवर्क और ऐप उपयोग के कारण WorkManager देर कर सकता है। iOS अनुकूल समय चुनता है और कभी जाँच पूरी तरह छोड़ भी सकता है। `checkInterval` को शेड्यूल का अनुरोध मानें और ऐप खुलने पर फिर जाँचें।

### क्या तुरंत पृष्ठभूमि जाँच चला सकता हूँ? {#can-i-run-an-immediate-background-check}

[`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) से जाँच का अनुरोध करें। Android पर यह एक बार का WorkManager काम कतार में डालकर परिणाम आने से पहले लौटता है। iOS पर कॉल जाँच पूरी होने की प्रतीक्षा करता है। दोनों प्लेटफ़ॉर्म पर तुरंत परिणाम चाहिए, जैसे foreground के “अपडेट जाँचें” बटन से, तो सीधे [`checkForUpdate()`](../live-update/methods.md#checkforupdate) चलाएँ।

### क्या सूचना की अनुमति चाहिए? {#do-i-need-notification-permission}

केवल तब, जब `notificationPreferences` सेट हों और नेटिव सूचना चाहिए। जाँच स्वयं अनुमति के बिना चलती है। Android 13+ पर runtime में `POST_NOTIFICATIONS` माँगें; पुराने Android पर अनुमति इंस्टॉल के समय मिलती है। iOS पर runtime अनुमति हमेशा चाहिए।

### क्या पृष्ठभूमि अपडेट बैटरी खर्च करेंगे? {#will-background-updates-drain-the-battery}

दोनों OS पृष्ठभूमि काम सीमित करते हैं। Android पर `requireWifi` से बिना मीटर वाला नेटवर्क और डिफ़ॉल्ट रूप से कम बैटरी न होने की शर्त लगती है। मौजूदा नेटिव worker केवल उपलब्धता जाँचते हैं; पृष्ठभूमि में बंडल डाउनलोड नहीं करते।

### उपयोगकर्ता ऐप Force quit करे तो क्या होगा? {#what-happens-if-the-user-force-quits-my-app}

iOS पर force-quit के बाद उपयोगकर्ता के ऐप फिर खोलने तक पृष्ठभूमि शेड्यूल रुकता है। Android की **Force stop** कार्रवाई भी ऐप खुलने तक WorkManager के निर्धारित काम रोकती है। हाल के ऐप की सूची से सामान्य रूप से हटाना अलग कार्रवाई है; उससे WorkManager ज़रूरी नहीं रुकता।

### क्या इस काम से अपडेट जाँच के अलावा कुछ और चला सकता हूँ? {#can-i-do-work-other-than-update-checks-in-this-background-task}

इस API से नहीं। प्लगइन का पृष्ठभूमि काम केवल `updateTypes` में दिए अपडेट जाँचता है। सामान्य पृष्ठभूमि काम के लिए Capacitor background प्लगइन (`@capacitor/background-task`, `@capacitor-community/background-fetch` आदि) इस्तेमाल करें और उसके भीतर अपडेट जाँच चलाएँ।

---

<div className="nu-author-card">
Native Update टीम के संदर्भ पृष्ठ। मुख्य स्रोत: प्लगइन रिपॉज़िटरी में <code>src/definitions.ts</code>। कोई अंतर दिखे? <a href="https://nativeupdate.aoneahsan.com/contact">हमें बताएँ</a>।
</div>
