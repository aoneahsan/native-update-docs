---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Native Update 5.0.0 release notes: Capacitor 9 peers, the Android toolchain on AGP 9.4.1 and compile SDK 37, and iOS 16 as the lowest target."
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0 was published on npm on 2026-12-01. Its patch releases, up to 5.0.4, are below. The full release history is in the [changelog](/changelog).

<!-- truncate -->

## [5.0.4] - 2026-12-08

### Changed

- `native-update jobs status --wait` and `deploy --wait` listen for the job instead of asking on a timer. The hosted service's job answer carries a `live` block (Supabase Realtime, the account's own topic); the CLI joins it over Node's built-in WebSocket, re-reads the job on joining and on each signal, and stops at the ten-minute ceiling as before. A server without that block, or a socket the machine cannot reach, gets reads spaced 2 s doubling to 30 s.
- Links from the README and the AI integration guide to the documentation end in a slash, the address the docs site serves, so none of them goes through a redirect.
- `native-update monitor` reads a self-hosted backend's `/api/stats` once and exits; it no longer re-reads every five seconds. A server without that route gets a message pointing to the dashboard.
- The reference server in `example-apps/node-express` listens on `127.0.0.1` unless `HOST` says otherwise (it used to listen on every interface while its log said loopback), compares keys in constant time, and answers a missing key with 401 `MISSING_API_KEY`, a different key with 401 `API_KEY_INVALID` and a missing `X-Device-ID` with 400 `MISSING_DEVICE_ID`. Offers carry `payloadType: web_bundle`. A rejected upload or a malformed body gets its own status and message instead of a generic `Invalid upload`, and a bundle file missing from disk answers 404.

### Fixed

- `native-update backend create express` writes a server that starts and answers the plugin's update check. Up to 5.0.3 the generated `server.js` imported files the command never wrote, so `node server.js` stopped with `ERR_MODULE_NOT_FOUND`, and its routes returned made-up data. The command now writes the reference server from `example-apps/node-express` with its `package.json`, `.env.example`, `.gitignore` and README; `yarn test` fails when the two copies differ (ISSUE-33).

### Removed

- `backend create firebase` and `backend create vercel`: neither template answered the plugin's update check. Both now stop with exit code 1 and point to `backend create express` or the hosted service. `--with-monitoring` and `--with-admin` print a notice and change nothing; they added routes that returned made-up numbers.

- `dist/esm/web.js` and its type file: an unused copy of the web implementation that nothing imported. The registered web implementation is unchanged.

## [5.0.3] - 2026-12-03

### Fixed

- Android consumers can set `nativeUpdateNotificationsEnabled=false` to build foreground OTA, app updates and reviews without the notification implementation or its manifest permissions. Background update calls then report that notification support must be enabled. The default retains background notifications.

## [5.0.2] - 2026-12-03

### Fixed

- CLI bundle creation, directory deployment and Flutter patch creation use a streaming ZIP writer without the vulnerable `archiver` dependency chain. Archives retain empty directories and Unicode filenames; symbolic links are rejected.

## [5.0.1] - 2026-12-03

### Fixed

- Android reads `plugins.NativeUpdate` from the packaged Capacitor configuration; a later `initialize()` call overrides matching fields. Incomplete native configuration waits for the JavaScript call.
- Flexible Play updates emit `appUpdateReady` after download and install only when the app calls `completeFlexibleUpdate()` after a user decision. The completion call checks that Play has a downloaded update and reports failures.
- Reference text now distinguishes emitted error codes from six reserved compatibility values and aligns the licence, package history and examples with the shipped source.

## [5.0.0] - 2026-12-01

### Changed

- Require Capacitor 9 peers ([installation](/getting-started/installation)) and build against its current official plugins. The public JavaScript API, signed OTA format, CLI protocol and server contract are unchanged.
- Move the Android plugin to AGP 9.4.1, Gradle 9.8.2, compile SDK 37 and min SDK 26. AGP supplies Kotlin; AndroidX Core now uses `androidx.core:core` 1.19.1. R8 consumer rules remain included.
- Set the iOS plugin deployment target to 16 and constrain its CocoaPods Capacitor dependency to major 9.
- Release the same plugin under `native-update-capacitor` at 5.0.0. See `docs/MIGRATION.md` for the host-app steps.
