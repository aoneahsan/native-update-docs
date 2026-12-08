---
sidebar_position: 3
title: Live Update — Types
description: TypeScript type reference for the Live Update API of native-update. Field-by-field breakdown of BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, CheckForUpdateResult, DownloadUpdateOptions, ValidateOptions, ValidationResult, and DeleteOptions.
keywords: [native-update types, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — Types

Every TypeScript interface used by Live Update methods. Field tables list every property, the type, whether it is required, and what it means. Examples show realistic shapes — not invented values.

All types are exported from the package root:

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

Optional argument to [`sync()`](./methods.md#syncoptions). `channel` selects the channel for this check; `updateMode` is accepted for compatibility but does not cause Android or iOS `sync()` to install a bundle.

| Field | Type | Required | Description |
|---|---|---|---|
| `channel` | `string` | no | Override the configured channel for this sync only. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | no | Override the configured `updateStrategy` for this sync only. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

Return value of [`sync()`](./methods.md#syncoptions). The `status` field is the primary signal.

| Field | Type | Required | Description |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | yes | One of `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED`, `ERROR`. |
| `version` | `string` | no | Version of the new bundle (when applicable). |
| `description` | `string` | no | Server-provided release notes. |
| `mandatory` | `boolean` | no | `true` if the server marked this update mandatory. |
| `error` | `UpdateError` | no | Populated only when `status === ERROR`. |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

Required argument to [`download()`](./methods.md#downloadoptions). Use this when you want full control of which bundle gets fetched (typical for CI flows or external CDN sources).

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | `string` | yes | HTTPS URL of the bundle file. HTTP is rejected. |
| `version` | `string` | yes | Semver string identifying the bundle. |
| `checksum` | `string` | yes | Hex digest using the configured `checksumAlgorithm`. |
| `signature` | `string` | when `requireSignature: true` | Base64 signature over the signed bundle bytes. |
| `maxRetries` | `number` | no | Override the default retry count for this call. |
| `timeout` | `number` | no | Override the default timeout (ms). |

---

## `DownloadUpdateOptions`

Optional argument to [`downloadUpdate()`](./methods.md#downloadupdateoptions). All fields are optional; with no args the call defaults to "the latest version on the configured channel".

| Field | Type | Required | Description |
|---|---|---|---|
| `version` | `string` | no | Specific version to download. |
| `url` | `string` | no | Override the URL the server returned. |
| `checksum` | `string` | conditional | Required if `url` is overridden. |
| `signature` | `string` | conditional | Required if `url` is overridden and `requireSignature: true`. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | no | Per-call progress callback. Same payload as the `downloadProgress` event. |

---

## `BundleInfo`

The canonical "what is this bundle?" object. Returned by `download()`, `downloadUpdate()`, `current()`, and `list()`. Also passed to `set()`.

| Field | Type | Required | Description |
|---|---|---|---|
| `bundleId` | `string` | yes | Stable identifier for the bundle. The original (binary-shipped) bundle has `bundleId: 'default'`. |
| `version` | `string` | yes | Semver. |
| `path` | `string` | yes | Filesystem path to the unpacked bundle directory on the device. |
| `downloadTime` | `number` | yes | Unix milliseconds when the download completed. |
| `size` | `number` | yes | Bundle size in bytes. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | yes | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE`, or `FAILED`. |
| `checksum` | `string` | yes | The verified checksum of the on-disk bundle. |
| `signature` | `string` | no | Present when the bundle was signed. |
| `verified` | `boolean` | yes | `true` when checksum (and signature, if required) verification passed. |
| `metadata` | `Record<string, unknown>` | no | Free-form tag bag set by your backend (for example, release notes, author, build number). |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

Argument to [`delete()`](./methods.md#deleteoptions). At least one field should be set; passing an empty object is a no-op.

| Field | Type | Required | Description |
|---|---|---|---|
| `bundleId` | `string` | no | Delete this specific bundle. |
| `keepVersions` | `number` | no | Keep the N most recent bundles; delete the rest. |
| `olderThan` | `number` | no | Delete bundles whose `downloadTime` is before this Unix milliseconds value. |

---

## `LatestVersion`

Return value of [`getLatest()`](./methods.md#getlatest). All fields except `available` are populated only when an update exists.

| Field | Type | Required | Description |
|---|---|---|---|
| `available` | `boolean` | yes | `true` if the server has a newer version on the channel. |
| `version` | `string` | no | Semver of the latest version. |
| `url` | `string` | no | Bundle download URL. |
| `mandatory` | `boolean` | no | `true` if the server marked it mandatory. |
| `notes` | `string` | no | Release notes from the backend. |
| `size` | `number` | no | Bundle size in bytes. |
| `checksum` | `string` | no | Expected checksum (used by the next `downloadUpdate` call). |
| `signature` | `string` | no | RSA-SHA256 signature over the bundle. |
| `signatureAlgorithm` | `'RSA-SHA256'` | no | Wire signature algorithm. |
| `delta` | `DeltaUpdateInfo` | no | Verified patch metadata when a patch exists for the current bundle. |
| `held` | `boolean` | no | Since 4.2.0. `true` when the hosted service has a newer release but has paused delivery because the developer account is over its plan limits past the grace period. `available` stays `false`. |
| `heldMessage` | `string` | no | Since 4.2.0. The reason sent with `held`, ready to show to your users. |

---

## `CheckForUpdateResult`

Return value of [`checkForUpdate()`](./methods.md#checkforupdate). Adds the device's `currentVersion` so you can render a "X → Y" banner without an extra call.

| Field | Type | Required | Description |
|---|---|---|---|
| `available` | `boolean` | yes | `true` if the server has a newer version. |
| `latestVersion` | `string` | no | Semver from the server. |
| `currentVersion` | `string` | yes | Semver currently active on the device. |
| `url` | `string` | no | Bundle URL. |
| `mandatory` | `boolean` | no | Server-marked mandatory. |
| `notes` | `string` | no | Release notes. |
| `size` | `number` | no | Bytes. |
| `checksum` | `string` | no | Expected checksum. |
| `signature` | `string` | no | Expected signature (when signed). |
| `signatureAlgorithm` | `'RSA-SHA256'` | no | Wire signature algorithm. |
| `delta` | `DeltaUpdateInfo` | no | Patch metadata, including source version, URL, size, and checksums. |
| `held` | `boolean` | no | Since 4.2.0. A newer release (`latestVersion`) exists but delivery is paused by a billing hold on the developer account; nothing is downloaded. |
| `heldMessage` | `string` | no | Since 4.2.0. The reason sent with `held`. |

### `DeltaUpdateInfo`

| Field | Type | Required | Description |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | yes | Patch-format discriminator. |
| `fromVersion` | `string` | yes | Active bundle version the patch applies to. |
| `patchUrl` | `string` | yes | Short-lived signed HTTPS patch URL. |
| `patchSize` | `number` | yes | Patch bytes. |
| `patchChecksum` | `string` | yes | SHA-256 checksum of the patch document. |
| `targetChecksum` | `string` | yes | SHA-256 checksum the reconstructed ZIP must match. |

---

## `ValidateOptions`

Argument to [`validateUpdate()`](./methods.md#validateupdateoptions). Useful for re-checking a bundle on disk between download and apply.

| Field | Type | Required | Description |
|---|---|---|---|
| `bundlePath` | `string` | yes | Filesystem path to the bundle (typically `BundleInfo.path`). |
| `checksum` | `string` | yes | Expected checksum. |
| `signature` | `string` | no | Expected signature (when `requireSignature: true`). |
| `maxSize` | `number` | no | Reject if the on-disk bundle exceeds this many bytes. |

---

## `ValidationResult`

Return value of [`validateUpdate()`](./methods.md#validateupdateoptions). The per-aspect `details` lets you surface partial-failure UIs (e.g. "checksum OK but signature failed — was the wrong key used?").

| Field | Type | Required | Description |
|---|---|---|---|
| `isValid` | `boolean` | yes | `true` only if every requested check passed. |
| `error` | `string` | no | Human-readable failure summary when `isValid` is `false`. |
| `details.checksumValid` | `boolean` | no | Per-aspect result. |
| `details.signatureValid` | `boolean` | no | Per-aspect result. |
| `details.sizeValid` | `boolean` | no | Per-aspect result. |
| `details.versionValid` | `boolean` | no | Per-aspect result. |

---

<div className="nu-author-card">
Type definitions verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-10</strong>. Documented by the Native Update team.
</div>
