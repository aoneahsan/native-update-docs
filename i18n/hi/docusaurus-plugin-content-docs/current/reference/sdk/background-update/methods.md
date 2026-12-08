---
sidebar_position: 2
title: Background Update — विधियाँ
description: native-update की सभी 8 Background Update विधियाँ — चालू/बंद, स्थिति, शेड्यूल, तत्काल जाँच तथा सूचना सेटिंग और अनुमति।
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update background methods]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — विधियाँ

Background Update इंटरफ़ेस की हर सार्वजनिक विधि। हस्ताक्षर प्लगइन रिपॉज़िटरी की `src/definitions.ts` से ज्यों के त्यों लिए गए हैं।

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

सभी विधियाँ `Promise<T>` लौटाती हैं। अस्वीकृति सँभालें और error code पढ़ने से पहले उसका आकार देखें; नेटिव bridge और वेब त्रुटियाँ अलग हो सकती हैं। [सुरक्षा — त्रुटि कोड](../security/error-codes.md) देखें।

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

OS scheduler में पृष्ठभूमि काम दर्ज करता है। `config` सहेजता है ताकि अगली बार ऐप खुलने पर दोबारा चालू न करना पड़े। समान कॉन्फ़िगरेशन से दोबारा कॉल का कोई अतिरिक्त असर नहीं; अलग कॉन्फ़िगरेशन पुराना शेड्यूल बदल देता है।

**पैरामीटर:** हर फ़ील्ड के लिए [`BackgroundUpdateConfig`](./config.md) देखें। अमान्य कॉन्फ़िगरेशन नेटिव प्लेटफ़ॉर्म अस्वीकार कर सकता है। WorkManager का नियमित काम सटीक समय पर नहीं चलता और उसका न्यूनतम अंतराल है। छोटे अंतराल के अनुरोध के लिए भी इस API को `SCHEDULE_EXACT_ALARM` नहीं चाहिए।

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip iOS task identifier
मौजूदा iOS प्लगइन `com.aoneahsan.nativeupdate.background` दर्ज करता है। Host ऐप के `BGTaskSchedulerPermittedIdentifiers` में यही निश्चित identifier जोड़ें। `taskIdentifier` कॉन्फ़िगरेशन इसे नहीं बदलता।
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

दर्ज पृष्ठभूमि काम रद्द करता है। फिर चालू करने के लिए पूरा कॉन्फ़िगरेशन देकर `enableBackgroundUpdates(config)` चलाएँ।

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

ऐप की सेटिंग में “पृष्ठभूमि अपडेट रोकें” विकल्प या automated परीक्षण के दौरान इसे इस्तेमाल करें।

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

दर्ज काम की जानकारी लौटाता है: पिछली जाँच, अगला निर्धारित समय, सफलता/विफलता की गिनती और अंतिम त्रुटि। ऐप की सेटिंग में निदान स्क्रीन के लिए उपयोगी। **परिणाम:** [`BackgroundUpdateStatus`](#backgroundupdatestatus)।

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `enabled` | `boolean` | काम अभी दर्ज है या नहीं। |
| `lastCheckTime` | `number?` | परिणाम चाहे जो हो, पिछली जाँच का Unix समय (ms)। |
| `nextCheckTime` | `number?` | अगली *निर्धारित* जाँच का Unix समय (ms); OS पहले या बाद में चला सकता है। |
| `lastUpdateTime` | `number?` | पिछली जाँच का Unix समय (ms) जिसमें अपडेट मिला था; इसका मतलब बंडल लागू होना नहीं है। |
| `currentTaskId` | `string?` | चल रहे काम की OS से मिली ID; केवल काम के दौरान भरी होती है। |
| `isRunning` | `boolean` | जाँच अभी चल रही हो तो `true`। |
| `checkCount` | `number` | पहली बार चालू होने से कुल पृष्ठभूमि जाँच। |
| `failureCount` | `number` | कुल असफल जाँच। |
| `lastError` | `UpdateError?` | हाल की विफलता, यदि हो। |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

बाकी कॉन्फ़िगरेशन फिर दिए बिना पृष्ठभूमि काम का केवल अंतराल बदलता है। उसी कॉन्फ़िगरेशन में नया `checkInterval` देकर `enableBackgroundUpdates()` चलाने के समान है। `interval` मिलीसेकंड में माँगा गया अंतराल है; OS इसे बढ़ा सकता है। नेटिव कार्यान्वयन काम फिर शेड्यूल करते हैं; पहले से enable कॉल आवश्यक नहीं है।

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

तुरंत उपलब्धता जाँच का अनुरोध करता है। Android पर एक बार का WorkManager काम कतार में जाता है और जाँच पूरी होने से पहले Promise पूरा हो जाता है। परिणाम के लिए बाद के worker log या सूचना देखें। iOS पर कॉल जाँच पूरी होने की प्रतीक्षा करता है और परिणाम लौटाता है। Android Promise को पूरी जाँच न मानें।

**परिणाम:** [`BackgroundCheckResult`](#backgroundcheckresult)। **त्रुटियाँ:** `NETWORK_ERROR`, `NOT_CONFIGURED`।

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

दोनों प्लेटफ़ॉर्म पर foreground “अभी जाँचें” बटन से तुरंत परिणाम चाहिए तो सीधे `checkForUpdate()` चलाएँ।

### `BackgroundCheckResult` {#backgroundcheckresult}

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `success` | `boolean` | जाँच बिना त्रुटि पूरी हुई तो `true`। |
| `updatesFound` | `boolean` | कॉन्फ़िगर `updateTypes` में किसी को अपडेट मिला तो `true`। |
| `appUpdate` | `AppUpdateInfo?` | `APP_UPDATE` शामिल होने पर ऐप स्टोर अपडेट की जानकारी। |
| `liveUpdate` | `LatestVersion?` | `LIVE_UPDATE` शामिल होने पर Live Update की जानकारी। |
| `notificationSent` | `boolean` | इस जाँच में सिस्टम सूचना भेजी गई तो `true`। |
| `error` | `UpdateError?` | `success` के `false` होने पर विफलता। |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

पृष्ठभूमि काम फिर शुरू किए बिना सूचना कॉन्फ़िगरेशन बदलता है। उपयोगकर्ता ऐप की सेटिंग में पसंद बदले तो इसे चलाएँ। हर फ़ील्ड के लिए [`NotificationPreferences`](./config.md#notificationpreferences) देखें।

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

सूचना अनुमति की वर्तमान स्थिति लौटाता है। यह सस्ती कॉल है और उपयोगकर्ता से अनुमति नहीं माँगती। **परिणाम:** [`NotificationPermissionStatus`](#notificationpermissionstatus)।

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `granted` | `boolean` | उपयोगकर्ता ने सूचना अनुमति दी हो तो `true`। |
| `canRequest` | `boolean` | OS अनुमति अनुरोध की अनुमति देता हो तो `true`; स्थायी अस्वीकृति (Android) या सीमा पूरी होने (iOS) पर `false`। |
| `shouldShowRationale` | `boolean?` | केवल Android; एक बार मना किया हो लेकिन “फिर न पूछें” न चुना हो तो `true`। दोबारा पूछने से पहले कारण बताएँ। |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

उपयोगकर्ता से सूचना की अनुमति माँगता है। Android 13+ पर `POST_NOTIFICATIONS` का सिस्टम संवाद दिखता है; पुराने Android पर अनुमति इंस्टॉल के समय मिलती है और बिना संवाद के `true` लौटता है। iOS पर `UNUserNotificationCenter.requestAuthorization` चलता है। **परिणाम:** अनुमति मिली तो `true`, अन्यथा `false`।

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Degrade gracefully — disable notifications in the background config:
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning दोबारा अनुमति माँगने से पहले कारण बताएँ
अस्वीकृति के तुरंत बाद बार-बार अनुमति माँगने वाले ऐप को दोनों स्टोर नापसंद करते हैं। `getNotificationPermissions()` से `shouldShowRationale` देखें और फिर से कॉल करने से पहले अनुमति का कारण समझाएँ।
:::

---

<div className="nu-author-card">
विधियों का संदर्भ <strong>2026-05-11</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
