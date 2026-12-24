---
sidebar_position: 1
title: "Core — Lifecycle"
description: "native-update کے بنیادی lifecycle methods: initialize، isInitialized، configure، reset اور cleanup؛ ہر ایک کا وقت اور ترتیب۔"
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update lifecycle, plugin lifecycle]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — Lifecycle

`NativeUpdatePlugin` کے پانچ methods، خود پلگ اِن کی زندگی کا سلسلہ سنبھالتے ہیں۔ ہر دوسرے حصے کا method، `initialize()` کے مکمل ہونے پر منحصر ہے۔

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Method | کب کال کریں |
|---|---|
| [`initialize(config)`](#initialize) | ایپ کے آغاز میں ایک بار، باقی پلگ اِن calls سے پہلے |
| [`isInitialized()`](#isinitialized) | دفاعی جانچ، tests، debug screens |
| [`configure(config)`](#configure) | پہلی ترتیب کا دوسرا طریقہ؛ initialization کے بعد مقفل |
| [`reset()`](#reset) | ڈاؤن لوڈ بنڈلز اور ترتیب صاف کرکے دوبارہ initialization کی اجازت |
| [`cleanup()`](#cleanup) | جاری downloads منسوخ اور مدت گزرے بنڈلز صاف |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

یہ پہلی کال storage تیار اور config کی جانچ کرتی ہے، پھر پلگ اِن تیار ہونے پر مکمل ہوتی ہے۔ Background scheduling الگ `enableBackgroundUpdates()` سے ترتیب پاتی ہے۔

**Parameters:** `PluginInitConfig` کی ہر فیلڈ [Core Config](./config.md) میں ہے۔

**خرابیاں:** ضروری قدر غائب یا غلط ہو تو `INVALID_CONFIG`، ایپ storage نہ ملے تو `STORAGE_ERROR`۔

**بار بار کال:** پلگ اِن initialize ہو چکا ہو تو بعد کی calls، مختلف قدروں کے ساتھ بھی، نظر انداز ہوتی ہیں۔ مقفل ترتیب بدلنی ہو تو پہلے `reset()`، پھر نئی `initialize()` کال کریں۔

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

:::warning کہاں کال کریں
`initialize()` کو ایپ کی مرکزی فائل (`src/main.ts`، `src/main.tsx`، `App.vue` وغیرہ) میں UI mount کرنے **سے پہلے** کال کریں۔ اندرونی component پر رکھنے سے پلگ اِن state اس component کے پہلے render پر منحصر ہو جاتی ہے۔
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

غیر ہم وقت جانچ؛ `initialize()` مکمل ہونے پر `true` دیتی ہے۔ دفاعی code اور tests میں مفید ہے۔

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

دو قبول شدہ شکلوں میں پلگ اِن ترتیب اور initialize کرتا ہے۔ صرف initialization سے پہلے درست ہے۔ بعد میں update server اور اعتماد کی ترتیب session کے لیے مقفل ہوتی ہے، اس لیے `INVALID_CONFIG` ملتا ہے۔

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

نئے code میں `initialize()` بہتر ہے۔ چلتی ایپ میں channel کی پسند کے لیے `setChannel()` معاون ہے۔ Server URL، API key، public key، allowed hosts یا signature policy بدلنی ہو تو `reset()` کے بعد دوبارہ initialize کریں۔ `setUpdateUrl()` deprecated no-op ہے۔

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

جاری downloads منسوخ، محفوظ OTA بنڈلز اور cached versions حذف، listeners ہٹاتا، ترتیب اصل حالت میں لاتا اور پلگ اِن کو غیر initialized نشان زد کرتا ہے۔ ایپ binary کے اصل ویب بنڈل پر لوٹتی ہے۔ اس کے بعد update methods سے پہلے `initialize()` دوبارہ کال کریں۔

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

جاری downloads منسوخ اور مدت گزرے بنڈلز صاف کرتا ہے۔ ترتیب برقرار اور پلگ اِن initialized رہتا ہے۔ Test teardown یا update session ختم ہونے پر استعمال کریں۔

- Test teardown میں۔
- جب ایپ کو جاری downloads مزید نہ چاہییں۔

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

محفوظ بنڈلز صاف کرکے اعتماد یا سرور کی نئی ترتیب سے initialize کرنا ہو تو `reset()` استعمال کریں۔

---

## کال کی ترتیب

```mermaid
stateDiagram-v2
    state "شروع نہیں ہوا" as Uninitialised
    state "شروع ہو گیا" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: پلگ اِن کی کوئی اور کال
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

عملی اصول:

- `initialize()` مکمل ہونے سے پہلے کسی feature method پر `NOT_CONFIGURED` ملتا ہے۔
- `initialize()` دوبارہ بھی محفوظ ہے؛ متعدد bootstrap راستوں سے کال ہو سکتی ہے۔
- `configure()` صرف initialization سے پہلے۔
- `cleanup()` initialization قائم رکھتا؛ `reset()` کے بعد نئی initialization لازم ہے۔

---

## Plugin manager کا اعلیٰ استعمال {#plugin-manager-power-user-export}

اپنے test harness یا دوسرے framework کی lifecycle میں SDK جوڑنے کے لیے `PluginManager` براہ راست export ہے:

```typescript
import { PluginManager } from 'native-update';
```

یہ عام interface کے نیچے والے lifecycle hooks دیتا ہے۔ زیادہ تر ایپس کو اس کی ضرورت نہیں؛ مکمل حوالے کے لیے درج ہے۔

---

<div className="nu-author-card">
Lifecycle حوالہ <strong>2026-05-11</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
