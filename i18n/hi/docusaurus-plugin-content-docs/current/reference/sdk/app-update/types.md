---
sidebar_position: 3
title: App Update — प्रकार
description: native-update के App Update API में AppUpdateInfo और OpenAppStoreOptions के TypeScript प्रकार, फ़ील्ड और उदाहरण।
keywords: [AppUpdateInfo, OpenAppStoreOptions, native-update types, in-app update types]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — प्रकार

App Update API में दो TypeScript इंटरफ़ेस हैं। दोनों पैकेज के मुख्य प्रवेश बिंदु से मिलते हैं:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

## `AppUpdateInfo` {#appupdateinfo}

यह [`getAppUpdateInfo()`](./methods.md#getappupdateinfo) का परिणाम है। अधिकतर फ़ील्ड वैकल्पिक हैं, क्योंकि Play Core और iTunes की जाँच हर स्थिति में सभी जानकारी नहीं लौटाती।

| फ़ील्ड | प्रकार | ज़रूरी | अर्थ |
|---|---|---|---|
| `updateAvailable` | `boolean` | हाँ | स्टोर में नया बाइनरी संस्करण होने पर `true`। |
| `currentVersion` | `string` | हाँ | प्लेटफ़ॉर्म के अनुसार इस समय इंस्टॉल बाइनरी का संस्करण। |
| `availableVersion` | `string` | नहीं | Android पर Play का उपलब्ध संस्करण **कोड**, स्ट्रिंग के रूप में; iOS पर उपलब्ध होने पर App Store की संस्करण स्ट्रिंग। |
| `updatePriority` | `number` | नहीं | Android पर Play की प्राथमिकता 0–5। iOS पर इंस्टॉल संस्करण नेस्टेड `minimumVersion` से पुराना हो तो 5 मिल सकता है; अन्यथा यह फ़ील्ड नहीं आता। [कॉन्फ़िगरेशन](./config.md) देखें। |
| `immediateUpdateAllowed` | `boolean` | नहीं | Android पर प्राथमिकता और उम्र के नियम `performImmediateUpdate()` की अनुमति दें तो `true`। iOS और वेब पर हमेशा `false`। |
| `flexibleUpdateAllowed` | `boolean` | नहीं | Android पर `startFlexibleUpdate()` की अनुमति हो तो `true`। iOS और वेब पर हमेशा `false`। |
| `clientVersionStalenessDays` | `number` | नहीं | इंस्टॉल संस्करण के नवीनतम रहने के बाद बीते दिन। ऐप कितने दिन पीछे है, यह दिखाने में उपयोगी। |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | नहीं | Flexible update चलते समय स्थिति। |
| `bytesDownloaded` | `number` | नहीं | चल रहे flexible update में अब तक डाउनलोड हुए बाइट। |
| `totalBytesToDownload` | `number` | नहीं | उसी डाउनलोड के कुल बाइट। |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### फ़्लो चुनने का उदाहरण

`AppUpdateInfo` के आधार पर सही अपडेट अनुभव चुनने का एक तरीका:

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';                     // iOS / web fallback
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

## `OpenAppStoreOptions`

[`openAppStore()`](./methods.md#openappstore) का वैकल्पिक तर्क। इससे स्टोर का गंतव्य तय करें, जैसे अपने दूसरे ऐप का पेज खोलते समय। प्लेटफ़ॉर्म के अनुसार डिफ़ॉल्ट और कॉन्फ़िगरेशन बदलते हैं; [कॉन्फ़िगरेशन](./config.md) देखें।

| फ़ील्ड | प्रकार | ज़रूरी | अर्थ |
|---|---|---|---|
| `appId` | `string` | नहीं | iOS को App Store की संख्यात्मक ID चाहिए, जैसे `'1234567890'`। Android को Java पैकेज नाम चाहिए, जैसे `'com.yourcompany.yourapp'`। |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Android और iOS की ID अलग हों तो हर प्लेटफ़ॉर्म पर उपयुक्त `appId` दें। इंस्टॉल ऐप का Play पेज खोलते समय Android में इसे छोड़ सकते हैं। iOS `Info.plist` का `AppStoreId` या कॉन्फ़िगर किए गए `storeUrl.ios` से निकली ID भी इस्तेमाल कर सकता है।

<div className="nu-author-card">
इस पेज की प्रकार परिभाषाएँ प्लगइन के <code>src/definitions.ts</code> से <strong>2026-05-10</strong> को मिलाई गई थीं। दस्तावेज़: Native Update team।
</div>
