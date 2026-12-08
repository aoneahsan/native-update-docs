---
sidebar_position: 1
title: Core — Lifecycle
description: Reference for the core lifecycle methods of native-update — initialize, isInitialized, configure, reset, cleanup. Covers what each does, when to call it, and the ordering rules between them.
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update lifecycle, plugin lifecycle]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — Lifecycle

Five methods on `NativeUpdatePlugin` manage the lifecycle of the plugin itself. Every other method on every other feature area depends on `initialize()` having resolved.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Method | When you call it |
|---|---|
| [`initialize(config)`](#initialize) | Once at app boot, before any other plugin call |
| [`isInitialized()`](#isinitialized) | Defensive checks; tests; debug screens |
| [`configure(config)`](#configure) | Alternative first-time configuration shape; locked after initialization |
| [`reset()`](#reset) | Clear downloaded bundles and configuration, then allow reinitialization |
| [`cleanup()`](#cleanup) | Release current resources; exact cleanup differs by platform |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

The first call. Sets up storage, validates config, and resolves once the plugin is ready. Background scheduling is configured separately with `enableBackgroundUpdates()`.

**Parameters** — see [Core — Config](./config.md) for every field on `PluginInitConfig`.

**Throws** `INVALID_CONFIG` (required field missing or out of range), `STORAGE_ERROR` (cannot access app sandbox).

**Repeated calls** — Android resolves an identical configuration and rejects changed values after initialization. iOS rejects a second native `initialize()` call until `reset()`. The web implementation returns when already initialized. Call `initialize()` once in the host app's startup path, and use `reset()` before intentionally changing locked settings.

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

:::warning Where to call it
Call `initialize()` from your app entry file (`src/main.ts`, `src/main.tsx`, `App.vue`, etc.) *before* you mount the UI. Calling from a deeply-nested component leaks plugin state to whichever component happens to render first.
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

Asynchronous check. Resolves `true` once `initialize()` has completed. Useful in defensive code and tests.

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

Configure and initialize the plugin using either accepted argument shape. This method is only valid before
initialization; afterward it rejects with `INVALID_CONFIG` because update-server and trust settings are
immutable for the session.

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

Prefer `initialize()` for new code. `setChannel()` remains the supported runtime channel preference. To
change server URL, API key, public key, allowed hosts, or signature policy, call `reset()` and initialize
again. `setUpdateUrl()` is a deprecated no-op.

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

Cancels active downloads, deletes downloaded OTA bundles and cached versions, removes listeners, restores
default configuration, and marks the plugin uninitialized. The app returns to its binary-shipped web bundle.
Call `initialize()` afterward before using update methods again.

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

Cancels active downloads without marking the plugin uninitialized. The web implementation also removes expired bundles; Android cancels scheduled background work; iOS cancels its active download task. Call it during test teardown or when ending an update session.

- In test teardown.
- When your app no longer needs active downloads.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

Use `reset()` if you need to clear stored bundles and initialize with different trust or server settings.

---

## Calling order

```mermaid
stateDiagram-v2
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: any other plugin call
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

Practical rules:

- Never call any feature method before `initialize()` resolves — you get `NOT_CONFIGURED`.
- Keep one host-app initialization path. Repeated native calls have platform-specific behavior as described above.
- `configure()` is only accepted before initialization.
- `cleanup()` preserves initialization; `reset()` requires reinitialization.

---

## Plugin manager (power-user export) {#plugin-manager-power-user-export}

For advanced scenarios (custom test harnesses, embedding the SDK in another framework's lifecycle), the plugin exports `PluginManager` directly:

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` exposes the lower-level lifecycle hooks the friendly facade above wraps. Most apps never need it — it is documented for completeness, not because typical apps should reach for it.

---

<div className="nu-author-card">
Lifecycle reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-11</strong>. Documented by the Native Update team.
</div>
