---
sidebar_position: 3
title: Security — Certificate Pinning
description: Reference for the CertificatePinning and CertificatePin types in native-update plus a working OpenSSL recipe to extract SHA-256 pins from your update server's TLS certificate.
keywords: [certificate pinning, native-update TLS, CertificatePin, SHA-256 pin, update server pinning, MITM defence]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Security — Certificate Pinning

**Certificate pinning binds your app to one or more public keys in the server's TLS certificate chain.** Configure it under `SecurityConfig.certificatePinning` in your `PluginInitConfig`. The native SDK compares `sha256/<base64>` SPKI hashes, rather than fingerprints of the complete certificate.

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## Types

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `enabled` | `boolean` | yes | Master switch. `false` disables pinning even if `pins` is non-empty. |
| `pins` | `CertificatePin[]` | yes | One entry per pinned hostname. Multiple pins per hostname are allowed (and recommended). |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `hostname` | `string` | yes | Exact hostname to pin (no wildcards, no port). Matched against the URL host of every request. |
| `sha256` | `string[]` | yes | One or more SHA-256 SPKI hashes in `sha256/<base64>` format, from a leaf or intermediate certificate in the validated chain. |

**Always pin at least two values per hostname** — the active certificate and a backup. Without a backup, your next certificate renewal breaks your app for everyone on the old binary.

---

## Extract a SHA-256 pin from your server

Use OpenSSL to dump the certificate, extract the public key, hash it, and base64-encode. Run against your live server:

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

Prefix the output with `sha256/` for the config value. Repeat for a backup public key, such as the current intermediate CA or another leaf key you can deploy.

For a multi-cert chain, run against each cert in the chain (`openssl s_client -showcerts`) and pick the one(s) you want to pin. Pinning the **leaf public key** is most restrictive; renewal only changes the pin if the key changes. Pinning an **intermediate public key** is more permissive and can survive leaf-key rotation.

---

## Sample configuration

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

When a connection fails the pin check, the SDK throws `INVALID_CERTIFICATE`. With `logSecurityEvents: true`, the failure is logged with the offending hostname (but never the bytes of any cert).

---

## Operational checklist

A pinning rollout that goes wrong locks every user out of updates until they install a new binary. Three habits prevent that:

1. **Pin two public keys from day one.** Use the active leaf and a backup key, or a stable intermediate and its planned replacement.
2. **Plan certificate and key rotation.** A renewed leaf can keep the same public key; a changed key needs a matching pin already shipped in the app. Check the full validated chain before removing an old pin.
3. **Ship pin changes in a versioned binary.** When you rotate a pin, ship the new pin in your next App Store / Play Store release **before** you retire the old certificate. Devices on older binaries continue to work because the old cert is still valid.

Pinning makes certificate rotation an app-release concern. Test the backup pin and keep a way to ship a new binary if both pins become invalid.

---

## When NOT to use pinning

- **You don't control the certificate.** If your update server's cert is renewed by a third-party CDN whose cert rotation you cannot predict, pinning will eventually break. Either pin the CDN provider's documented intermediate (some publish stable intermediates for this purpose) or skip pinning.
- **You're in early development.** Pinning a localhost dev cert is more friction than security. Set `enabled: false` until your production server is up.
- **Your threat model does not include CA compromise.** For most apps, `enforceHttps: true` plus bundle signature verification is enough. Add pinning when you have a specific reason.

## Frequently asked questions

### Can I pin to a Let's Encrypt certificate?

Yes. The pin covers the certificate's public key, not its expiry date. A renewed Let's Encrypt certificate can keep the same key and pin; a new key needs a matching pin already shipped in the app. Some teams pin a validated intermediate instead, accepting broader trust. Check the actual chain and your key-rotation plan before choosing.

### What if a pin check fails — does my app crash?

No. The SDK throws `INVALID_CERTIFICATE` from the call that triggered the network request. Your code catches it and decides — typically you fall back to "we cannot verify the server right now; try again later" UI rather than blocking the user from using the app.

### Can I use HPKP-style report URIs?

The plugin does not implement HPKP report-uri reporting. Use `logSecurityEvents: true` and forward the resulting log entries to your own monitoring instead.

### Does pinning protect bundle integrity?

Pinning restricts which TLS public keys the app accepts for its update connection. It does not prove that a server or storage provider supplied the bundle you intended. The checksum detects changes relative to update metadata; a signature verified against a trusted app key can authenticate the bundle bytes when signature verification is configured.

### Will pinning break under a network captive portal?

Yes — captive portals MITM the connection by design, so a pin check fails. The user must accept the captive portal in a browser and reconnect before the next update check. Treat captive-portal-induced `INVALID_CERTIFICATE` errors the same as `NETWORK_ERROR` in your retry logic.

---

<div className="nu-author-card">
Reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-11</strong>. Documented by the Native Update team.
</div>
