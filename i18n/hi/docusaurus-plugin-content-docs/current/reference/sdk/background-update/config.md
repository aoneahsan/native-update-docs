---
sidebar_position: 3
title: Background Update — कॉन्फ़िगरेशन
description: निर्धारित उपलब्धता जाँच और सूचनाओं के लिए BackgroundUpdateConfig तथा NotificationPreferences का फ़ील्ड-दर-फ़ील्ड संदर्भ।
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — कॉन्फ़िगरेशन

[`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates) को `BackgroundUpdateConfig` दिया जाता है। पृष्ठभूमि जाँच में अपडेट मिलने पर `NotificationPreferences` सूचनाएँ नियंत्रित करता है।

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### पूरा प्रकार {#full-type}

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### फ़ील्ड संदर्भ {#field-reference}

#### `enabled`

अनिवार्य `boolean`; कोई डिफ़ॉल्ट नहीं। मुख्य स्विच। कॉन्फ़िगरेशन दर्ज करके काम बंद रखना हो तो `false` रखें, जैसे कुछ उपयोगकर्ताओं के लिए feature flag से धीरे-धीरे सुविधा चालू करते समय।

#### `checkInterval`

अनिवार्य `number`, मिलीसेकंड में; कोई डिफ़ॉल्ट नहीं। जाँच के बीच माँगा गया अंतराल है। वास्तविक समय OS तय करता है।

| उपयोग | अंतराल |
|---|---|
| अधिक बार जाँच | `3_600_000` (1 घंटा) |
| अधिकतर ऐप | `21_600_000` (6 घंटे) |
| कम बार जाँच | `86_400_000` (24 घंटे) |

Android पर 15 मिनट से कम अंतराल बिना चेतावनी बढ़ाया जाता है (WorkManager की न्यूनतम सीमा)। iOS कोई भी अंतराल बढ़ा सकता है।

#### `updateTypes`

अनिवार्य [`BackgroundUpdateType[]`](#backgroundupdatetype); कोई डिफ़ॉल्ट नहीं। पृष्ठभूमि काम में कौन सी सुविधाओं के अपडेट जाँचने हैं। कम से कम एक मान दें।

#### `autoInstall`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। यह कॉन्फ़िगरेशन में मौजूद है, लेकिन मौजूदा Android और iOS background worker केवल अपडेट जाँचते हैं। `true` पर भी Live Update बंडल डाउनलोड या stage नहीं करते। परिणाम मिलने के बाद ऐप को अपने foreground प्रवाह में बंडल डाउनलोड और लागू करना होगा। Android के in-app store अपडेट इस flag से **कभी** अपने आप इंस्टॉल नहीं होते; Play को लागू करने से पहले foreground UI अनुरोध चाहिए।

#### `notificationPreferences`

वैकल्पिक [`NotificationPreferences`](#notificationpreferences); डिफ़ॉल्ट `undefined`, यानी कोई सूचना नहीं। सेट होने पर SDK अपडेट मिलने पर सिस्टम सूचना दिखा सकता है। पृष्ठभूमि जाँच अपडेट डाउनलोड या इंस्टॉल नहीं करती। [नीचे फ़ील्ड देखें](#notificationpreferences)।

#### `respectBatteryOptimization`

वैकल्पिक `boolean`; डिफ़ॉल्ट `true`। केवल Android पर `true` से WorkManager की `requiresBatteryNotLow` शर्त लगती है; `false` से यह शर्त हटती है। काम कब चलेगा, WorkManager ही तय करता है। यह API बैटरी optimization से छूट की अनुमति नहीं माँगता।

#### `allowMeteredConnection`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। प्रकार में फ़ील्ड है, लेकिन मौजूदा Android worker नेटवर्क शर्त `requireWifi` से चुनता है; `allowMeteredConnection` उसे नहीं बदलता। बिना मीटर वाले नेटवर्क पर जाँच के लिए `requireWifi: true` रखें। `requireWifi: false` पर मोबाइल डेटा इस्तेमाल हो सकता है। Worker बंडल डाउनलोड नहीं करता।

#### `minimumBatteryLevel`

वैकल्पिक `number` (0–100); नेटिव कॉन्फ़िगरेशन का डिफ़ॉल्ट `20`। मान स्वीकार होता है, लेकिन मौजूदा Android/iOS worker बैटरी प्रतिशत से तुलना नहीं करते। `respectBatteryOptimization` चालू होने पर Android WorkManager की `requiresBatteryNotLow` शर्त इस्तेमाल करता है।

#### `requireWifi`

वैकल्पिक `boolean`; डिफ़ॉल्ट `false`। Android पर जाँच के लिए बिना मीटर वाला कनेक्शन माँगता है: `true` से `NetworkType.UNMETERED`, `false` से `NetworkType.CONNECTED`। मौजूदा iOS scheduler इसे लागू नहीं करता। यह उपलब्धता जाँच की शर्त है, बंडल डाउनलोड की नहीं।

#### `maxRetries`

वैकल्पिक `number`; डिफ़ॉल्ट `3`। प्रकार इसे स्वीकार करता है, लेकिन मौजूदा नेटिव scheduler इस्तेमाल नहीं करते। Android WorkManager की अपनी निश्चित exponential retry नीति है; iOS BGTaskScheduler के अनुसार फिर शेड्यूल करता है।

#### `retryDelay`

वैकल्पिक `number`, मिलीसेकंड में; नेटिव कॉन्फ़िगरेशन का डिफ़ॉल्ट `5_000` (5 सेकंड)। फ़ील्ड स्वीकार है, पर मौजूदा scheduler इसे इस्तेमाल नहीं करते। इसे बदलने से Android की निश्चित retry नीति या iOS BGTaskScheduler का समय नहीं बदलता।

#### `taskIdentifier`

वैकल्पिक `string`। iOS `com.aoneahsan.nativeupdate.background` और Android अपना निश्चित work नाम इस्तेमाल करता है। मौजूदा SDK में यह फ़ील्ड नेटिव task का नाम नहीं चुनता। Host ऐप के `Info.plist` में `BGTaskSchedulerPermittedIdentifiers` के तहत प्लगइन का निश्चित iOS identifier जोड़ें:

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| सदस्य | भेजा गया मान | व्यवहार |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | पृष्ठभूमि काम केवल `getAppUpdateInfo()` चलाता है। |
| `LIVE_UPDATE` | `'live_update'` | Live Update की उपलब्धता जाँचता है। |
| `BOTH` | `'both'` | दोनों, पहले ऐप अपडेट फिर Live Update। |

Array के रूप में दें। `[BackgroundUpdateType.BOTH]`, `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]` का संक्षिप्त रूप है।

---

## `NotificationPreferences` {#notificationpreferences}

पृष्ठभूमि जाँच में दिखने वाली सिस्टम सूचना को नियंत्रित करता है। इसे `BackgroundUpdateConfig.notificationPreferences` में दें या बाद में [`setNotificationPreferences()`](./methods.md#setnotificationpreferences) से बदलें।

### पूरा प्रकार {#notification-preferences-full-type}

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### फ़ील्ड संदर्भ {#notification-preferences-field-reference}

| फ़ील्ड | प्रकार | डिफ़ॉल्ट | विवरण |
|---|---|---|---|
| `title` | `string` | `'Update available'` | सूचना का शीर्षक; अपने i18n स्तर से अनुवाद करें। |
| `description` | `string` | `'A new version is ready.'` | सूचना का मुख्य पाठ। |
| `iconName` | `string` | प्लेटफ़ॉर्म डिफ़ॉल्ट | केवल Android: drawable संसाधन का नाम (`'ic_notification'`)। iOS ऐप icon लेता है। |
| `soundEnabled` | `boolean` | `false` | आवाज़ बजानी है या नहीं; मीडिया सुन रहे उपयोगकर्ता को बाधा न हो इसलिए डिफ़ॉल्ट बंद। |
| `vibrationEnabled` | `boolean` | `false` | केवल Android: vibration। |
| `showActions` | `boolean` | `true` | “अभी अपडेट करें / बाद में / हटाएँ” कार्रवाई बटन दिखाना। |
| `actionLabels` | `object` | अंग्रेज़ी नाम | हर कार्रवाई का अलग नाम; पूरा स्थानीयकरण करने के लिए तीनों दें। |
| `channelId` | `string` | `'native-update'` | Android notification channel ID; पहली सूचना पर SDK चैनल बनाता है। |
| `channelName` | `string` | `'App updates'` | सिस्टम सेटिंग में दिखने वाला Android channel नाम। |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Android channel महत्व; iOS में सिस्टम डिफ़ॉल्ट लागू है। |

---

## `NotificationPriority` {#notificationpriority}

| सदस्य | भेजा गया मान | Android महत्व | व्यवहार |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | बिना आवाज़, badge नहीं, lock screen पर छिपा। |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | बिना आवाज़, notification shade में badge, अचानक सामने नहीं आता। |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | सामान्य आवाज़ और थोड़ी देर का heads-up। |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Heads-up सूचना, आवाज़ और vibration। |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (सीमित) | Android पर HIGH जैसा ही; Android 8+ में `IMPORTANCE_MAX` हट चुका है। |

iOS channel स्तर की priority नहीं देता; वहाँ उपयोगकर्ता की चुनी सिस्टम-व्यापी सेटिंग लागू होती है।

---

## Production के लिए अनुशंसित कॉन्फ़िगरेशन {#recommended-production-config}

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
कॉन्फ़िगरेशन संदर्भ <strong>2026-05-11</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
