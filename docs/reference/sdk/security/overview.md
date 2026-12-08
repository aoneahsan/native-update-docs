---
sidebar_position: 1
title: Security — Overview
description: Security primitives in native-update — getSecurityInfo, SecurityConfig, certificate pinning, and the full UpdateErrorCode catalogue. Covers HTTPS enforcement, bundle signing, and input validation.
keywords: [native-update security, getSecurityInfo, SecurityConfig, certificate pinning, capacitor security, OTA security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Security — Overview

**The Security API of `native-update` exposes the active security posture of the plugin (`getSecurityInfo()`), lets you tighten transport security with certificate pinning (`CertificatePinning`), and surfaces a typed catalogue of error codes (`UpdateErrorCode`) so you can branch on specific failure modes.** Bundle signing and checksum verification are also part of the security story but are configured under [`LiveUpdateConfig`](../live-update/config.md) — not the security block — because they are bundle-lifecycle concerns.

This page is the mental model. Follow the linked pages for the full reference:

- [Error codes](./error-codes.md) — the complete `UpdateErrorCode` catalogue with what each code means and how to react
- [Certificate pinning](./certificate-pinning.md) — `CertificatePinning` and `CertificatePin` types with a working pin-extraction recipe

## Security model in three layers

The plugin's security posture is layered. Each layer can be configured independently; they compose.

| Layer | What it protects | How to configure |
|---|---|---|
| **Transport** (HTTPS, certificate pinning) | Network-level attacks — MITM, DNS hijack, malicious Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Bundle integrity** (checksums) | Differences between downloaded bytes and the checksum in update metadata | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Bundle authenticity** (signatures) | Verification against the signing key trusted by the host app | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) + `publicKey` |

A checksum detects a mismatch with the metadata received from the backend; it does not independently prove who chose those bytes. When signature verification is enabled, a valid signature ties the bundle to the private key matching the host app's trusted public key. A server-managed signing key puts the backend inside that trust boundary.

## What `getSecurityInfo()` returns

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

Inspection call for the plugin's reported security settings. Check your actual initialization settings and a device verification result when assessing an integration; this response alone does not prove every download was verified.

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| Field | Type | Description |
|---|---|---|
| `enforceHttps` | `boolean` | `true` if HTTP URLs are rejected. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Pin configuration. `enabled: false` if disabled. |
| `validateInputs` | `boolean` | Reports the input-validation setting; `true` is the current default. It is not a guarantee that every caller-supplied value was checked. |
| `secureStorage` | `boolean` | Reports the native secure-storage capability. Android's helper encrypts values with an AndroidKeyStore AES-GCM key before storing them in private preferences; iOS has a Keychain helper. This does not mean every SDK state value uses that helper. |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

Pass under the top-level `security` key in `PluginInitConfig`.

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

| | |
|---|---|
| Type | `boolean` |
| Default | `true` |

Every server, bundle, and patch URL is required to use HTTPS. Setting this field to `false` is rejected;
use a trusted local TLS endpoint or tunnel during development.

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

| | |
|---|---|
| Type | [`CertificatePinning`](./certificate-pinning.md) |
| Default | `{ enabled: false, pins: [] }` |

When `enabled: true`, the native SDK compares `sha256/<base64>` hashes of public keys (SPKI) in the validated TLS certificate chain with `pins`. See [Certificate pinning](./certificate-pinning.md) for extraction and rotation.

### `validateInputs`

| | |
|---|---|
| Type | `boolean` |
| Default | `true` |

The native security manager provides URL and path validation, and bundle handling checks archive entries and size limits. `getSecurityInfo()` currently reports this field as `true`; validate the specific data path you rely on rather than treating that flag as proof that every bridge argument is checked.

### `secureStorage` *(deprecated)*

| | |
|---|---|
| Type | `boolean` |
| Default | `true` (always) |

Deprecated since v2. The setting cannot disable the native secure-storage helper:

- **Android** — values written through the helper are AES-GCM encrypted with an AndroidKeyStore key, then stored in private `SharedPreferences`.
- **iOS** — values written through the helper use Keychain; the plugin also stores non-secret bundle state in `UserDefaults`.
- **Web** — inspect the host app's configuration and storage paths separately; this native capability flag does not describe browser persistence.

Setting this to `false` is ignored.

### `logSecurityEvents`

| | |
|---|---|
| Type | `boolean` |
| Default | `false` |

When enabled, native security managers can emit local diagnostics for supported validation failures. This flag does not send telemetry to your monitoring service, and it does not guarantee an event for every security failure. Keep logs free of API keys and bundle secrets.

---

## Recommended production posture

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

And under `LiveUpdateConfig`:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## Threat model coverage at a glance

| Threat | Mitigation |
|---|---|
| MITM on update download | HTTPS; optional certificate pinning if you can operate pin rotation safely |
| Compromised CA issues a rogue cert for your update domain | Correctly configured certificate pinning can narrow accepted TLS keys |
| Server compromise pushes a malicious bundle to one channel | Caller-signed bundle verification can reject it if the signing key stays outside that server; server-managed signing does not provide that separation |
| Bit-flip / partial download | Checksum verification (always on) |
| Path traversal in bundle ZIP entry | Always-on archive sanitisation; throws `PATH_TRAVERSAL` |
| Bundle exceeds disk budget | `maxBundleSize` cap; throws `SIZE_LIMIT_EXCEEDED` |
| Plain HTTP URL slipped into config | `enforceHttps` rejects with `INSECURE_URL` |
| Signing key compromised | Key rotation — issue new key, re-sign bundles, ship updated `publicKey` in next binary |
| Replay of old (vulnerable) bundle | Server-side: refuse to serve a downgrade. The web update manager checks the active version and a persisted highest-applied version for the channel; there is no `LiveUpdateConfig.allowDowngrade` switch. |

## Frequently asked questions

### Can I disable signature verification temporarily for a hotfix?

You should not. The defence-in-depth value of signature verification comes from being unconditional. If your CI signing pipeline is broken, fix it — do not bypass verification on devices.

### How do I rotate the signing key without breaking older app versions?

The current app configuration accepts one OTA bundle-signing public key. To rotate it, publish a new binary carrying the new key and keep signing releases for older binaries with their existing key until they have moved to the new binary. The full process is in [Rotate signing keys](/how-to/rotate-signing-keys).

### Does certificate pinning break my app when the cert is renewed?

Only when no configured SPKI pin matches the validated chain. A renewed leaf certificate may keep the same public key; an intermediate CA pin may also survive leaf renewal. Ship at least one backup pin in the binary and plan key rotation before retiring the old key.

### What happens if a user's clock is wildly wrong?

Signature and checksum verification do not depend on time. TLS certificate validation does — if the user's clock is years off, HTTPS will refuse to connect. The SDK does nothing to mask this; the user must fix their clock.

### Are bundles encrypted at rest on the device?

Bundle archives are stored under your app's sandboxed data directory (Android internal storage, iOS app container) which is encrypted at rest by default on modern OS versions (iOS 8+, Android 7+ with Direct Boot). The SDK does not add an extra encryption layer because it would not meaningfully improve the security model — anyone who can read your sandboxed data has already compromised the OS sandbox.

### Where does telemetry from `logSecurityEvents` go?

To the configured logger (`enableLogging`). The SDK does not phone home — no third-party telemetry. You wire the logger to wherever your own monitoring (Sentry, your backend, etc.) lives.

---

<div className="nu-author-card">
Reference pages by the Native Update team. Source of truth: <code>src/definitions.ts</code> in the plugin repo. Spot a discrepancy? <a href="https://nativeupdate.aoneahsan.com/contact">Tell us</a>.
</div>
