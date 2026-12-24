---
sidebar_position: 2
title: Live Update — विधियाँ
description: native-update के Live Update API की सभी 20 विधियाँ, उनके TypeScript हस्ताक्षर, पैरामीटर, परिणाम और त्रुटियाँ।
keywords: [native-update methods, live update api, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — विधियाँ

Live Update की हर सार्वजनिक विधि काम के अनुसार नीचे है। हस्ताक्षर प्लगइन रिपॉज़िटरी की `src/definitions.ts` और प्रकाशित `native-update` npm पैकेज से मिलाए गए हैं। सभी विधियाँ `Promise<T>` लौटाती हैं। नेटिव bridge और वेब त्रुटि का आकार अलग हो सकता है, इसलिए error code पढ़ने से पहले अस्वीकृति जाँचें। [सुरक्षा — त्रुटि कोड](../security/error-codes.md) देखें। उदाहरणों में यह import मानें:

```typescript
import { NativeUpdate } from 'native-update';
```

---

## Sync और जाँच {#sync-check}

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

कॉन्फ़िगर चैनल पर नया बंडल जाँचता है। Android/iOS पर `sync()` बंडल डाउनलोड या लागू किए बिना परिणाम देता है। वेब पर प्रतीक्षा कर रहे service worker अपडेट की जाँच होती है। सभी प्लेटफ़ॉर्म पर एक जैसा OTA प्रवाह चाहिए तो `checkForUpdate()`, फिर `downloadUpdate()`, और उपयोगकर्ता के reload की अपेक्षा करने पर `applyUpdate()` चलाएँ।

| पैरामीटर | प्रकार | डिफ़ॉल्ट | विवरण |
|---|---|---|---|
| `options.channel` | `string` | कॉन्फ़िगर चैनल | केवल इस कॉल का चैनल बदलता है; सहेजा नहीं जाता। |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | कॉन्फ़िगर `updateStrategy` | संगतता के लिए; Android/iOS का `sync()` बंडल लागू नहीं करता। |

**परिणाम:** [`SyncResult`](./types.md#syncresult)। Android/iOS `UP_TO_DATE`, `UPDATE_AVAILABLE` या `ERROR` देते हैं; `UPDATE_AVAILABLE` को इंस्टॉल हुई रिलीज़ न मानें। **त्रुटियाँ:** आम तौर पर `NETWORK_ERROR`, `SERVER_ERROR`, `TIMEOUT_ERROR`। सत्यापन विफलता throw होने के बजाय `status: ERROR` वाला परिणाम दे सकती है।

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

केवल जाँच। कॉन्फ़िगर चैनल का नवीनतम बंडल metadata लौटाता है; **डाउनलोड नहीं** करता। [`LatestVersion`](./types.md#latestversion) में `available`, `version`, `url`, `mandatory`, `notes`, `size`, `checksum`, `signature`, `signatureAlgorithm` और वैकल्पिक `delta` शामिल हैं।

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

`getLatest()` का सरल रूप, जो डिवाइस का **मौजूदा** संस्करण भी लौटाता है। दो कॉल के बिना “1.0.3 → 1.0.5” दिखा सकते हैं। **परिणाम:** [`CheckForUpdateResult`](./types.md#checkforupdateresult)।

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## डाउनलोड {#download}

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

पूरे नियंत्रण वाला निम्न-स्तरीय डाउनलोड। URL, संस्करण, checksum और वैकल्पिक हस्ताक्षर आपको देने होते हैं। प्लगइन जाँचकर बंडल को `READY` में रखता है। बाहरी CDN या अपने प्रोटोकॉल से बंडल लेने और `getLatest()` छोड़ने पर इस्तेमाल करें।

| पैरामीटर | प्रकार | अनिवार्य | विवरण |
|---|---|---|---|
| `options.url` | `string` | हाँ | बंडल की HTTPS URL। |
| `options.version` | `string` | हाँ | बंडल की पहचान का Semver। |
| `options.checksum` | `string` | हाँ | कॉन्फ़िगर `checksumAlgorithm` का hex digest। |
| `options.signature` | `string` | `requireSignature: true` पर | बंडल bytes का Base64 हस्ताक्षर। |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | नहीं | हस्ताक्षर algorithm; दूसरा मान स्वीकार नहीं। |
| `options.delta` | `DeltaUpdateInfo` | नहीं | सत्यापित patch metadata; विफलता पर `options.url` से पूरा बंडल। |
| `options.maxRetries` | `number` | नहीं | इस डाउनलोड के प्रयासों की सीमा। |
| `options.timeout` | `number` | नहीं | इस डाउनलोड की समय सीमा (ms)। |

**परिणाम:** डाउनलोड हुए बंडल का [`BundleInfo`](./types.md#bundleinfo)। **त्रुटियाँ:** `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `STORAGE_ERROR`, `SIZE_LIMIT_EXCEEDED`, `INSECURE_URL`।

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

उच्च-स्तरीय डाउनलोड। बिना पैरामीटर कॉन्फ़िगर चैनल का नवीनतम संस्करण पूछकर डाउनलोड करता है। पैरामीटर से खास संस्करण, URL और checksum दिए जा सकते हैं।

| पैरामीटर | प्रकार | विवरण |
|---|---|---|
| `options.version` | `string` | खास संस्करण; डिफ़ॉल्ट नवीनतम। |
| `options.url` | `string` | URL बदलना; विरले। |
| `options.checksum` | `string` | URL बदले तो अनिवार्य। |
| `options.signature` | `string` | `requireSignature: true` पर अनिवार्य। |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | केवल इस कॉल का progress callback, `downloadProgress` listener जैसा। |

**परिणाम:** [`BundleInfo`](./types.md#bundleinfo)।

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

दिए `bundleId` का चल रहा डाउनलोड रद्द करता है। बंडल `FAILED` में जाता है और अधूरे bytes हटते हैं।

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

सभी सक्रिय डाउनलोड रद्द करता है। मीटर वाले नेटवर्क पर पृष्ठभूमि डाउनलोड जारी न रखने के लिए ऐप resume पर उपयोगी।

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

दिया बंडल डाउनलोड हो रहा हो तो `true`; यह सस्ती कॉल नेटवर्क पर नहीं जाती।

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

सक्रिय डाउनलोड की संख्या। मौजूदा डाउनलोड पूरा होने तक दूसरा न शुरू करने वाले UI में उपयोगी।

---

## लागू करना और rollback {#apply-rollback}

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

डाउनलोड और सत्यापित बंडल को ऐप का बंडल बनाता है।

- `applyOn: 'now'` (डिफ़ॉल्ट) WebView तुरंत बदलता है; उपयोगकर्ता का चल रहा काम reload होता है।
- `applyOn: 'next-start'` (4.4.5+) बंडल तैयार रखता है। चल रहा ऐप नहीं बदलता। अगले cold start पर बंडल लोड होता है; उसी start का `notifyAppReady()` इसकी पुष्टि करता है। दो अपुष्ट start पर rollback होता है।

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

Android पर सत्यापित। iOS पर `next-start` चल रहे ऐप को नहीं छूता; cold start पर बंडल लौटने की डिवाइस जाँच अभी चल रही है।

### `reload()`

```typescript
reload(): Promise<void>
```

WebView फिर लोड करता है। `set()` के साथ या `applyUpdate()` के बाद नया बंडल सक्रिय करता है।

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

बंडल लागू करने की कॉल। बिना पैरामीटर हाल में डाउनलोड हुआ `READY` बंडल लेता है; `bundleId` देने पर वही खास बंडल। अंदर सक्रिय रणनीति के अनुसार `set()` फिर `reload()` चलता है।

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

### `reset()`

```typescript
reset(): Promise<void>
```

App Store/Play Store binary के साथ आए बंडल पर लौटता है। ख़राब बंडल पर आपात उपाय। Production में यह आम तौर पर नए बंडल पर `notifyAppReady()` असफल रहने से अपने आप होता है।

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**सबसे ज़रूरी विधि।** ऐप की पहली सार्थक rendering के बाद (router तैयार, splash हटने पर) चलाएँ। इससे “इस बंडल पर ऐप सफलतापूर्वक शुरू हुआ” संकेत मिलता है। दो अपुष्ट cold start पिछले सत्यापित बंडल पर rollback कर सकते हैं। हर लॉन्च पर चलाना सुरक्षित है।

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## निरीक्षण {#inspect}

### `current()`

```typescript
current(): Promise<BundleInfo>
```

सक्रिय बंडल का [`BundleInfo`](./types.md#bundleinfo)। Binary के साथ आए मूल बंडल में `bundleId: 'default'` और ऐप के वेब संस्करण से मेल खाता `version` होता है।

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

डिवाइस पर सभी बंडल — सक्रिय, लागू करने को तैयार, डाउनलोड होते और असफल। सफ़ाई या “डाउनलोड किए संस्करण” निदान स्क्रीन में उपयोगी।

---

## कॉन्फ़िगरेशन {#configure}

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

`sync()` और `getLatest()` का चैनल स्थायी रूप से बदलता है। आम मान `production`, `staging`, `beta`। अगला `sync()` नए चैनल से पूछेगा।

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

स्रोत संगतता के लिए रखा अप्रचलित, निष्क्रिय तरीका। समझौता हुआ WebView डाउनलोड का स्रोत न बदल सके, इसलिए initialization के बाद update origin लॉक है। बदलना हो तो `reset()` करके नए HTTPS `serverUrl` से `initialize()` करें।

---

## रखरखाव {#maintenance}

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

सहेजे बंडल की फिर जाँच करता है। डाउनलोड और लागू करने के बीच डिस्क पर फ़ाइल बदली तो पता लगाने में उपयोगी, खासकर rooted/jailbroken डिवाइस पर जहाँ sandbox कम सख़्त होता है।

| पैरामीटर | प्रकार | विवरण |
|---|---|---|
| `options.bundlePath` | `string` | जाँचे जाने वाले बंडल का फ़ाइल पथ। |
| `options.checksum` | `string` | अपेक्षित checksum। |
| `options.signature` | `string` | वैकल्पिक हस्ताक्षर। |
| `options.maxSize` | `number` | वैकल्पिक आकार सीमा। |

**परिणाम:** [`ValidationResult`](./types.md#validationresult), जिसमें `checksumValid`, `signatureValid`, `sizeValid`, `versionValid` अलग मिलते हैं।

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

डिस्क जगह खाली करने के लिए एक या अधिक सहेजे बंडल हटाता है।

| पैरामीटर | प्रकार | विवरण |
|---|---|---|
| `options.bundleId` | `string` | खास बंडल हटाएँ। |
| `options.keepVersions` | `number` | हाल के N बंडल रखें, बाकी हटाएँ। |
| `options.olderThan` | `number` | दिए Unix समय (ms) से पुराने बंडल हटाएँ। |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## आम त्रुटि कोड {#common-error-codes}

ये `UpdateErrorCode` enum से हैं। पूरी सूची [Enum](./enums.md#updateerrorcode) पृष्ठ पर है।

| कोड | कब मिलता है | क्या करें |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` नहीं खुलता, इंटरनेट नहीं, captive portal | बढ़ते अंतराल से फिर कोशिश; ऐप चलता रहे। |
| `SERVER_ERROR` | अपडेट सर्वर ने 5xx दिया | फिर कोशिश; लगातार त्रुटि पर चेतावनी। |
| `TIMEOUT_ERROR` | डाउनलोड समय सीमा पार | सर्वर/नेटवर्क जाँचें; वैध बड़ा बंडल हो तो `DownloadOptions.timeout` बढ़ाएँ। |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | Checksum मेल नहीं | CLI से फिर sign और upload करें; monitoring को बताएँ। |
| `SIGNATURE_ERROR` | Public key हस्ताक्षर सत्यापित नहीं करती | [कॉन्फ़िगरेशन](./config.md) की public key को `bundle sign` वाली private key से मिलाएँ। |
| `INSECURE_URL` | बंडल/patch की HTTP URL | HTTPS इस्तेमाल करें; iOS भी HTTP रोकेगा। |
| `SIZE_LIMIT_EXCEEDED` | बंडल आकार सीमा से बड़ा | बंडल छोटा करें; उपलब्ध छोटा सत्यापित delta v5 अपने आप लेता है। |
| `STORAGE_ERROR` | डिस्क भरी या अनुमति से लिखना विफल | `delete()` से जगह बनाएँ; उपयोगकर्ता को कम storage बताएँ। |

---

<div className="nu-author-card">
विधियों का संदर्भ Native Update टीम ने लिखा है। सभी हस्ताक्षर <strong>2026-05-10</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित हैं।
</div>
