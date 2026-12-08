---
sidebar_position: 2
title: Core — Config (PluginInitConfig)
description: Field-by-field reference for PluginInitConfig — the single configuration object passed to NativeUpdate.initialize() at app boot. Covers every flag across server, security, live-update, app-update, and review settings.
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update config, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — Config (`PluginInitConfig`)

`PluginInitConfig` is the flat configuration object passed to [`NativeUpdate.initialize()`](./lifecycle.md#initialize). Its fields span server connectivity, security, live updates, app updates, and review fallback. The TypeScript fields are optional, but a working hosted update flow needs `appId`, `serverUrl`, `apiKey`, and a signing `publicKey`.

```typescript
import type { PluginInitConfig } from 'native-update';
```

For feature-area-specific configs (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig`, `SecurityConfig`), see their dedicated reference pages. `initialize()` accepts flat `PluginInitConfig` fields; `configure()` can convert a separate `UpdateConfig` shape before initialization.

On Android from 5.0.1, the plugin also reads `plugins.NativeUpdate` from `capacitor.config.ts`. A complete native block starts the plugin before JavaScript runs; `initialize()` can override its values per field. The block is compiled into the app, so restrict the app API key to that Android package and signing certificate. Web builds use the values passed to `initialize()`.

---

## Server & connection

### `appId`

| | |
|---|---|
| Type | `string` |
| Required | **yes** |
| Default | — |

The UUID issued for the app by the Native Update backend. This identifies the app whose bundles the device may download. It is separate from the native package ID in `capacitor.config.ts`.

### `serverUrl`

| | |
|---|---|
| Type | `string` |
| Required | yes for production |
| Default | — |

HTTPS origin of your update server. Plain HTTP is rejected at startup.

### `baseUrl`

| | |
|---|---|
| Type | `string` |
| Required | no |
| Default | falls back to `serverUrl` |

Legacy alias for the update server URL. Use `serverUrl` for the current SDK. Bundle download URLs come from the update response and are checked against `allowedHosts` when configured.

### `apiKey`

| | |
|---|---|
| Type | `string` |
| Required | yes (when using the hosted service, or your own server if it enforces keys) |
| Default | — |

App-bound API key issued by the Native Update dashboard (or by your own server, if you run one). Sent as the `X-API-Key` header on every request to the backend.

:::warning Not persisted separately
The plugin does **not** store the API key in its own preferences. Pass it on each web boot, or include it in the Android Capacitor config block. Treat it as a client credential and apply dashboard restrictions.
:::

### `allowedHosts`

| | |
|---|---|
| Type | `string[]` |
| Required | no |
| Default | `[]` (every HTTPS host accepted) |

Allow-list of hostnames for bundle and delta-patch downloads. Non-empty values are matched against every download URL; mismatches throw `INSECURE_URL`. Server configuration is locked after initialization and `setUpdateUrl()` is a deprecated no-op.

---

## Live update behaviour

These flat fields configure the Live Update flow when passed to `initialize()`. The separate [`LiveUpdateConfig`](../live-update/config.md) shape can be supplied through `configure({ liveUpdate: ... })` before initialization.

### `channel`

| | |
|---|---|
| Type | `string` |
| Required | no |
| Default | `'production'` (server-side convention) |

Release channel the device tracks.

### `autoCheck`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

Compatibility flag. The native `sync()` method does not schedule a repeating check. Call `checkForUpdate()` from app launch or resume when you need a foreground result.

### `autoUpdate`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

This legacy option is retained in the configuration shape. Android and iOS `sync()` return a check result without downloading; use `downloadUpdate()` and `applyUpdate()` for a cross-platform installation flow.

### `updateStrategy`

| | |
|---|---|
| Type | `UpdateStrategy` |
| Required | no |
| Default | `'background'` |

Compatibility setting. The native `sync()` method only checks availability; your app explicitly downloads and applies a selected bundle.

### `requireSignature`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `true` |

Signed updates are the default. Disabling them also requires `allowUnsignedDevelopmentUpdates: true`, and native release builds ignore that development escape hatch. See [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature).

### `checksumAlgorithm`

| | |
|---|---|
| Type | `ChecksumAlgorithm` |
| Required | no |
| Default | `'SHA-256'` |

See [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm).

### `publicKey`

| | |
|---|---|
| Type | `string` (PEM-encoded) |
| Required | when `requireSignature: true` |
| Default | — |

Public key used to verify bundle signatures.

### `checkInterval`

| | |
|---|---|
| Type | `number` (**milliseconds**) |
| Required | no |
| Default | `86400000` (24 hours in the shared config) |

:::warning Check scheduling
`PluginInitConfig.checkInterval` and `LiveUpdateConfig.checkInterval` use milliseconds in the shared configuration. Neither schedules native Live Update checks. `BackgroundUpdateConfig.checkInterval` is a separate scheduler setting; see its reference for platform behaviour. Call `checkForUpdate()` at app start or resume for a predictable foreground check.
:::

---

## Download tuning

### `maxBundleSize`

| | |
|---|---|
| Type | `number` (bytes) |
| Required | no |
| Default | `100 * 1024 * 1024` (100 MB) |

Hard cap on bundle size. Bundles larger than this throw `SIZE_LIMIT_EXCEEDED` regardless of platform caps.

### `maxUncompressedBundleSize`

| | |
|---|---|
| Type | `number` (bytes) |
| Required | no |
| Default | `500 * 1024 * 1024` (500 MB) |

Caps the total extracted ZIP size to prevent zip-bomb expansion.

### `enableDeltaUpdates`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `true` |

Accept verified `NUDELTA/1` patches with automatic signed-full-bundle fallback.

### `downloadTimeout`

| | |
|---|---|
| Type | `number` (milliseconds) |
| Required | no |
| Default | `30_000` (30 s) |

Timeout for individual download requests.

### `retryAttempts`

| | |
|---|---|
| Type | `number` |
| Required | no |
| Default | `3` |

Number of retry attempts for failed downloads.

### `retryDelay`

| | |
|---|---|
| Type | `number` (milliseconds) |
| Required | no |
| Default | `1_000` (1 s) |

Delay between retry attempts.

### `cacheExpiration`

| | |
|---|---|
| Type | `number` (milliseconds) |
| Required | no |
| Default | `86_400_000` (24 h) |

How long downloaded-but-not-applied bundles are kept in the device cache before garbage collection.

---

## Security & validation

### `enableSignatureValidation`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `true` |

Master switch for signature validation. The more granular `requireSignature` (above) is the recommended way to control this; this field exists for backwards compatibility.

### `security`

| | |
|---|---|
| Type | [`SecurityConfig`](../security/overview.md) |
| Required | no |
| Default | `{ enforceHttps: true, validateInputs: true }` |

Nested security configuration. See [Security — Overview](../security/overview.md).

---

## Filesystem / preferences injection

### `filesystem`

| | |
|---|---|
| Type | `typeof Filesystem` from `@capacitor/filesystem` |
| Required | no (auto-detected) |
| Default | imported lazily |

Inject your `@capacitor/filesystem` instance to control which filesystem implementation the plugin uses. Useful for tests with a mock filesystem. Most apps leave this `undefined`.

### `preferences`

| | |
|---|---|
| Type | `typeof Preferences` from `@capacitor/preferences` |
| Required | no (auto-detected) |
| Default | imported lazily |

Same as `filesystem` but for `@capacitor/preferences` (used for plugin state persistence).

---

## Native app-update / review

### `appStoreId`

| | |
|---|---|
| Type | `string` |
| Required | yes for iOS App Update / App Review |
| Default | — |

Numeric App Store ID for the iOS binary. See [`AppUpdateConfig.appStoreId`](../app-update/config.md).

### `packageName`

| | |
|---|---|
| Type | `string` |
| Required | yes for Android App Update / App Review |
| Default | none; set it to your Android package name for store flows |

Java-style package name. See [`AppUpdateConfig.packageName`](../app-update/config.md).

### `webReviewUrl`

| | |
|---|---|
| Type | `string` |
| Required | recommended for cross-platform coverage |
| Default | — |

Fallback review URL for platforms without a native in-app review API. See [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl).

---

## Logging

### `enableLogging`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

When `true`, the SDK emits structured debug logs through the configured logger. Pair with `SecurityConfig.logSecurityEvents` for security-specific events.

```typescript
enableLogging: import.meta.env.DEV
```

---

## Recommended production config

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
Config reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-12-03</strong>. Documented by the Native Update team.
</div>
