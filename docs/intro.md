---
sidebar_position: 1
title: Introduction
description: "native-update is a Capacitor plugin for over-the-air web bundle updates, store update checks, in-app review prompts and background update checks."
keywords: [capacitor, native-update, OTA, live updates, hot reload, app updates, in-app updates, app review, code-push alternative]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Introduction

**`native-update` is a Capacitor plugin for over-the-air (OTA) web bundle updates, store update checks, native review prompts and background checks.** OTA can deliver compatible web assets without rebuilding the native binary. Native code changes still require a new store release. The SDK can use the hosted Native Update service or your own server implementing the documented HTTP contract.

The package lives on npm at [`native-update`](https://www.npmjs.com/package/native-update) and is built and maintained by the Native Update team. From 4.1.2 it ships under the proprietary Native Update License; earlier versions keep the license they were published with.

Not on Capacitor? The same account, plans and dashboard serve the [React Native SDK](/frameworks/react-native), the [Flutter SDK](/frameworks/flutter) and the native SDKs for [Android](/frameworks/native-android) and [iOS](/frameworks/native-ios). Each guide lists what it updates on which platform.

## What it does

| Capability | What it replaces | One-line summary |
|---|---|---|
| **Live OTA updates** | CodePush / EAS Update / cap-go.com | Push JS + asset bundles to installed apps; channels, signing, and rollback included. |
| **In-app store updates** | Hand-rolled version checks against `itunes.apple.com` and `play.google.com` | Wraps Google Play In-App Updates and the iOS App Store version check behind one API. |
| **App review prompts** | Hand-rolled `SKStoreReviewController` + Play Core wrappers | Triggers the native review sheet at the right moment with safe-by-default throttling. |
| **Background updates** | Hand-rolled WorkManager + BGTaskScheduler scheduling | Battery-aware, network-aware silent update checks with optional notifications. |

The package exposes these areas through one public API. Some settings and behavior differ between Android, iOS and web; check the relevant platform and [configuration reference](/reference/sdk/core/config) before release.

## Who it is for

- **Capacitor app teams** who want CodePush-like OTA on Capacitor 9 — without depending on Microsoft's deprecated AppCenter.
- **React, Vue, Angular, and vanilla-JS Capacitor apps** — the SDK is framework-agnostic; examples are framework-specific.
- **Teams that want to run their own update server** — the HTTP contract is fully documented, and the CLI writes a small Express server that answers it.
- **Teams that want a hosted service** — the same SDK talks to the hosted [Native Update service](https://nativeupdate.aoneahsan.com) with one config change.

## What it is not

Honesty matters more than marketing. Some explicit non-claims:

- **Not a full CodePush drop-in.** The HTTP contract is different. There is a [migration guide](/how-to/migrate-from-codepush).
- **Not the whole system on its own.** This SDK is one half. The other half is a server: the hosted Native Update service, or your own server that implements the documented contract.
- **Not an installer for native binary updates.** "App update" here means "ask the OS to update the binary via the App Store / Play Store" — not "download and install an APK on the user's behalf."
- **Not a replacement for App Store / Play Store review.** OTA updates are for compatible web assets in the existing app. Native code changes require a store submission. Review each store's current rules for the functionality and content you distribute.

## Architecture in 60 seconds

```mermaid
flowchart LR
    A[Your Capacitor app] -- check --> B[Update server]
    B -- bundle URL --> A
    A -- download + verify signature --> A
    A -- reload web view --> A
    C[CLI: bundle / sign / publish] --> B
    D[Dashboard] --> B
```

1. The CLI builds a bundle from your built web app (`dist/`, `build/`, etc.), strips dev junk, signs it with your private key, and uploads it.
2. Your app calls `NativeUpdate.checkForUpdate()` on launch or resume to check for an available bundle. The native background workers can also check availability on an OS schedule, but they do not run your JavaScript flow while the app is closed.
3. To install an available bundle, call `checkForUpdate()`, then `downloadUpdate()`, then `applyUpdate()`. The plugin downloads it over HTTPS and verifies its checksum and signature on-device with your public key before applying it.

## Where to go next

- **First time?** → [Installation](/getting-started/installation), then [Quick Start](/getting-started/quick-start) (5 minutes).
- **Already installed?** → the reference for [Live Update](/reference/sdk/live-update/overview), [App Update](/reference/sdk/app-update/overview), [App Review](/reference/sdk/app-review/overview) and [Background Updates](/reference/sdk/background-update/overview).
- **Choosing a backend?** → [Backend overview](/backend/overview).

---

## Frequently asked questions

### Is `native-update` an alternative to CodePush?

Yes. CodePush (now in maintenance mode under Microsoft AppCenter) shipped the same model: download a JavaScript bundle, verify it, swap it in. `native-update` ships the same flow on top of Capacitor 9 with a documented HTTP contract you control.

### Does it work on Capacitor 7 or 6?

The current major (`v5.x`) requires Capacitor 9. The plugin's peer dependency in `package.json` is `@capacitor/core ^9.0.0`. Earlier Capacitor majors are not supported by v5; use the matching earlier Native Update major until your app's native shell can be upgraded. For Capacitor 8, use `native-update@^4.4.7` (npm tag `capacitor8`).

native-update 4.x (Capacitor 8) gets security fixes only until 14 February 2027. After that it gets no releases; use native-update 5 with Capacitor 9.

### What does it cost?

The npm package is free to install and use in the apps you build, under the Native Update License. The hosted service at [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) has a Free plan and paid plans listed on its pricing page. You can also point the plugin at your own server that implements the documented contract; switching is one config change.

### Will Apple / Google approve apps that use this?

Store approval is a decision by Apple or Google for each app and release. This SDK is designed to update compatible web assets inside the existing app, but using it does not guarantee approval. Native code and capabilities still need a new store release. Check the [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) and [Google Play policies](https://play.google.com/about/developer-content-policy/) for your use case.

### Can I sign bundles?

Yes — and v5 requires signed updates by default. The CLI ships `keys generate`, `bundle sign`, and `bundle verify` commands. Every signer and verifier uses RSA-SHA256 (RSASSA-PKCS1-v1_5 with SHA-256); RSA 2048 and 4096-bit keys are supported. The on-device verification happens before the bundle is loaded.

### How do I roll back a bad update?

`NativeUpdate.reset()` rolls the device back to the bundle that shipped with the App Store / Play Store binary. Marking a bundle inactive in the dashboard or API prevents new downloads. It does not reset devices that already installed the bundle. Those devices need a local `reset()` or a corrective release; a failed-start rollback can also restore the previous working bundle.

### Where is the source code?

Native Update is a SaaS product, not open source. The published package, including its compiled code and type definitions, is on [npm](https://www.npmjs.com/package/native-update); the product source is private. This documentation site is the public reference.

---

<div className="nu-author-card">
<strong>About Native Update</strong>

Native Update and this documentation are built and maintained by the Native Update team. Questions or a gap in these docs? Reach us through the <a href="https://nativeupdate.aoneahsan.com/contact">contact page</a>.
</div>
