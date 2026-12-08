---
sidebar_position: 2
title: Bundle integrity and signing
description: A conceptual explanation of the two-layer integrity model native-update uses for OTA bundles — SHA-256 for transit integrity and RSA-SHA256 signing for source authentication. Covers what each layer protects against, the trust chain, and the threats the model does not address.
keywords: [bundle integrity, ota bundle signing, sha-256 checksum capacitor, rsa-sha256 signature, native-update trust chain]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Bundle integrity and signing

In a release build configured with a trusted public key and required signatures, the SDK checks both the bundle checksum and its RSA-SHA256 signature before installation. Development builds can explicitly allow unsigned updates. This page explains what each check proves and where the trust boundary sits.

The TL;DR is that the SHA-256 checksum proves nothing was corrupted between server and device, and the RSA-SHA256 signature proves the bundle was produced by an entity holding your private key. The two together rule out a large class of supply-chain attacks but do not rule out everything — read to the end for the limits.

## The two layers in plain language

Imagine a sealed envelope inside a tamper-evident bag.

The envelope is the SHA-256 checksum. Anyone can compute it; anyone can verify it. If the bytes you received hash to the same value the server claimed, the envelope was not opened in transit. But anyone can write a new envelope around new contents — the envelope alone proves nothing about who sent the letter.

The tamper-evident bag is the RSA-SHA256 signature. Its stamp can only be made by someone holding the private key. The device verifies it using a trusted public key supplied by the host app, normally bundled with the released binary. If verification succeeds, the bytes came from an entity holding that private key. A public key supplied alongside an untrusted bundle would not establish that trust.

The metaphor breaks down a little — in practice the signature covers the same bytes the checksum does, so the "envelope inside a bag" is more like one wax seal that does double duty. But the mental model of "transit integrity vs source authentication" is exactly right, and the two checks fail in different ways for different reasons.

## What SHA-256 alone protects against

SHA-256 by itself is enough to detect:

**Bitflips, byte truncation, and other transmission errors.** A corrupted TCP segment, a flaky wireless link, a hard-drive cosmic-ray hit on the way to disk — any single-bit corruption changes the hash to something completely different. The check catches all of these before the SDK tries to apply a half-broken bundle.

**Malicious bundle swaps on uncontrolled CDNs.** If your backend stores bundles on a third-party CDN you don't operate, and an insider at that CDN swaps your bundle for malware, the new bundle's checksum will not match the checksum your backend originally computed. The SDK rejects the swap.

**Server-side bundle confusion.** If your backend has a bug where it serves bundle 1.4.0's bytes when the metadata says 1.4.1, the SDK's local hash computation will mismatch and the install fails with a clear error.

The hash check is streamed and catches corruption before the bundle is installed. Its duration depends on the bundle and device.

## What SHA-256 does NOT protect against

A determined attacker can swap your bundle for malware AND swap the server's claimed checksum to match. The SDK trusts the server when it says "this bundle should hash to X." If the attacker compromised the server enough to swap the bundle, they can swap the checksum too. SHA-256 alone is integrity but not authenticity.

This is where signing comes in.

## What RSA-SHA256 signing adds

In the caller-signed mode, CI computes the signature over the bundle bytes with a private key held in its secret manager. The app supplies the matching trusted public key to the SDK. In the server-managed mode, the hosted service signs with its own key instead, and the app must trust that key. To produce a signature that verifies, an attacker needs the private key matching the app's trusted public key.

That's a stronger guarantee than "the server says these bytes are okay." In caller-signed mode, a compromised CDN, storage operator, backend or network cannot forge a bundle without the separate private key. In server-managed mode, a compromise of the signing service or its key can produce bundles the device accepts; the server is inside the signing trust boundary.

The trust boundary follows the private key. With caller signing, that can be your CI secret manager, separate from the hosted backend. With server-managed signing, it includes the hosted signing service. A storage-only compromise cannot forge a valid signature in either mode.

## The trust chain in detail

Five entities participate in the trust chain. Each one knows something the others might not.

The **device** uses the trusted public key supplied by its host app configuration, typically bundled with the released app. It does not take that trust key from the same untrusted update response as the bundle. It verifies that the signature was produced by the matching private key.

In caller-signed mode, **CI** holds the private key through your team's secret manager, signs each bundle and emits the `.sig` sidecar. In server-managed mode, the hosted service holds and uses a separate signing key.

The **backend** holds the bundle bytes and signature. When the caller supplies a detached signature, the hosted service records it without verifying it against the app's trusted public key: that key is supplied by the host app and is not registered with the hosted service. A bad signature can therefore be uploaded, but a correctly configured device rejects it. If the app has a server-managed signing key and the caller supplies no signature, the server can sign the bundle instead; devices must trust the matching server key for that mode.

The **CDN / object store** holds the bundle bytes. The hosted check response gives the device a short-lived signed backend download route, which streams the FilesHub object. The underlying FilesHub update object is public; a direct FilesHub URL is readable if disclosed, bypassing the backend route's expiry and access gate. The store does not need the private signing key; changing its bytes alone cannot produce a bundle a device with required signature verification accepts.

The **network** (anyone between device and CDN — ISPs, WiFi operators, captive portals, government intermediaries) sees the bundle bytes in transit. Without TLS pinning, a malicious intermediary can swap the bytes — but the swap fails signature verification on the device. With certificate pinning (see [SDK Reference → Security → Certificate Pinning](/reference/sdk/security/certificate-pinning)), even the swap attempt fails earlier, before the bytes reach the SDK.

The model holds while the private key trusted by the app remains controlled, whether it is held by CI or by the hosted signing service. Key rotation and leak response protect that boundary. See [How-to: Rotate signing keys](/how-to/rotate-signing-keys).

## What signing does NOT protect against

This is the section most people skim and then regret skimming. The signature model defeats a large class of attacks but is silent on others. Be honest about the limits.

**Compromise of the private key itself.** If someone exfiltrates your private key, they can sign bundles your devices accept. The signing model offers no defense against this — the model assumes the key is secret. The mitigation is operational: store the key in a hardware security module (HSM), restrict CI access, audit access logs, plan for emergency key rotation. The [Rotate signing keys](/how-to/rotate-signing-keys) how-to walks through the emergency-revoke path.

**Buggy bundles.** A signed bundle that crashes your app on launch verifies just fine — the signature only attests to provenance, not correctness. A device can revert after missed `notifyAppReady()` calls, and the dashboard can stop further delivery. Stopping delivery does not revert devices that already installed the bundle. Signing has nothing to say here.

**Replay of an old signed bundle.** An attacker who saved an old bundle can serve it later, and its signature still verifies. The SDK has no built-in signature expiry. Version checks reject an older bundle during normal update selection. The hosted backend's signed download URL expires after its configured lifetime, normally 30 minutes, but that expiry does not protect a disclosed public FilesHub object URL. Do not treat URL expiry as a substitute for version and signature checks.

**The CDN-but-not-the-bundle-store case.** If your CDN is compromised and serves the wrong bundle bytes, the SDK catches the swap via SHA-256 mismatch. If your CDN AND your backend's claimed checksum are both compromised — the attacker swapped both — the SDK then falls back to signature verification, which catches it because the swapped bytes don't verify under your public key. Layered defenses are intentional.

**A leaked-but-unrevoked old key.** If a private key leaks, devices currently running app-store binaries built BEFORE you rotated still trust that key. There is no way to push a "revoke this public key" message to those devices outside of an app-store binary update. The mitigation is to ship the rotated app-store binary fast — see the emergency-revoke section of [Rotate signing keys](/how-to/rotate-signing-keys).

**Native code injection.** OTA bundles cannot contain compiled native code (iOS sandboxing prevents it; Android doesn't load native libraries from app-data). Signing is irrelevant to this constraint — the constraint sits at the OS level. Don't try to smuggle a `.dylib` or `.so` into a bundle; the install will fail when the OS refuses to load it. For native code changes, ship an app-store binary update.

## Algorithm choices

The plugin uses RSA-SHA256 today. The choice is driven by three factors:

RSA-SHA256 is supported by the Node, Android, iOS and OpenSSL implementations used by this project. A different algorithm would need support in the signer and every device verifier.

RSA-SHA256 signatures are deterministic. Two signings of the same bundle with the same key produce the same signature. This makes CI builds reproducible and lets you sanity-check the signing step (sign twice; compare bytes). Probabilistic schemes (ECDSA) would require comparing against the public key, not bytes.

The signature size penalty is negligible. An RSA-4096 signature is 512 bytes; an RSA-2048 signature is 256 bytes. Either is dwarfed by the bundle ZIP itself (typically multi-megabyte). Signature size only matters for ultra-bandwidth-constrained use cases that don't apply to mobile OTA.

No other signature algorithm is accepted by v5. Use RSA-4096 for new projects or RSA-2048 where signing and verification latency matters more; both use RSASSA-PKCS1-v1_5 with SHA-256.

## What you should walk away with

Three takeaways are worth memorizing:

The SHA-256 hash proves transit integrity. The RSA-SHA256 signature proves source authenticity. Neither alone is sufficient; both together cover the realistic threat model for OTA bundles.

The whole trust model hinges on the private signing key staying controlled. Restrict access, monitor its use and plan rotation according to where that key is held.

Signing helps the device reject bytes that were not signed by the holder of your private key. It cannot tell whether code signed by that holder is safe or works correctly. Pair signing with rollback, monitoring, and rollouts to catch bad releases.

## Where to go next

- [Security model](./security-model.md) — the full three-layer security architecture.
- [SDK Reference → Security → Certificate Pinning](/reference/sdk/security/certificate-pinning) — adds transport-layer integrity on top of bundle-layer integrity.
- [Rotate signing keys without breaking active bundles](/how-to/rotate-signing-keys) — the operational side of key management.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
