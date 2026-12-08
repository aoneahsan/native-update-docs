---
sidebar_position: 2
title: App Update — तरीके
description: पाँच App Update तरीकों की सिग्नेचर, परिणाम, प्लेटफ़ॉर्म व्यवहार, त्रुटियाँ और उपयोग उदाहरण।
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# App Update — तरीके

यहाँ App Update इंटरफ़ेस के पाँच सार्वजनिक तरीके हैं। सिग्नेचर प्लगइन के `src/definitions.ts` से लिए गए हैं।

```typescript
import { NativeUpdate } from 'native-update';
```

सभी `Promise<T>` लौटाते हैं और विफलता पर प्रकारयुक्त `UpdateError` देते हैं। प्रमुख कोड नीचे [आम त्रुटियों](#common-errors) में हैं।

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

केवल पढ़ने वाली जाँच। नया बाइनरी संस्करण उपलब्ध है या नहीं, कौन-से Play फ़्लो अनुमत हैं, और flexible डाउनलोड चल रहा हो तो उसकी स्थिति लौटाता है। [`AppUpdateInfo`](./types.md#appupdateinfo) में `updateAvailable`, `currentVersion` और प्लेटफ़ॉर्म के अनुसार वैकल्पिक फ़ील्ड हैं। Android का `availableVersion` Play का संस्करण **कोड** है; iOS App Store की संस्करण स्ट्रिंग लौटाता है। Play या App Store की जाँच विफल होने पर `UPDATE_CHECK_FAILED` मिलता है। Android पर Play अपडेट उपलब्ध न हो तो `updateAvailable: false` लौटता है।

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

संस्करण निर्णय चाहिए तो cold start या ऐप के सामने लौटने पर जाँचें; polling timer न चलाएँ।

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Android पर Play अनुमति दे तो तत्काल अपडेट फ़्लो माँगता है। iOS ब्रिज App Store खोलता है। वेब पर यह स्टोर बाइनरी अपडेट नहीं है। स्क्रीन बीच में रुक सकती है, इसलिए पहले चल रहे काम को सहेजें और वापसी पर रद्द होने की स्थिति सँभालें। Android में `immediateUpdateAllowed` जाँचें। सुरक्षा, सर्वर अनुबंध या डेटा की शुद्धता के ज़रूरी सुधारों में प्राथमिकता 5 के साथ उपयुक्त है।

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning मौजूदा काम सहेजें
तत्काल अपडेट वर्तमान स्क्रीन रोक सकता है। बदलाव पहले सुरक्षित करें और उपयोगकर्ता की वापसी पर रद्द होने को सँभालें।
:::

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Google Play का पृष्ठभूमि डाउनलोड शुरू करता है। उपयोगकर्ता छोटा Play डायलॉग स्वीकार करता है और ऐप इस्तेमाल करते हुए डाउनलोड चलता है। पूरा होने पर [`appUpdateReady`](./events.md#appupdateready) आता है; तब [`completeFlexibleUpdate()`](#completeflexibleupdate) चलाएँ। डाउनलोड शुरू करने से **पहले** `appUpdateReady` और प्रतिशत UI के लिए [`appUpdateProgress`](./events.md#appupdateprogress) के listener जोड़ें, ताकि शुरुआती या जल्दी आए इवेंट न छूटें।

iOS में यह Play फ़्लो नहीं है, इसलिए नेटिव ब्रिज मना करता है। वेब व्यवहार अलग है; ब्राउज़र साइट अपडेट करने के लिए इसे न लें। Android पर प्राथमिकता 1–4 के गैर-ज़रूरी सुधारों में उपयोगी।

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

डाउनलोड हुआ flexible APK लागू कराकर ऐप दोबारा शुरू करता है। केवल [`appUpdateReady`](./events.md#appupdateready) के बाद चलाएँ। iOS/वेब पर `PLATFORM_NOT_SUPPORTED`, तैयार डाउनलोड न हो तो `UPDATE_NOT_AVAILABLE`, और Play इंस्टॉल पूरा न कर सके तो `UPDATE_FAILED` मिलता है।

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

नेटिव स्टोर गंतव्य खोलता है। Android इंस्टॉल पैकेज नाम ले सकता है; iOS को `options.appId`, कॉन्फ़िगर `storeUrl.ios` या `Info.plist` के `AppStoreId` से App Store ID चाहिए। [कॉन्फ़िगरेशन](./config.md) में इन फ़ील्ड का प्लेटफ़ॉर्म व्यवहार देखें। वैकल्पिक `options.appId: string` पर iOS संख्यात्मक App Store ID और Android Java पैकेज नाम चाहता है। iOS पर कोई ID न हो तो कॉल विफल होगी।

```typescript
// Explicit iOS App Store ID, or Android package name:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS पहले `itms-apps://`, फिर HTTPS App Store फ़ॉलबैक खोलता है। Android पहले `market://details?id=<packageName>`, फिर Play वेब लिंक। वेब पर कॉन्फ़िगर अपडेट URL या वर्तमान origin उपयोग होता है; ब्राउज़र में अलग ऐप-विशेष स्टोर लिंक दें।

## आम त्रुटियाँ {#common-errors}

| कोड | स्थिति | कदम |
|---|---|---|
| `UPDATE_CHECK_FAILED` | Play या App Store में जाँच विफल | अगली बार ऐप सामने आने पर फिर जाँचें; मौजूदा ऐप का उपयोग जारी रहने दें। |
| `UPDATE_NOT_ALLOWED` | Play ने माँगा गया तत्काल या flexible प्रवाह अनुमति नहीं दिया | शुरू करने से पहले `getAppUpdateInfo()` का संबंधित flag जाँचें। |
| `UPDATE_NOT_AVAILABLE` | Play का डाउनलोड पूरा होने से पहले `completeFlexibleUpdate()` चला | `appUpdateReady` की प्रतीक्षा करें। |
| `UPDATE_FAILED` | Play अपडेट शुरू या पूरा नहीं कर सका | त्रुटि दर्ज करें और `openAppStore()` का विकल्प दें। |
| `PLATFORM_NOT_SUPPORTED` | iOS पर `startFlexibleUpdate()` या `completeFlexibleUpdate()` चलाया | iOS इंस्टॉलेशन के लिए `openAppStore()` इस्तेमाल करें। |
| `APP_ID_REQUIRED` | App Store ID के बिना iOS App Store खोलने की कोशिश | [कॉन्फ़िगरेशन](./config.md) में `appStoreId` सेट करें। |
| `OPEN_STORE_FAILED` | डिवाइस स्टोर पृष्ठ नहीं खोल सका | विकल्प के रूप में स्टोर URL दिखाएँ। |

[त्रुटि कोड संदर्भ](../security/error-codes.md) में सार्वजनिक SDK enum दिया गया है। नेटिव bridge की अस्वीकृति इस तालिका के कोड भी इस्तेमाल कर सकती है।

<div className="nu-author-card">
तरीकों का संदर्भ नेटिव ब्रिज और <code>src/definitions.ts</code> से <strong>3 दिसंबर 2026</strong> को मिलाया गया। दस्तावेज़: Native Update team।
</div>
