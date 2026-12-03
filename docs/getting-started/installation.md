---
sidebar_position: 1
title: Installation
description: Install the native-update Capacitor plugin into a new or existing Capacitor 9 project. Covers npm install, iOS pod install, Android sync, and verification.
keywords: [native-update install, capacitor plugin install, native-update setup, OTA install]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Installation

This guide installs `native-update` into an existing Capacitor 9 project. If you do not yet have a Capacitor project, create one first with the [official Capacitor docs](https://capacitorjs.com/docs/getting-started). The v5 baseline is Node.js 24.16+, Capacitor 9, iOS 16+, and Android API 26+.

## Prerequisites

| Requirement | Minimum | Notes |
|---|---|---|
| Node.js | 24.16.0 | The package declares and CI verifies this minimum. |
| Yarn | 4.x (recommended) | This repository uses Yarn 4.18.1; package consumers may use their app's package manager. |
| Capacitor | `@capacitor/core ^9.0.0` | Plugin's peer dependency. Earlier majors are not supported by v5. |
| Xcode | 15+ | Required only for iOS builds. Apple Silicon Macs supported. |
| Android Studio | Hedgehog (2023.1) or newer | Required only for Android builds. |
| JDK | 21 | Used by the Android build and CI. |
| Android | API 26+ | The plugin compiles against API 37; the host app controls its target SDK. |

## Step 1 — Add the package

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

This installs:

- The TypeScript SDK (`dist/esm/`)
- The CLI (`cli/index.js`, exposed as the `native-update` bin)
- Android sources (`android/src/main/` — auto-discovered by Capacitor's Gradle plugin)
- iOS sources (`ios/Plugin/` — referenced by `NativeUpdate.podspec`)

## Step 2 — Sync native projects

```bash
npx cap sync
```

This single command:

- Registers the plugin's Android module so its own manifest can merge into the app build
- Adds the plugin to your `android/app/capacitor.build.gradle`
- Adds the pod entry to `ios/App/Podfile`
- Runs `pod install` on iOS (if Xcode is installed)

If you only want to sync one platform: `npx cap sync ios` or `npx cap sync android`.

## Step 3 — iOS-specific setup

Open the iOS workspace once after `cap sync`:

```bash
cd ios/App && open App.xcworkspace
```

The pod is now in your project. You do not normally need to touch `Info.plist` for the live-update feature, but **background updates** require these capabilities and Info.plist keys (covered in detail in the [iOS platform guide](/platforms/ios)):

- Host capability in Xcode: **Background Modes** → **Background fetch**. The plugin runtime registers `BGAppRefreshTask` through `BGTaskScheduler`; it does not use the legacy app delegate fetch callback or `BGProcessingTask`.
- Info.plist: `BGTaskSchedulerPermittedIdentifiers` array containing your plugin's task identifier

## Step 4 — Android-specific setup

`npx cap sync` registers the plugin module; inspect the merged manifest after an Android build. If you enable background notifications with action buttons, review the receiver entry in `android/manifest-additions.xml` for your host app. The plugin declares:

- `INTERNET` (always granted)
- `ACCESS_NETWORK_STATE` (for network-aware background updates)
- `POST_NOTIFICATIONS` (Android 13+, only if you enable background-update notifications)
- `FOREGROUND_SERVICE` is declared by the plugin manifest. The current background workers check availability and do not download bundles or start a foreground service; review the merged host manifest against your app's actual behavior.

Inspect the merged manifest at `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml` after a build to confirm. The detailed permission audit is in the [Android platform guide](/platforms/android).

## Step 5 — Verify the install

Add a quick verification call to your app entry point:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

Run your app:

```bash
npx cap run ios     # or: npx cap run android
```

A successful install logs `[native-update] initialized? false` (false because you have not called `initialize()` yet — that happens in the [Quick Start](/getting-started/quick-start)). If you instead see "Plugin not implemented on android/ios", the native sources have not been picked up — re-run `npx cap sync` and clean the native build (`./gradlew clean` for Android, `Product → Clean Build Folder` for iOS).

## Step 6 — (Optional) Install the CLI globally

The CLI is shipped inside the `native-update` package and is invokable via `npx native-update <command>` immediately after step 1. If you want a global binary:

```bash
npm install -g native-update

native-update --help
```

You will use the CLI in the [Quick Start](/getting-started/quick-start) to generate signing keys and create your first bundle.

---

## Troubleshooting common install errors

### "Plugin not implemented on android"

Run `npx cap sync android`, then in Android Studio do **Build → Clean Project** and **Build → Rebuild Project**. If still failing, open `android/app/build.gradle` and confirm `implementation project(':native-update')` is present (Capacitor's Gradle plugin should add this automatically).

### "Plugin not implemented on ios"

Run `cd ios/App && pod install --repo-update`. If you are on Apple Silicon and pod install fails with architecture errors, prefix with `arch -x86_64` and re-run.

### "Cannot find module 'native-update' or its corresponding type declarations"

Restart your TypeScript server. In VS Code: Cmd+Shift+P → **TypeScript: Restart TS Server**. The package ships `dist/esm/index.d.ts` and is picked up via the `types` field in `package.json`, but editor caches sometimes lag.

### `peerDependencies` warning on install

`native-update` v5 requires `@capacitor/core ^9.0.0`. If your project is on an earlier Capacitor major, upgrade its native shell first: `npx @capacitor/cli@latest migrate`.

### Bundle size concern

Inspect the size of the version you install in your app's production build. The package has no separate "lite" build.

---

## Next steps

- **[Quick Start](/getting-started/quick-start)** — wire your first OTA update in 5 minutes (3 of which are downloading native build tools).
- **[CLI reference](/reference/cli/overview)** — for `keys generate`, `bundle create`, `bundle sign`.
- **[Backend overview](/backend/overview)** — the hosted service, or your own server.

---

<div className="nu-author-card">
Maintained by the Native Update team. Found a bug or an unclear step? <a href="https://nativeupdate.aoneahsan.com/contact">Tell us</a>.
</div>
