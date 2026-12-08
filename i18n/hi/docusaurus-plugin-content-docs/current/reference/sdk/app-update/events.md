---
sidebar_position: 4
title: App Update — इवेंट
description: App Update के सात इवेंट, उनके payload और चलने की स्थितियाँ, साथ में InstallStatus के मान।
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update events]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — इवेंट

App Update इंटरफ़ेस में सात इवेंट नाम हैं। Android, Play फ़्लो के दौरान उपलब्धता और इंस्टॉल इवेंट भेजता है। iOS में App Store जाँच नया संस्करण पाए तो `appUpdateAvailable` आता है। वेब का व्यवहार उसके अपने अपडेट लागू करने पर निर्भर है; इन इवेंट को ब्राउज़र साइट या नेटिव बाइनरी इंस्टॉल होने का प्रमाण न मानें।

`addListener()` से सदस्यता लें; लौटे handle पर `remove()` है।

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

## `appUpdateStateChanged`

चल रहे flexible update की इंस्टॉल स्थिति बदलने पर आता है।

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

`status` नई [`InstallStatus`](#installstatus) है। `status === FAILED` हो तो वैकल्पिक `installErrorCode` Play Core का कच्चा त्रुटि कोड है; [Google संदर्भ](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode) देखें।

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| सदस्य | भेजा मान | अर्थ |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | आरंभिक स्थिति; सक्रिय अपडेट नहीं। |
| `PENDING` | `'PENDING'` | प्रॉम्प्ट स्वीकार, डाउनलोड शुरू नहीं। |
| `DOWNLOADING` | `'DOWNLOADING'` | Play से बाइट आ रहे हैं। |
| `DOWNLOADED` | `'DOWNLOADED'` | डाउनलोड पूरा, इंस्टॉल शुरू नहीं। |
| `INSTALLING` | `'INSTALLING'` | Play APK लागू कर रहा है। |
| `INSTALLED` | `'INSTALLED'` | पूरा; ऐप दोबारा खुलेगा। |
| `FAILED` | `'FAILED'` | डाउनलोड या इंस्टॉल विफल। |
| `CANCELED` | `'CANCELED'` | उपयोगकर्ता ने बीच में रद्द किया। |

## `appUpdateProgress`

Flexible डाउनलोड के दौरान बार-बार आता है।

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

`percent` 0–100, `bytesDownloaded` अब तक आए बाइट, और `totalBytes` पूरे APK के बाइट हैं। इवेंट कितनी बार आएगा, Play तय करता है; हर मिले इवेंट पर UI बदलें, तय अंतर न मानें।

## `appUpdateAvailable`

`getAppUpdateInfo()` नया संस्करण पाए तो आता है। बार-बार जाँच चलाने के बजाय एक subscriber इससे प्रतिक्रिया दे सकता है।

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

`currentVersion` इंस्टॉल और `availableVersion` नया संस्करण है; `updatePriority` Play की 0–5 प्राथमिकता। `updateSize`, `releaseNotes` और `storeUrl` प्रकार में वैकल्पिक हैं, पर वर्तमान नेटिव Play उपलब्धता इवेंट इन्हें नहीं भरता।

## `appUpdateReady` {#appupdateready}

Flexible डाउनलोड पूरा हो और `completeFlexibleUpdate()` के लिए तैयार हो तो आता है।

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

`message` SDK का पढ़ने योग्य संदेश है। वर्तमान Android संदेश English में है; अपने UI का टेक्स्ट अनुवादित रखें।

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

## `appUpdateFailed`

तत्काल या flexible अपडेट किसी कारण विफल हो तो आता है।

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

`error` पढ़ने योग्य सार है; `code` `UpdateErrorCode` का स्थिर कोड।

## `appUpdateNotificationClicked`

[Background Updates](../background-update/overview.md) में अपडेट सूचना चालू हो और उपयोगकर्ता SDK की सिस्टम सूचना दबाए तो आता है। payload खाली है; इवेंट ही संकेत है।

## `appUpdateInstallClicked`

`appUpdateReady` बताने वाली सूचना पर उपयोगकर्ता “Install” या “Restart” दबाए तो आता है। payload खाली है। श्रोता सामान्यतः `NativeUpdate.completeFlexibleUpdate()` चलाता है।

## श्रोता हटाएँ

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

<div className="nu-author-card">
इवेंट संदर्भ प्लगइन रिपॉज़िटरी के <code>src/definitions.ts</code> से <strong>2026-05-10</strong> को मिलाया गया था। दस्तावेज़: Native Update team।
</div>
