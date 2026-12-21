---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Native Update 4.2.0 release notes: the update check reports a billing hold, with a message an app may show, plus the fixes in its patch releases up to 4.2.4."
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 was published on npm on 2026-10-26. Its patch releases, up to 4.2.4, are below. The full release history is in the [changelog](/changelog).

<!-- truncate -->

## [4.2.4] - 2026-11-19

Android native fixes, found and proven on a physical phone. They are in native code, so consumers need a new app build
(store or sideload); an OTA bundle cannot carry them.

### Fixed

- **Android OTA never started for a flat `configure({ config })` without `maxBundleSize`.** Optional fields were read with
  org.json getters that throw on a missing key, so configuration failed and OTA stayed off. Every optional field is now
  read null-safely (ISSUE-14).
- **A failed [update check](/backend/api-contract) read as "no update".** The native check now logs why it failed and `checkForUpdate()` rejects
  `NETWORK_ERROR`, as on the web.
- **`applyUpdate()` could not find a downloaded bundle on Android.** `list()` returned its bundles as a string; it is an
  array again, so a bundle is applied and is not downloaded twice (ISSUE-15).
- **The applied bundle's own `configure()` was refused as locked.** A repeated, identical configuration now resolves; a
  changed one is still refused until `reset()` (ISSUE-16).
- **An applied bundle was lost on every cold start.** The bundle path is now stored where Capacitor restores it, and a
  bundle recorded against an older native binary is retired after a store update (ISSUE-17).
- **Old bundles stayed on the device forever.** After a healthy boot only the active bundle, its rollback target and a
  newer staged download are kept; `delete({ keepVersions })` never removes the active or rollback bundle (ISSUE-18).
- **In-app review results now carry the typed names** `displayed` and `canRequest` on Android and iOS; `shown` and
  `allowed` remain for one minor release (ISSUE-11).

## [4.2.3] - 2026-11-16

### Changed

- The release CLI uses `commander` 15. Commands and options are unchanged.
- The bundles are rebuilt with Rollup 4.68 on Node 26.13.1 LTS, and dependencies are at latest stable. No API change; the
  package and its CLI still need Node 24.16 or newer.

## [4.2.2] - 2026-11-04

### Fixed

- **"Capacitor plugin "App" already registered" in every app.** The bundled builds inlined `@capacitor/app` (and
  `@capacitor/device`), so the plugin registered a second time beside the app's own copy. Every `@capacitor/*` package
  is now external, and `@capacitor/app` and `@capacitor/device` are declared as optional peers. No API change.

### Changed

- `ora` 10 in the CLI (Node 22 floor, already below this package's own). Dependencies at latest stable.

## [4.2.1] - 2026-10-30

### Fixed

- **Android release builds with R8.** The plugin now ships its R8 rules to every app that uses it
  (`consumerProguardFiles`), so an app's release build with `minifyEnabled true` needs no rules of its own.
  Before, an app without Google Play services on its classpath stopped with `Missing class
  com.google.android.gms.common.annotation.NoNullnessRewrite` (referenced by Play Core's review library).
  Remove any `-dontwarn` your app added for it. No API change.

## [4.2.0] - 2026-10-26

### Added

- **Billing hold on the update check.** `checkForUpdate()` and `getLatest()` now return `held: true`, the
  held `version`/`latestVersion` and a `heldMessage` when the hosted service has a newer release for the app
  but has paused delivery because the developer account has been over its plan limits for longer than the
  grace period. `available` stays `false`, so nothing is downloaded; an app may show `heldMessage` to its
  users. Web, Android and iOS. Servers that do not send the field are unaffected.
