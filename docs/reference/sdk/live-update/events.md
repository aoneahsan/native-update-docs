---
sidebar_position: 5
title: Live Update — Events
description: Event reference for the Live Update API of native-update — downloadProgress and updateStateChanged. Includes payload shapes, when they fire, and a complete listener-and-cleanup pattern.
keywords: [native-update events, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Events

Two events fire during the Live Update lifecycle. Subscribe with `addListener()`; the returned handle has a `remove()` method you call when you no longer need the listener (typically in your component unmount or app shutdown hook).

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

Fires while a bundle is downloading. The platform controls event timing and count; update your progress UI from the values received without assuming a fixed interval.

### Payload

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| Field | Type | Description |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | Bytes received so far. |
| `totalBytes` | `number` | Total bundle size, populated as soon as the response headers arrive. |
| `bundleId` | `string` | Stable identifier of the bundle being downloaded. Lets you support multiple in-flight downloads. |

### When it fires

- Once per progress tick during a bundle download (`download()` or `downloadUpdate()`).
- Do not treat a progress value, including 100%, as proof that the bundle is verified and ready. Wait for the download call to resolve and check the resulting bundle state before applying it.

### Example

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

Fires whenever a bundle's [`BundleStatus`](./enums.md#bundlestatus) changes — the most useful signal for "did the new bundle become active?".

### Payload

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| Field | Type | Description |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | The new state. |
| `bundleId` | `string` | Bundle identifier. |
| `version` | `string` | Semver of the bundle that changed state. |

### Typical state sequence

```
PENDING → DOWNLOADING → READY → ACTIVE (an illustrative successful path; error, cancellation, and platform differences can change the observed sequence)
```

A failed verification or cancelled download surfaces as a single transition to `FAILED`.

### When it fires

| Transition | Triggered by |
|---|---|
| `→ PENDING` | Server returned a new version; download has not started. |
| `→ DOWNLOADING` | Download started after `download()` or `downloadUpdate()`. |
| `→ READY` | Bundle downloaded **and** verified. |
| `→ ACTIVE` | `applyUpdate()`, or a bundle staged with `set()` becoming active on the chosen start. |
| `→ FAILED` | Verification failed, download cancelled, or auto-rollback triggered because `notifyAppReady()` was not called on the previous boot. |

### Example — render a "restart to apply" UI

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

## Cleanup

The listener handle returned by `addListener()` carries a `remove()` method. Call it when the listener is no longer needed:

```typescript
await handle.remove();
```

For a global "tear it all down" call (e.g. on logout, or in tests), use:

```typescript
await NativeUpdate.removeAllListeners();
```

This removes every listener added via `addListener()` across all event types in the plugin (not just Live Update).

---

## Common pitfalls

- **Forgetting `remove()` in React component unmount.** Each render of a component that registers a listener stacks another subscription. Always remove in the `useEffect` cleanup.
- **Setting state from the listener after unmount.** Wrap the state setter in a "still mounted" check, or use a ref.
- **Subscribing after starting a download.** Register listeners before `download()` or `downloadUpdate()` so the first progress event is not missed.

---

<div className="nu-author-card">
Event reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-10</strong>. Documented by the Native Update team.
</div>
