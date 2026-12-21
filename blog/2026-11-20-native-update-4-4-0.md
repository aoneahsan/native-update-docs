---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Native Update 4.4.0 release notes: Dart code patches for Flutter apps from the CLI, offered only to the engine they were built for, up to patch 4.4.7."
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0 was published on npm on 2026-11-20. Its patch releases, up to 4.4.7, are below. The full release history is in the [changelog](/changelog).

<!-- truncate -->

## [4.4.7] - 2026-12-04

### Fixed

- Capacitor 8 plugin peers now stay on the 8.x line. A clean npm install of the 4.4.x CLI no longer selects Capacitor 9 plugins and fails before the command starts (ISSUE-31).

## [4.4.6] - 2026-11-21

### Changed

- README: an "Available on" table lists every place Native Update is released (npm, the website and dashboard,
  the docs), with a link to the Get Native Update page. The AI integration guide's links match. No code changes;
  `SDK_VERSION` moves to 4.4.6 with the package.

## [4.4.5] - 2026-11-20

### Added
- `set()` takes `applyOn: 'next-start'`: the bundle is staged and loads at the next cold start, so a reload never
  interrupts someone mid-task. `notifyAppReady()` in the same process no longer confirms a staged bundle that has not
  run; its own first boot does, and two unconfirmed starts still roll it back. Default stays `'now'`. Proven on Android
  (Growthify, 2026-11-20: staged on start 1 with no reload, running and confirmed from start 2).
- iOS: `next-start` leaves the running WebView alone. Restoring an applied bundle at a cold start on iOS is still open
  and will be proven on a Mac.

## [4.4.4] - 2026-11-20

### Fixed

- **`deploy --ota-tag` and `ota-tag` read the right `versionName`** (ISSUE-20). The CLI took the first
  `versionName "…"` anywhere in `android/app/build.gradle`, so a comment (ClearHire: `versionName "1.12.0"` in a
  history note) or an error-message string set the wrong `--min-native` and the wrong tag version. It now reads only a
  `versionName` statement at the start of a line, outside comments, follows `versionName appVersionName` to
  `appVersionName = "3.30.0"`, and accepts only a plain `x.y.z`.

## [4.4.3] - 2026-11-20

### Changed

- **Android logs a delta rebuild:** `NativeUpdate: Built <bundle> from a <n>-byte patch` when an update arrived as a
  `NUDELTA/1` patch instead of a full download. Proven on a phone against the live server (33 KB and 77 KB patches
  for a 326 KB bundle). A missing line means the full download was used.
- The React Capacitor example now calls `notifyAppReady()` after `configure()`; without it every bundle rolled back
  after two starts.

## [4.4.2] - 2026-11-20

### Changed

- **`deploy --ota-tag` and `ota-tag` pick the tag's version by themselves.** When `package.json` is not above the
  native `versionName` (from `android/app/build.gradle` or `--native-version`), the tag hangs from that
  `versionName`'s next patch: an app whose web version (1.1.11) runs apart from its binary (1.3.0) publishes
  `1.3.1-nu1`, the version its next store release must carry. 4.4.1 refused instead. An explicit `--version` is still
  refused when it is not above the native version.

### Server (marker `2026.11.20.3`)

- Uploads accept an OTA tag (`1.16.1-nu2`, up to 50 characters); 4.4.1's `--ota-tag` uploads were answered 422
  before this marker. The channel head is chosen with `version_compare`, so a store version stays above its own tags.
  The dashboard's upload form accepts tags too.

## [4.4.1] - 2026-11-20

OTA version tags. A web fix can now ship over the air as `<version>-nu<N>` (for example `1.16.1-nu2`), so an app can
show that its running build came over the air and is still owed a store release.

### Added

- **CLI `deploy --ota-tag nu`** publishes as `<package.json version>-nu<N>`. N counts the OTA builds already in the
  channel on that version and starts again at 1 when the version changes. `--min-native` now defaults to the
  `versionName` in `android/app/build.gradle`, so a bundle never reaches an older binary that lacks the plugins its
  web code calls. A version that is not above that `versionName` is refused with the fix (bump the patch): devices
  on `1.16.0` are never offered `1.16.0-nu1`, because a tag sorts below its own version.
- **CLI `deploy --dry-run`** prints the version, channel and minimum native version and uploads nothing.
- **CLI `ota-tag`** prints only the next tag, for scripts that sign the bundle locally and must stamp the same
  version into `bundle create`.
- **`compareVersions`** is exported: the plugin's one version order, for apps that compare versions themselves.

### Fixed

- **One version order everywhere** (`src/core/version-order.ts`, Android `VersionOrder.kt`). JavaScript compared
  pre-release tags as text, so `1.16.1-nu10` sorted below `1.16.1-nu9` and `checkForUpdate()` would have reported
  the tenth OTA build as no update. Several helpers split `1.16.1-nu1` on dots and read `1-nu1` as 0. Android ignored
  the tag altogether, so after a cold start a downloaded `-nu2` waiting to switch could be pruned as "not newer" than
  the running `-nu1`. The server's PHP `version_compare` already ordered these correctly; nothing changes there.

## [4.4.0] - 2026-11-20

Dart code updates for Flutter apps. The Capacitor plugin itself is unchanged; this release carries the CLI and the
protocol for the Flutter SDK 1.1.0 (`native_update` on pub.dev).

### Added

- **CLI `bundle flutter-patch <release.apk>`** ([reference](/reference/cli/bundle-flutter-patch)) turns a release APK into a Dart code patch (`lib/<abi>/libapp.so`) and
  writes the engine it fits beside it (`.runtime-keys`: the SHA-256 of that APK's `libflutter.so`).
- **CLI `deploy --payload-type dart_aot`** uploads that patch. `--runtime-keys` overrides the engine list; by default
  the sibling `.runtime-keys` file is read.

### Server (marker `2026.11.20.1`)

- Builds can be `dart_aot`. One is offered only to a Flutter app that asks for code updates and runs one of the
  build's engines; a different engine gets `RUNTIME_MISMATCH`, and no other SDK is ever offered one.

### Proven on a phone (live server)

- A patch loads on the next cold start; a patch that never confirms its start rolls back after two starts and is
  not offered again (`ROLLED_BACK`); a wrong engine key and a forged signature are both refused; installing a new
  APK, even one that keeps its version fields, sets the patch aside.
