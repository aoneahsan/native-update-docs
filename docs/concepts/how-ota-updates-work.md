---
sidebar_position: 1
title: How OTA updates work
description: A conceptual walkthrough of the over-the-air update lifecycle in native-update, from the moment you push a release to the moment the user sees the new bundle. Covers bundle creation, delivery, sync, verification, atomic apply, and rollback.
keywords: [how ota updates work, capacitor ota internals, native-update lifecycle, bundle apply atomic swap, over-the-air update explained]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# How OTA updates work

An over-the-air update is the trick of replacing the web assets that ship inside a Capacitor app — HTML, CSS, JavaScript, fonts, images — without going through the App Store or Play Store. The native shell stays put; only the JavaScript layer changes. This page explains how `native-update` does that, end to end, so you can reason about edge cases and failure modes without grepping the SDK source.

The high-level loop is short to describe and long to implement well: package, sign, upload, deliver, download, verify, stage, atomically swap on next launch, observe for crashes, rollback if needed. Each of those words covers a real engineering decision.

## The five moving parts

OTA updates involve five components, not the one or two you might expect:

The first is the **CLI**, which runs on your build machine and on CI. Its job is to take a built web directory (`./dist`, `./www`, whatever) and produce two artifacts: a deterministic ZIP and a sidecar signature file. Nothing in the runtime SDK knows about the ZIP-creation step — that's compile-time work.

The second is your **backend** — the hosted Native Update service, or your own server that speaks the contract. It receives the bundle and an optional caller signature, stores the bytes, and exposes a metadata endpoint that selects an active bundle for the device. The hosted check response supplies a short-lived signed backend download URL. That route streams an underlying public FilesHub object; its direct URL is readable if disclosed.

The third is the **device-side SDK**, running inside your app's WebView. It calls the backend, downloads bundles, verifies them, stages them on disk, swaps the active bundle on next launch, and reports the outcome back to the backend.

The fourth is the **host operating system**'s file system and lifecycle. iOS and Android decide when the app is suspended, when background tasks fire, and when the WebView gets the new bundle. The SDK can request behavior; the OS decides what actually happens.

The fifth is the **user**, who closes and reopens the app at unpredictable intervals and whose network connection is sometimes excellent and sometimes a hotel Wi-Fi with a captive portal. Every design choice in `native-update` accommodates this last party.

## The lifecycle, step by step

A single OTA release moves through eleven steps. Each is small individually, and each fails in characteristic ways you should know about.

**Step 1 — Package.** Your CI runs `yarn build` to produce a static web directory, then `npx native-update bundle create ./dist`. The CLI walks the directory, refuses to bundle obvious mistakes (a directory containing `node_modules` / `.git` / `.env*` is almost certainly a project root, not a build output), and produces a deterministic ZIP plus a JSON metadata file with version, channel, SHA-256 checksum, size, timestamp, and any free-form metadata you passed via `--metadata`.

**Step 2 — Sign.** `npx native-update bundle sign --key ./keys/private.pem` reads the ZIP bytes, computes an RSA-SHA256 signature over them, and writes a `.sig` sidecar containing the base64 signature plus an `algorithm` field. The private key never leaves CI; the matching public key was compiled into your app's binary at app-store-release time.

**Step 3 — Upload.** The CI uploads the ZIP and its signature. The hosted backend records a caller-supplied signature without verifying it against the public key compiled into the app; the device performs that verification. If no signature is supplied and a server-managed signing key exists, the backend can sign the bundle instead. It stores the bytes on FilesHub and records the version, channel, checksum, signature and rollout state in a build row.

**Step 4 — Check request.** A device launches your app. Your update code calls `NativeUpdate.checkForUpdate()`; `sync()` is a check-only convenience call on Android and does not install an update. The SDK sends `GET /api/v1/updates/check` with headers identifying the API key, the device hash, the currently installed bundle version, the platform and the native app version. The query string carries the channel.

**Step 5 — Server decision.** The backend looks up the newest active build for the requested channel, checks platform compatibility, rollout eligibility and the minimum native version, then replies. If there is nothing newer, it replies `{available: false}`. Otherwise it returns the version, bundle ID, checksum, signature, size and a signed backend download URL, normally valid for 30 minutes. The underlying FilesHub object is public, so this route's expiry does not make the object private.

**Step 6 — Download.** After a positive check, your update code calls `NativeUpdate.downloadUpdate()`. The SDK follows the signed backend URL, which streams the bundle ZIP to local app storage, and emits progress events. The URL's signed query binds it to the build, app and checksum; changing those values fails the route check. Plan for interrupted connections and retry at an appropriate point in your app's flow.

**Step 7 — Integrity check.** After the download completes, the SDK computes SHA-256 over the local ZIP and compares to the server-supplied checksum. A mismatch — corruption in transit, an MITM swap, a server-side bytecode-flip somewhere — is rejected here and the partial bundle is deleted.

**Step 8 — Signature verify.** With required signatures configured, the SDK uses the trusted public key supplied by the host app to verify the RSA-SHA256 signature over the downloaded ZIP bytes. A failure means the bytes or keypair do not match, and the bundle is rejected. Never fetch the trust key from the same untrusted metadata response as the bundle.

**Step 9 — Prepare.** The SDK unpacks the verified ZIP into a fresh directory under the app's data area (`<sandbox>/native-update/bundles/<version>/`). The running app still uses its current bundle. Your code chooses when to apply the downloaded one.

**Step 10 — Apply.** `NativeUpdate.applyUpdate(bundle.bundleId)` switches to the verified bundle and reloads the app now. If that would interrupt work in progress, call `NativeUpdate.set({ ...bundle, applyOn: 'next-start' })` instead; the new bundle loads on the next cold start. The switch is atomic: one launch reads either the new bundle or the old one, never a mixture.

**Step 11 — Confirm or roll back.** After the new bundle boots, your app code calls `NativeUpdate.notifyAppReady()`. That tells the SDK the new bundle works. For a bundle staged with `applyOn: 'next-start'`, two cold starts without that call cause the SDK to return to the previous verified bundle on the next launch. Call it only after the part of your app needed for a healthy start is ready.

That is the happy path plus the crash-recovery branch. The SDK also handles percentage rollouts, channel changes, background-task scheduling and interrupted downloads. The operating system still controls when background work actually runs.

## Why this design and not a simpler one

A reader new to OTA could reasonably ask: "Why eleven steps? Just download a new `bundle.js` and `eval()` it." Three constraints make the simple version unworkable.

The first is **integrity**. Without checksum and required signature verification, a compromised CDN, a network intermediary, or a hostile bundle-storage operator could swap your bundle. OTA code runs with the app's permissions on the user's device. A trusted signing key makes a storage compromise alone insufficient to forge an accepted bundle; the private key and the app binary that carries its trusted public key both need protection.

The second is **atomicity**. If you replaced files one at a time, a poorly-timed app launch could load three files from the new bundle and two from the old, producing version-skew errors. The unpack-then-swap pattern guarantees that any single launch sees a fully consistent bundle. The cost is double-storage of the bundle during the swap window — a few extra megabytes for a few seconds.

The third is **reversibility**. If the new bundle crashes, the device must self-heal — there is no synchronous "did the bundle work?" feedback channel from the user's device to your backend. The `notifyAppReady` mechanism is the SDK's local heartbeat. If the bundle crashes before the heartbeat fires on two cold starts in a row, the SDK assumes the worst and rolls back on the next launch. There is no timer, so a slow boot is never mistaken for a crash, and a broken bundle never lasts more than two launches.

The eleven-step model is the simplest design that satisfies all three constraints. Skip any one of them and you ship a system that "works" in development and breaks subtly in production.

## What the model gives you that "deploy a new web build" does not

Web deployments — pushing new HTML/JS to a CDN — already let browsers fetch the new code on next load. So why bother with OTA?

Three reasons, in order of importance.

Capacitor apps ordinarily ship web assets inside the native app. Without an OTA mechanism, changing those assets means shipping another app-store binary. An OTA release can deliver compatible web assets to an existing binary after the app checks for an update; delivery time depends on connectivity and the rollout settings.

Store policy still matters. Updating web assets inside an existing WebView does not guarantee App Store or Play approval. Review the current store rules for the app's functionality and do not use OTA to add native capabilities that need a binary release.

OTA gives you offline support for the update itself — bundles are staged ahead of time, so the user doesn't pay a network round-trip on the launch that applies them. A CDN-loaded approach can't do this without service workers and IndexedDB, at which point you've reinvented half of the OTA stack anyway.

## Where to go next

This page is the conceptual model. For the details:

- [Bundle integrity and signing](./bundle-integrity-and-signing.md) — what the SHA-256 + RSA-SHA256 layers protect against.
- [Update strategies compared](./update-strategies-compared.md) — immediate vs background vs manual.
- [Architecture](./architecture.md) — system diagrams of how the five moving parts connect.
- [Security model](./security-model.md) — the threat model and what's in scope.
- [Error handling philosophy](./error-handling-philosophy.md) — why the SDK fails open on analytics and fails closed on signatures.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
