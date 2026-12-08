---
sidebar_position: 5
title: Live Update — इवेंट
description: native-update के downloadProgress और updateStateChanged इवेंट, उनके payload, समय और listener हटाने की विधि।
keywords: [native-update events, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — इवेंट

Live Update जीवनचक्र में दो इवेंट आते हैं। `addListener()` से सुनें; लौटे handle की `remove()` विधि को listener की ज़रूरत समाप्त होने पर चलाएँ, आम तौर पर component unmount या ऐप बंद होने पर।

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

बंडल डाउनलोड होते समय आता है। इवेंट का समय और संख्या प्लेटफ़ॉर्म तय करता है। निश्चित अंतराल मानने के बजाय मिले मानों से progress UI बदलें।

### Payload

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`। |
| `bytesDownloaded` | `number` | अब तक मिले bytes। |
| `totalBytes` | `number` | बंडल का कुल आकार; उत्तर के हेडर आते ही भरता है। |
| `bundleId` | `string` | डाउनलोड होते बंडल की स्थिर पहचान; कई एक-साथ डाउनलोड सँभालने में उपयोगी। |

### कब आता है {#when-it-fires}

- `download()` या `downloadUpdate()` के दौरान हर progress tick पर।
- 100% सहित कोई progress मान बंडल सत्यापित और तैयार होने का प्रमाण नहीं है। लागू करने से पहले डाउनलोड कॉल पूरी होने और बंडल की स्थिति की पुष्टि करें।

### उदाहरण {#example}

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

बंडल की [`BundleStatus`](./enums.md#bundlestatus) बदलने पर आता है। इससे पता चलता है कि नया बंडल सक्रिय हुआ या नहीं।

### Payload

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| फ़ील्ड | प्रकार | विवरण |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | नई स्थिति। |
| `bundleId` | `string` | बंडल की पहचान। |
| `version` | `string` | स्थिति बदलने वाले बंडल का Semver। |

### सामान्य स्थिति क्रम {#typical-state-sequence}

```
PENDING → DOWNLOADING → READY → ACTIVE (an illustrative successful path; error, cancellation, and platform differences can change the observed sequence)
```

सत्यापन विफल या डाउनलोड रद्द होने पर एक ही बदलाव में `FAILED` मिलता है।

### कब आता है {#when-it-fires-1}

| बदलाव | कारण |
|---|---|
| `→ PENDING` | सर्वर ने नया संस्करण बताया; डाउनलोड शुरू नहीं हुआ। |
| `→ DOWNLOADING` | `download()` या `downloadUpdate()` से डाउनलोड शुरू। |
| `→ READY` | बंडल डाउनलोड **और** सत्यापित। |
| `→ ACTIVE` | `applyUpdate()` या `set()` से तैयार बंडल चुनी शुरुआत पर सक्रिय हुआ। |
| `→ FAILED` | सत्यापन विफल, डाउनलोड रद्द या पिछले boot पर `notifyAppReady()` न होने से अपने आप rollback। |

### उदाहरण: फिर शुरू करने का संदेश {#example-render-a-restart-to-apply-ui}

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## Listener हटाएँ {#cleanup}

`addListener()` से मिले handle की `remove()` विधि listener की ज़रूरत समाप्त होने पर चलाएँ:

```typescript
await handle.remove();
```

सभी listener एक साथ हटाने के लिए, जैसे logout या परीक्षण में:

```typescript
await NativeUpdate.removeAllListeners();
```

यह पूरे प्लगइन में हर तरह के `addListener()` इवेंट का listener हटाता है, केवल Live Update का नहीं।

---

## आम गलतियाँ {#common-pitfalls}

- **React component unmount पर `remove()` भूलना।** Listener दर्ज करने वाले component का हर render एक और सदस्यता जोड़ सकता है। `useEffect` cleanup में हमेशा हटाएँ।
- **Unmount के बाद listener से state बदलना।** State setter को mounted जाँच में रखें या ref इस्तेमाल करें।
- **डाउनलोड शुरू करने के बाद सदस्यता लेना।** पहली progress सूचना न छूटे, इसलिए `download()`/`downloadUpdate()` से पहले listener जोड़ें।

---

<div className="nu-author-card">
इवेंट संदर्भ <strong>2026-05-10</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
