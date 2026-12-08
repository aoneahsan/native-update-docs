---
sidebar_position: 5
title: Security model
description: The threat model native-update is designed to defend against, the three layers of defense it implements (transport, content, runtime), what's in scope and what isn't, and the operational practices the model assumes you follow.
keywords: [native-update security model, ota threat model, capacitor secure updates, native-update certificate pinning, ota three-layer security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Security model

OTA updates are an unusually high-value target. The path delivers code that runs with your app's permissions on user devices — compromise it and the attacker compromises every device that accepts a single bad bundle. `native-update` treats this seriously: every default is conservative, every check is layered, and every shortcut you might want to take is documented as a thing that should not exist in production.

This page is the threat model in prose. It covers what the system defends against, what it doesn't, and the operational practices the model assumes you follow. Read it in full before you ship.

## The threat model

Three classes of attacker matter for an OTA system. The system's defenses are calibrated to each.

**Class 1: passive network observer.** Someone watching the wire — an ISP, a captive portal operator, a coffee-shop WiFi sniffer. They can see the bytes you transmit but can't modify them in real time. Defense: HTTPS for every endpoint, no exceptions in production. The system handles this layer at the OS level (URLSession on iOS, OkHttp on Android, browser fetch on web); the SDK does no additional work here, and that's appropriate.

**Class 2: active network attacker.** Someone who can intercept and modify traffic — a hostile WiFi operator, an adversary with a valid TLS cert from a compromised CA, or malware that changed the device's certificate store. They can swap bundle bytes in transit. Bundle signing makes those bytes fail verification unless the attacker also has the signing key. Optional certificate pinning adds a TLS check against configured SHA-256 hashes of certificate-chain public keys (SPKI).

**Class 3: compromised infrastructure.** Someone with access to a CDN, object store or database can modify served bytes. Required bundle signing protects against a storage compromise when the private signing key stays outside that compromised tier. The host app must supply a trusted public key independently of the update response. A leaked signing key is a separate, more serious case.

The Class 1 defense depends on HTTPS configuration. The Class 2 and Class 3 content defense depends on required signatures and a trusted public key; certificate pinning is an optional additional transport check.

## The three layers

Defense in depth. Each layer catches a different attack class; even if one fails, the others hold.

### Layer 1 — Transport security

Use HTTPS for the update server and bundle URLs in production. The SDK enforces HTTPS for production update endpoints; the host app's platform transport settings also matter. The hosted check response mints a short-lived signed backend download URL. That route streams an underlying public FilesHub object, so the backend route's signature does not make the object private if its direct URL is disclosed.

Certificate pinning sits on top of HTTPS. The native SDK compares configured `sha256/<base64>` SPKI pins with public keys in the validated TLS certificate chain. A leaf or intermediate CA key can match. This can reject a replacement certificate from another CA even when the operating system trusts it. See [SDK Reference → Security → Certificate Pinning](/reference/sdk/security/certificate-pinning) for the configuration mechanics.

Pinning is opt-in because rotating every pinned key without an overlap can prevent old binaries from connecting. Keep a current and backup pin for each hostname. Pinning an intermediate CA key can survive leaf certificate renewal; pinning a leaf key narrows the trust boundary. Plan the overlap before a key rotation.

### Layer 2 — Content integrity

In a release build configured with a trusted public key and required signatures, the device checks SHA-256 over the bundle bytes for integrity and an RSA-SHA256 signature over those bytes for provenance before applying the bundle. Development builds can explicitly allow unsigned updates. A checksum alone does not authenticate the source because an attacker controlling both bytes and metadata can change both.

See [Bundle integrity and signing](./bundle-integrity-and-signing.md) for the full breakdown of what each check protects against and what they don't.

### Layer 3 — Runtime safety

Even a perfectly delivered bundle can crash your app. The runtime layer is the SDK's defenses against bad code (not against attackers): the `notifyAppReady()` heartbeat, the automatic crash rollback, the bundle history that lets the SDK revert to a known-good version.

The runtime layer makes a strict assumption: every bundle must call `notifyAppReady()` once it has booted. A bundle that reaches two cold starts in a row without the call is presumed crashed and rolled back on the next launch. This means **a bundle that breaks `notifyAppReady()` itself triggers a rollback** — the developer mistake of "I refactored the SDK init out of the boot path" auto-corrects to the previous bundle. Defense in depth includes defense against developer bugs, not just attackers.

## What's in scope

The system defends against:

Malicious bundle delivery over compromised networks (Layer 1 + 2).

Malicious bundle delivery from compromised CDNs / storage (Layer 2).

Malicious bundle delivery from compromised backends, as long as the private signing key is not also compromised (Layer 2).

Buggy bundles that crash your app on launch (Layer 3).

Replay of old bundles by an active attacker (the SDK refuses to install a bundle with a lower version than the currently-installed one).

Update selection is authorized through an app key. The normal hosted download route uses a signed URL bound to the selected build, app and checksum, and the backend enforces its configured expiry. The underlying FilesHub object is public, however: anyone with its direct URL can read it without the route's checks. The signed route protects ordinary device traffic; checksum and required signature verification protect installation integrity even if an object URL is disclosed.

Mass-API-key abuse — keys are rate-limited per-key (default 600 req / 15 min) plus route-level throttle as defense-in-depth.

## What's out of scope

Honesty about limits matters here. The system does NOT defend against:

**Compromise of the private signing key.** If your CI's secret manager leaks the private key, an attacker can sign bundles your devices accept. The mitigation is operational (HSMs, restricted CI access, audit logs, emergency rotation) — see [How-to: Rotate signing keys](/how-to/rotate-signing-keys).

**Compromise of your dashboard login.** A leaked dashboard session can upload or activate releases within that account's permissions. On the hosted service, Google sign-in and [Native Update two-step sign-in](/developers/two-step-sign-in) protect account access, sensitive actions require the applicable step-up, and admin actions are logged. On your own server, admin auth is yours to secure.

**Bundles that contain malicious-but-legitimately-signed code.** A disgruntled developer with CI access could push code that exfiltrates data; the signing model just confirms it came from your CI. The mitigation is code review of every release, branch protection on `main`, required reviewers on PRs touching anything that ships into a bundle.

**Sophisticated supply-chain attacks on dependencies.** A malicious npm package included in your `package.json` ends up in the bundle, signs cleanly, ships. The mitigation is `npm audit` / `yarn audit`, lockfile review, and tools like Socket / Snyk. Out of scope for this system.

**Compromise of the user's device itself.** A jailbroken iOS device or a rooted Android device can do anything the OS would normally prevent — modify the public key in the app binary, swap a verified bundle on disk, capture decryption keys. The SDK's keychain / keystore usage assumes a non-jailbroken device. For apps where this matters (financial, health), pair `native-update` with a jailbreak / root detection library and refuse to run when detected.

**Side-channel attacks on verification.** The SDK uses platform cryptographic APIs, but this project does not claim a side-channel audit or resistance to fault injection. Assess the device, OS and key-handling requirements for your threat model.

**Denial of service.** The system has rate limits but not anti-DDoS. A determined attacker can flood your update-check endpoint with junk traffic; that's a job for Cloudflare / AWS Shield / your CDN, not for `native-update`.

## The operational assumptions

The model only holds if you follow a few operational practices:

For caller-signed bundles, keep the private signing key in a controlled secret store such as CI and out of the repository, logs and messages. The hosted service can instead hold a server-managed signing key for bundles uploaded without a caller signature. Protect and rotate whichever private key your app's public key trusts.

The trusted public key supplied by the host app must match the key used to sign its bundles. Check a signed bundle against that key before publishing; see [Integrate with CI/CD](/how-to/ci-cd-github-actions).

`notifyAppReady()` is called in your app's boot path, on every launch, before any code path that could crash. Skip it and the SDK's automatic rollback kicks in after every install — users see no updates ever land.

API keys are scoped per-environment. Development keys for dev builds, production keys for production builds. A development key that ships in a production AppStore release is a leaked production credential.

Bundles are reviewed before release. The same PR-review discipline that gates your store releases gates your OTA releases. The signing key signs whatever you tell it to.

Updates to the app's `publicKey` config are reviewed extra carefully. Misconfiguring the public key in a fresh app-store release breaks OTA for every device that updates to it.

If any of these assumptions break, the model breaks accordingly. The system is not magic — it is a careful set of defaults that, followed correctly, defend against the realistic threats. Followed sloppily, it becomes much less useful.

## A note on regulated industries

Apps in financial, health, or government verticals usually have explicit compliance requirements that go beyond this model:

**Cryptographic-module requirements.** The project does not claim FIPS validation. If your deployment requires it, verify the exact device OS, cryptographic implementation and configuration independently.

**Audit trails.** The project does not claim SOC 2 or HIPAA certification. If a compliance audit depends on particular events or retention, verify the hosted service's actual records and controls before relying on them, or operate your own backend with the required audit trail.

**Air-gapped deployments.** Some regulated environments forbid devices from reaching the public internet. Your own server that implements the contract can run on a private network; the device-side SDK doesn't care whether `serverUrl` is `https://updates.example.com` or `https://internal.example.lan`.

## Where to go next

- [Bundle integrity and signing](./bundle-integrity-and-signing.md) — deep dive on the two-layer integrity model.
- [Architecture](./architecture.md) — the diagrams showing the trust boundaries this model enforces.
- [SDK Reference → Security → Overview](/reference/sdk/security/overview) — the runtime API for inspecting the security state on-device.
- [How-to: Rotate signing keys](/how-to/rotate-signing-keys) — the operational practice the model assumes you follow.
- [Two-step sign-in](/developers/two-step-sign-in) — the code after Google that guards your account, and what still asks for one.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
