---
sidebar_position: 4
title: Architecture
description: A diagrammed walkthrough of how the native-update system is layered — the CLI, the backend, the SDK runtime, the platform-native modules, and the storage tier. Includes mermaid diagrams of the build-time, deploy-time, and runtime data flows.
keywords: [native-update architecture, ota system architecture, capacitor live update diagram, native-update data flow, ota trust boundaries]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Architecture

`native-update` is small as systems go — a CLI, an SDK, a backend, an object store — but the data flows cross a few trust boundaries and the timing of who-talks-to-whom matters for reasoning about failures. This page lays out the system in four diagrams: the build-time flow, the deploy-time flow, the runtime flow, and the trust boundaries that span all three.

The diagrams use [Mermaid](https://mermaid.js.org/) and render inline if your docs site has the plugin enabled (Docusaurus does via `@docusaurus/theme-mermaid`).

## The components

Five components participate. Each has one job; the seams between them are intentional.

The **CLI** runs on developer machines and in CI. It can bundle, sign and verify locally, then use a management access token to deploy through the backend. It never runs on a device.

The **backend** is whichever option you picked: the hosted Native Update service, or your own server speaking the same contract. It owns release metadata (which bundle is current for which channel), authentication (API keys for devices, a signed-in session for the dashboard), and analytics writes.

The **object store** holds the raw bundle ZIPs. The hosted service uses FilesHub; your own server can use any object store, such as S3 or R2, or local disk. Normal device downloads use a short-lived signed backend route. Hosted FilesHub objects are public, so a disclosed direct object URL is readable outside that route.

The **device SDK** is the JavaScript + native code running inside your Capacitor app. It calls the backend, downloads from the object store, verifies, stages, and applies. The TypeScript layer in `src/web.ts` runs in the WebView; the Kotlin layer in `android/src/main/java/com/aoneahsan/nativeupdate/*.kt` runs on Android; the Swift layer in `ios/Plugin/*.swift` runs on iOS.

The **dashboard** is the web frontend at `website/` that human operators use to upload bundles, manage rollouts, and watch analytics. It reaches the same backend through `/api/dashboard/*` with Sanctum authentication; device checks use `/api/v1/*` with app API keys.

## Build-time flow — what happens before a bundle reaches a device

```mermaid
flowchart LR
    DEV[Developer code]
    CI[CI runner]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(CI secrets:<br/>private key)]
    OUT[Signed bundle<br/>+ .sig sidecar<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|exit 0 on valid| OUT
```

The CI run takes the developer's source, builds the static web bundle (`yarn build`), then runs three CLI steps. Bundle create makes the ZIP + metadata + SHA-256 checksum. Sign reads the private key from the CI's secret manager (it never lands in the repo) and produces the `.sig` sidecar. Verify is a defensive release gate — if the public key in the repo doesn't match the private key in secrets, verify fails and the CI aborts before publishing a broken bundle.

The artifacts that come out of this flow are three files: the signed bundle ZIP, the `.sig` sidecar, and the metadata JSON. Nothing else needs to leave CI for the deploy step to work.

## Deploy-time flow — what happens when an authorized release publishes a bundle

```mermaid
sequenceDiagram
    autonumber
    participant CI as Release CLI
    participant BE as Backend API
    participant DB as Database<br/>(builds table)
    participant OS as Object store<br/>(FilesHub/S3/Drive)
    participant DASH as Dashboard

    CI->>BE: Management API upload<br/>{signed bundle, metadata, nu_pat token}
    BE->>BE: Hash uploaded bytes and validate metadata
    BE->>OS: Stream bundle bytes,<br/>visibility=public
    OS-->>BE: Storage URL + ID
    BE->>DB: INSERT build row<br/>(version, channel, storage_path,<br/>checksum, signature, is_active)
    DB-->>BE: build_id
    BE-->>CI: Upload job accepted; CLI waits for result
    Note over DASH: Operator opens dashboard
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: Build rows
    BE-->>DASH: Render build list
```

The management upload hashes the artifact, validates metadata, stores bytes, and creates a build record. The CLI uses a management access token; a device app API key cannot publish a build. If the caller supplies a signature, the hosted backend records it without verifying it against the caller's public key. The installed app verifies that signature before activation.

Two design choices to notice. First, update artifacts currently use public FilesHub objects. Normal device downloads go through a short-lived signed backend route, which authenticates and records the download. A leaked direct FilesHub object URL would bypass that route; the bundle signature protects integrity, not access to those bytes. Second, the installed app verifies the bundle signature before activation. The backend may sign with its own configured key when no caller signature is supplied, but it cannot verify a caller signature against an app's compile-time public key that it does not hold.

## Runtime flow — what happens when a device launches

This is the path most engineers care about. The SDK does ten things between launch and "user sees the new bundle":

```mermaid
sequenceDiagram
    autonumber
    participant APP as Your app code
    participant SDK as native-update SDK
    participant BE as Backend API
    participant OS as Object store
    participant FS as Local filesystem

    Note over APP,FS: First launch on installed binary
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read previously-staged bundle?
    FS-->>SDK: None (first run)
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: Update metadata
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET <signed downloadUrl>
    BE->>OS: Read stored bundle
    OS-->>BE: Bundle ZIP bytes
    BE-->>SDK: Bundle ZIP bytes (streamed)
    SDK->>SDK: SHA-256 check (rejects on mismatch)
    SDK->>SDK: RSA-SHA256 verify when required<br/>against the app's trusted public key
    SDK->>FS: Verify and store bundle as READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Verified bundle
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Mark bundle for next cold start
    Note over APP,FS: App process ends; user starts it again
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read pending bundle path
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Load staged WebView root<br/>from /bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Flip 1.4.0 from `pending` to `verified`
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

This example deliberately stages the bundle for the next cold start. The first launch checks, downloads and verifies it. The second launch applies it. `notifyAppReady()` confirms that the new bundle rendered successfully; two cold starts without confirmation trigger rollback. To apply immediately instead, call `applyUpdate(bundle.bundleId)` after download. That reloads the app in the current session.

## Trust boundaries

Every system has lines you can't cross without being a different actor. Knowing where they are makes "who can compromise what" much easier to reason about.

```mermaid
flowchart TB
    subgraph TRUSTED[Your control]
        DEV[Developer machine]
        CI[CI runner<br/>+ secret manager]
        BE[Backend server]
        DB[Database]
    end

    subgraph SEMI[Operated by you, exposed to attackers]
        OS[Object store]
    end

    subgraph DEVICE[End-user device]
        APP[Your app's WebView]
        NATIVE[Capacitor native layer]
    end

    subgraph HOSTILE[Hostile environment]
        NET[Network<br/>ISP, WiFi, captive portals]
    end

    DEV -->|push code| CI
    CI -->|signed bundle + .sig| BE
    BE -->|metadata write| DB
    BE -->|store bytes| OS
    BE -->|API contract| NET
    OS -->|bundle bytes via signed URL| NET
    NET -->|HTTPS-secured payloads| APP
    APP -->|bridge calls| NATIVE
```

The boundary between "your control" and "exposed" is the storage layer. Public FilesHub object URLs are directly readable if disclosed. The short-lived signed backend route protects the normal download path, while bundle signing lets the device reject altered bytes. Neither control makes a leaked public object URL private.

The boundary between the network and the device is HTTPS plus optional certificate pinning. Without pinning, a network operator with a valid TLS cert for your domain can MITM. With pinning ([SDK Reference → Security → Certificate Pinning](/reference/sdk/security/certificate-pinning)), the SDK refuses to talk to a server whose cert doesn't match a pinned hash — even a fully valid cert from a different CA gets rejected.

The boundary inside the device — between your WebView code and the Capacitor native layer — is the Capacitor bridge. The native layer calls the OS APIs for storage and networking. Android uses WorkManager for scheduled availability checks; iOS registers Background App Refresh. Your JS layer talks to native code through plugin methods, so treat the bridge methods as part of the app's trusted code.

## How the pieces version together

Two things move independently and you should know how:

The **native SDK version** is the plugin code compiled into the last installed store binary; changing Kotlin or Swift requires a new binary. JavaScript from a newer npm package can be part of a later web bundle, but it must remain compatible with the native code already installed. A native SDK fix therefore reaches devices through a new binary release.

The **backend version** moves whenever you redeploy (for your own server) or whenever the hosted service rolls out (you don't control this). The wire contract is the union of "what every SDK version expects" — backends never drop fields, only add. New fields the older SDK doesn't read are harmless; missing fields the older SDK expects break it.

The intersection rule: the backend must support the oldest SDK version still in active use on user devices. For most apps, that's app-store releases from the last 6–12 months. For enterprise apps with slower-updating user bases, it can be years. Plan accordingly when changing the wire contract — see [API Contract](/backend/api-contract).

## Where to go next

- [How OTA updates work](./how-ota-updates-work.md) — the lifecycle walkthrough that these diagrams animate.
- [Security model](./security-model.md) — the threats this architecture defends against.
- [Backend → API Contract](/backend/api-contract) — the exact wire format between SDK and backend.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
