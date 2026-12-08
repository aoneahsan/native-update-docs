---
sidebar_position: 4
title: Live Update — Enums
description: Enum reference for the Live Update API of native-update — UpdateStrategy, UpdateMode, ChecksumAlgorithm, SyncStatus, BundleStatus, and the Live-Update-relevant subset of UpdateErrorCode.
keywords: [native-update enums, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Enums

Every enum the Live Update API uses, with the wire value (the string the SDK actually sends and stores) for each member. Enums survive TypeScript's compile step and are exported as runtime values:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

The configuration type retains these strategy values, but Android and iOS `sync()` only check for updates. These values do not automatically download or apply a native bundle. Choose the installation moment with `applyUpdate()` or `set({ ...bundle, applyOn: 'next-start' })` after an explicit download.

| Member | Wire value | Behaviour |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Accepted configuration value; does not make native `sync()` install. |
| `BACKGROUND` | `'background'` | Accepted configuration value; does not apply a native bundle on resume by itself. |
| `MANUAL` | `'manual'` | Accepted configuration value; the native app still uses explicit download and apply calls. |

---

## `UpdateMode`

Used by [`SyncOptions.updateMode`](./types.md#syncoptions) for compatibility. Android and iOS `sync()` do not apply a bundle for any of these values.

| Member | Wire value | Behaviour |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Does not make native `sync()` apply; call `applyUpdate()` after download. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | Does not stage through native `sync()`; call `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | Does not schedule native apply; implement an app resume handler if needed. |

---

## `ChecksumAlgorithm`

The hash algorithm used to verify bundle integrity. Configure via [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) and keep it consistent with the bundle metadata. Bundle signatures are a separate RSA-SHA256 check over the raw ZIP bytes.

| Member | Wire value | Notes |
|---|---|---|
| `SHA256` | `'SHA-256'` | Default. ~32-byte hash, fast on every device. Sufficient against accidental corruption and most adversarial tampering. |
| `SHA512` | `'SHA-512'` | ~64-byte hash. Marginally slower verification on older devices; choose if your security review prefers SHA-512 across the board. |

---

## `SyncStatus`

Returned in [`SyncResult.status`](./types.md#syncresult). Branch on this in your sync handler.

| Member | Wire value | Meaning |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | Server says no newer bundle on the channel. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | An update exists. Android and iOS `sync()` return this without downloading it. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | A new bundle was downloaded and applied by a platform flow that supports it; Android and iOS `sync()` do not return this status. |
| `ERROR` | `'ERROR'` | The sync failed; `result.error` carries the typed `UpdateError`. |

---

## `BundleStatus`

Lifecycle state of a bundle on the device. Available on [`BundleInfo.status`](./types.md#bundleinfo) and emitted in [`updateStateChanged`](./events.md#updatestatechanged) events.

| Member | Wire value | Meaning |
|---|---|---|
| `PENDING` | `'PENDING'` | Server told us about it but the download has not started. |
| `DOWNLOADING` | `'DOWNLOADING'` | Bytes are being fetched. |
| `READY` | `'READY'` | Downloaded and verified. Your app decides when to apply it. |
| `ACTIVE` | `'ACTIVE'` | The web view is currently running this bundle. Exactly one bundle is `ACTIVE` at any time. |
| `FAILED` | `'FAILED'` | Verification failed, the download was cancelled, or the bundle was rolled back. |

---

## `UpdateErrorCode` (Live-Update subset) {#updateerrorcode}

`UpdateErrorCode` is shared across the whole plugin. The codes you are most likely to encounter when working with Live Update are below; the full catalogue is in the [error code reference](../security/error-codes.md).

### Network

| Code | Wire value | When |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS failure, no internet, captive portal. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Server returned 5xx. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Default timeout exceeded; tune via `DownloadOptions.timeout`. |

### Download

| Code | Wire value | When |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Generic download failure (TLS, premature close). |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Cannot write to the app sandbox (full disk, permission). |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Bundle exceeds `maxBundleSize` or platform cap. |

### Security

| Code | Wire value | When |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Generic verification failure (umbrella for the next two). |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | Computed checksum did not match expected. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Public key did not verify the RSA-SHA256 signature over the raw ZIP bytes. |
| `INSECURE_URL` | `'INSECURE_URL'` | HTTP (not HTTPS) URL passed to a download method. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS certificate failed pinning or chain validation. |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | The bundle ZIP contained an entry that resolves outside the install dir (e.g. `../../etc/passwd`). |

### Installation

| Code | Wire value | When |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Could not write the bundle into place. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Rollback to the previous bundle failed. Rare; usually requires a reinstall to recover. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | Bundle's declared version did not match the version field returned by the server. |

### Configuration

| Code | Wire value | When |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Required field missing in [`LiveUpdateConfig`](./config.md). |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Method called before `initialize()` resolved. |

---

<div className="nu-author-card">
Enum values verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-10</strong>. Documented by the Native Update team.
</div>
