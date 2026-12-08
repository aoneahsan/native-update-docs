---
sidebar_position: 1
title: Core — जीवनचक्र
description: native-update की initialize, isInitialized, configure, reset और cleanup विधियाँ, उनका क्रम और सही उपयोग।
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update lifecycle, plugin lifecycle]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — जीवनचक्र

`NativeUpdatePlugin` की पाँच विधियाँ प्लगइन का जीवनचक्र सँभालती हैं। अन्य सभी सुविधाओं की विधियाँ `initialize()` पूरा होने पर निर्भर हैं।

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| विधि | कब चलाएँ |
|---|---|
| [`initialize(config)`](#initialize) | ऐप शुरू होते ही एक बार, किसी अन्य प्लगइन कॉल से पहले |
| [`isInitialized()`](#isinitialized) | सावधानीपूर्वक जाँच, परीक्षण और निदान स्क्रीन |
| [`configure(config)`](#configure) | पहली बार कॉन्फ़िगरेशन का वैकल्पिक तरीका; initialization के बाद लॉक |
| [`reset()`](#reset) | डाउनलोड किए बंडल और कॉन्फ़िगरेशन हटाकर फिर initialization की अनुमति |
| [`cleanup()`](#cleanup) | मौजूदा संसाधन छोड़ना; सटीक व्यवहार प्लेटफ़ॉर्म के अनुसार |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

पहली कॉल storage तैयार करती है, कॉन्फ़िगरेशन जाँचती है और प्लगइन तैयार होने पर पूरी होती है। पृष्ठभूमि शेड्यूल अलग `enableBackgroundUpdates()` से सेट होता है। **पैरामीटर:** `PluginInitConfig` के हर फ़ील्ड के लिए [Core — कॉन्फ़िगरेशन](./config.md) देखें। **त्रुटियाँ:** `INVALID_CONFIG` (फ़ील्ड गायब या सीमा से बाहर), `STORAGE_ERROR` (ऐप sandbox तक पहुँच नहीं)।

**दोबारा कॉल:** Android समान कॉन्फ़िगरेशन स्वीकार करता है, बदले मान initialization के बाद अस्वीकार करता है। iOS `reset()` तक दूसरी नेटिव `initialize()` कॉल अस्वीकार करता है। वेब कार्यान्वयन पहले से तैयार हो तो लौट जाता है। Host ऐप की शुरुआत में एक बार चलाएँ; लॉक की हुई सेटिंग जानबूझकर बदलनी हो तो पहले `reset()` करें।

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning कहाँ चलाएँ
UI mount करने से **पहले** ऐप entry फ़ाइल (`src/main.ts`, `src/main.tsx`, `App.vue` आदि) से `initialize()` चलाएँ। किसी अंदरूनी component से कॉल करने पर प्लगइन की स्थिति पहले render होने वाले component पर निर्भर हो जाती है।
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

असिंक्रोनस जाँच। `initialize()` पूरा होने पर `true` देती है। सावधानीपूर्वक लिखे कोड और परीक्षण में उपयोगी।

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

दो स्वीकार्य रूपों में कॉन्फ़िगर और initialize करता है। केवल initialization से पहले मान्य है। बाद में अपडेट सर्वर और भरोसे की सेटिंग पूरे session के लिए स्थिर होती हैं, इसलिए `INVALID_CONFIG` मिलता है।

```typescript
// Style A — pass a complete UpdateConfig directly:
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Style B — pass a full PluginInitConfig wrapped in { config: ... }:
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

नए कोड में `initialize()` चुनें। Runtime में channel बदलने के लिए `setChannel()` समर्थित है। सर्वर URL, API key, public key, अनुमत host या हस्ताक्षर नीति बदलने के लिए `reset()` करके फिर initialize करें। `setUpdateUrl()` अप्रचलित और निष्क्रिय है।

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

चलते डाउनलोड रद्द करता है, डाउनलोड किए OTA बंडल और cached संस्करण हटाता है, listener हटाता है, डिफ़ॉल्ट कॉन्फ़िगरेशन लौटाता है और प्लगइन को uninitialized चिह्नित करता है। ऐप binary के साथ आए वेब बंडल पर लौटता है। फिर अपडेट विधि चलाने से पहले `initialize()` करें।

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

प्लगइन को uninitialized किए बिना सक्रिय डाउनलोड रद्द करता है। वेब पर समाप्त अवधि वाले बंडल भी हटते हैं; Android निर्धारित पृष्ठभूमि काम रद्द करता है; iOS सक्रिय डाउनलोड काम रद्द करता है। परीक्षण के अंत या अपडेट session समाप्त करते समय चलाएँ।

- परीक्षण समाप्त करते समय।
- जब ऐप को सक्रिय डाउनलोड की ज़रूरत न रहे।

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

सहेजे बंडल हटाकर अलग भरोसे या सर्वर सेटिंग से फिर शुरू करना हो तो `reset()` इस्तेमाल करें।

---

## कॉल करने का क्रम {#calling-order}

```mermaid
stateDiagram-v2
    state "तैयार नहीं" as Uninitialised
    state "तैयार" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: प्लगइन की अन्य विधि
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

व्यावहारिक नियम:

- `initialize()` पूरा होने से पहले कोई सुविधा विधि न चलाएँ; `NOT_CONFIGURED` मिलेगा।
- Host ऐप में initialization का एक रास्ता रखें। नेटिव प्लेटफ़ॉर्म पर दूसरी कॉल का व्यवहार ऊपर बताया गया है।
- `configure()` केवल initialization से पहले स्वीकार है।
- `cleanup()` initialization बनाए रखता है; `reset()` के बाद फिर initialize करना पड़ता है।

---

## Plugin manager: उन्नत उपयोग {#plugin-manager-power-user-export}

विशेष परिस्थितियों, जैसे अलग test harness या किसी framework के जीवनचक्र में SDK जोड़ने के लिए प्लगइन सीधे `PluginManager` निर्यात करता है:

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` निम्न स्तर के lifecycle hook देता है जिनके ऊपर ऊपर की सरल विधियाँ बनी हैं। अधिकांश ऐप को इसकी ज़रूरत नहीं; पूर्ण संदर्भ के लिए इसे दर्ज किया गया है।

---

<div className="nu-author-card">
जीवनचक्र संदर्भ <strong>2026-05-11</strong> तक प्लगइन रिपॉज़िटरी की <code>src/definitions.ts</code> से सत्यापित है। Native Update टीम ने इसे लिखा है।
</div>
