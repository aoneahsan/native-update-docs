---
sidebar_position: 5
title: "Live Update — Events"
description: "native-update کی Live Update API کے downloadProgress اور updateStateChanged events کا حوالہ؛ payload، وقت اور listener صاف کرنے کی مکمل ترتیب۔"
keywords: [native-update events, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Events

Live Update کی lifecycle میں دو events آتے ہیں۔ `addListener()` سے انہیں سنیں؛ ملنے والے handle کا `remove()` method اس وقت کال کریں جب listener مزید درکار نہ ہو، عموماً component unmount یا ایپ بند ہونے پر۔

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

بنڈل ڈاؤن لوڈ کے دوران بار بار آتا ہے۔ وقفہ پلیٹ فارم پر منحصر ہے؛ عموماً ہر تقریباً 100 ms یا 1% پیش رفت پر، جو کم بار ہو۔ اس لیے اسے الگ throttling کے بغیر UI progress bar سے جوڑ سکتے ہیں۔

### Payload

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| فیلڈ | قسم | وضاحت |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`۔ |
| `bytesDownloaded` | `number` | اب تک ملنے والے bytes۔ |
| `totalBytes` | `number` | کل بنڈل bytes؛ جواب کے headers آتے ہی بھرتا ہے۔ |
| `bundleId` | `string` | ڈاؤن لوڈ بنڈل کی مستقل شناخت؛ ایک سے زیادہ جاری ڈاؤن لوڈ سنبھالنے میں مدد۔ |

### کب آتا ہے

- `download()` یا `downloadUpdate()` کے دوران پیش رفت کے ہر مرحلے پر۔
- بنڈل کا آخری event `percent === 100` رکھتا ہے۔ بنڈل استعمال کے لیے تیار ہونے کا اگلا اشارہ `status: READY` والا `updateStateChanged` ہے۔

### مثال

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

بنڈل کا [`BundleStatus`](./enums.md#bundlestatus) بدلنے پر آتا ہے۔ «کیا نیا بنڈل فعال ہوا؟» جاننے کے لیے سب سے مفید اشارہ ہے۔

### Payload

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| فیلڈ | قسم | وضاحت |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | نئی حالت۔ |
| `bundleId` | `string` | بنڈل کی شناخت۔ |
| `version` | `string` | حالت بدلنے والے بنڈل کا Semver۔ |

### عمومی سلسلہ

```
PENDING → DOWNLOADING → READY → ACTIVE
```

تصدیق ناکام یا ڈاؤن لوڈ منسوخ ہو تو سیدھا `FAILED` ہوتا ہے۔

### کب آتا ہے

| تبدیلی | وجہ |
|---|---|
| `→ PENDING` | سرور نے نیا ورژن بتایا؛ ڈاؤن لوڈ شروع نہیں ہوا۔ |
| `→ DOWNLOADING` | `download()` یا `downloadUpdate()` کے بعد ڈاؤن لوڈ شروع ہوا۔ |
| `→ READY` | بنڈل ڈاؤن لوڈ **اور** تصدیق شدہ۔ |
| `→ ACTIVE` | `applyUpdate()`، یا `set()` سے stage بنڈل منتخب آغاز پر فعال ہوا۔ |
| `→ FAILED` | تصدیق ناکام، ڈاؤن لوڈ منسوخ یا پچھلے آغاز پر `notifyAppReady()` نہ ہونے سے خودکار واپسی۔ |

### مثال — «لاگو کرنے کے لیے دوبارہ شروع کریں» دکھائیں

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

## Listener ہٹانا

`addListener()` کا handle، `remove()` method رکھتا ہے۔ listener کی ضرورت ختم ہو تو کال کریں:

```typescript
await handle.remove();
```

تمام listeners ایک ساتھ ہٹانے کے لیے، مثلاً logout یا tests میں:

```typescript
await NativeUpdate.removeAllListeners();
```

یہ پلگ اِن کے تمام event types کے تمام `addListener()` listeners ہٹاتا ہے، صرف Live Update کے نہیں۔

---

## عام غلطیاں

- **React component unmount پر `remove()` بھولنا۔** listener شامل کرنے والے component کے ہر render پر نئی subscription جمع ہوتی ہے۔ `useEffect` cleanup میں اسے ضرور ہٹائیں۔
- **Unmount کے بعد listener سے state بدلنا۔** state setter سے پہلے component کے mounted ہونے کی جانچ کریں، یا ref استعمال کریں۔
- **ڈاؤن لوڈ شروع کرنے کے بعد listener شامل کرنا۔** `download()` یا `downloadUpdate()` سے پہلے register کریں، ورنہ پہلی progress خبر چھوٹ سکتی ہے۔

---

<div className="nu-author-card">
Events کی تعریفیں پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو ملائی گئیں۔ دستاویز: Native Update ٹیم۔
</div>
