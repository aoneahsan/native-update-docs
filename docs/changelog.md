---
title: Changelog
description: "Release history for the native-update plugin, newest first: what each version added, changed, fixed and deprecated, with the date it was published."
sidebar_position: 10
mdx:
  format: md
---


All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Entries labelled “development draft” were never published to npm. Published release dates below follow the npm registry, including the corrected 1.0.6, 1.0.7 and 1.4.0 dates.

## [Unreleased]

- Desktop apps and browser extensions have their own package, [`native-update-client`](https://www.npmjs.com/package/native-update-client)
  (first release 1.0.0, 2026-12-31). `native-update/update-floor` stays as it is.

## [5.3.0] - 2026-12-31

### Added

- **`opensLeft` on the update floor's status**: how many more times the app opens before it blocks, ready to print. It is
  `null` in observe mode, which never blocks, and for extensions. `startsLeft` is unchanged; its last start is the one that
  blocks, so apps that printed it promised one opening too many.
- **`extensionUpdateNow` and `tauriUpdateNow` take your own store or download page** as a third argument. It opens when the
  server has no store link.
- **`native-update floor check-policy [folder]`** checks that a Content-Security-Policy tag in the built app lets the update
  floor reach the server.

### Fixed

- An extension's Update Now did nothing when the server had no store link, so block mode could leave people with no way
  out. Pass your listing as the third argument.

## [5.2.5] - 2026-12-25

### Changed

- **Native Update has its own domain.** The dashboard is at `nativeupdate.com`, the docs at `docs.nativeupdate.com` and the
  API at `https://api.nativeupdate.com/api`. The CLI uses the new API address by default.
- Apps already in people's hands need nothing: the old API address, `nativeupdatebe.aoneahsan.com`, still answers every call.
  Set `serverUrl` to the new one in your next release.
- When you point the CLI at the old address it prints one line on stderr naming the new one. Its output on stdout is the same.

## [5.2.4] - 2026-12-22

### Changed

- Internal only: the largest source files are split into smaller ones. The public API, events, error codes and native
  behaviour are unchanged.
- Android: AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 and Gson 2.15.0. Your app needs no new SDK or Gradle
  version for them.

## [5.2.3] - 2026-12-22

### Added

- **Sample projects you can run.** A Capacitor app and the Express server that serves its updates are public at
  [native-update-examples](https://github.com/aoneahsan/native-update-examples). npm's repository link now opens them.
- The README's license section says what the Free plan covers: every feature, 30 apps and 5,000 monthly active users.

### Changed

- Built with Rollup 5. The package's entry points and API are the same as in 5.2.2.

## [5.2.2] - 2026-12-22

### Fixed

- **Web: `checkForUpdate()` no longer throws on a first visit.** A browser with nothing installed yet gets an answer instead
  of an error.
- **A download URL the plugin refuses is reported as refused,** with its own error code, not as a network failure.
- **Swift Package Manager installs again.** `Package.swift` in 5.2.0 and 5.2.1 pointed at our example app's folder; it
  points at the plugin again.

### Added

- **`native-update deploy --platform android|ios|all`.** One Native Update app can now hold a separate bundle for each
  platform, which React Native's Hermes bundles need. The default stays `all`.

### Security

- The service behind the plugin had a round of fixes on 2026-12-20: tunnelled IPv6 webhook addresses are refused, account
  deletion and keystore downloads ask for a recent sign-in, and another account can no longer tell which app ids exist.
  Nothing to change in your app.

## [5.2.1] - 2026-12-19

### Fixed

- **iOS: background checks work after iOS restarts the app.** The settings, server URL and key are kept on the device, so a
  check no longer needs the web code to run first. Add `NativeUpdateBackgroundTask.register()` to your AppDelegate.
- **iOS and Android: a release that rolled back is not offered to that device again.** A corrected build is offered as usual.
- **iOS: the background mode is `fetch`.** Earlier guides named a mode that Apple doesn't have. Check your `Info.plist`.

## [5.2.0] - 2026-12-18

### Added

- **iOS live updates are rebuilt and proven** on the iPhone 17 Simulator (iOS 26). They follow the same rules as
  Android. A signed bundle applies and survives a cold start, and the active bundle is served before the first page
  loads, so the built-in files never flash. Two unconfirmed cold starts roll back, an integrity failure rolls back at
  once, a new App Store build retires older bundles, and `notifyAppReady()` prunes everything but the active bundle
  and its rollback target. Bundles move to Application Support, excluded from backup; bundles from 5.1.0 and earlier
  are migrated on first start.
- **Swift Package Manager.** The package ships a `Package.swift`, which `npx cap add ios` uses on Capacitor 9.
  CocoaPods (`NativeUpdate.podspec`) still works.
- **Privacy manifest.** The iOS plugin declares its UserDefaults and file-timestamp use (`PrivacyInfo.xcprivacy`), as
  App Store Connect requires.
- **Native iOS SDK.** `NativeUpdateSDK` 1.4.0, a Swift package published from its own public repository
  ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)), brings signed asset updates, delta
  patches and the update floor to native Swift apps (`sdk/ios/README.md`). React Native
  (`native-update-react-native` 1.4.0) now works on iOS on the same Swift core.

### Changed

- iOS `configure()` with the same settings after an apply resolves instead of refusing, as on Android, so the new
  bundle's start-up code runs. A different configuration is still refused until `reset()`.
- iOS `requestReview()` uses `AppStore.requestReview(in:)` and answers `shown`/`displayed` and `allowed`/`canRequest`,
  the same keys as Android.
- iOS `getAppUpdateInfo()` answers `updateAvailable: false` when the app isn't listed in the device's storefront,
  instead of failing. `openAppStore()` accepts only a numeric App Store id and opens `apps.apple.com` directly.
- iOS background checks register only when the app's `Info.plist` permits the task id, so a missing entry no longer
  crashes the app at launch.

### Fixed

- iOS errors now reach JavaScript with the right `code` and `message`. Before, the two were swapped in the App Store
  update calls.
- iOS `getLatest()` rejects with `NETWORK_ERROR` when the server can't be reached, as on Android (ISSUE-14).

## [5.1.0] - 2026-12-14

### Added

- The update floor (update flow, layer 3): the lowest version each platform of an app still accepts, set on the server per app and platform (Android, iOS, desktop, extension). `checkUpdateFloor({ trigger })` reads it after the first paint on each cold start and on resume, only when online and never on a timer. Below the floor the plugin runs Play's immediate in-app update (Android) and an OTA check and apply through the usual verified path, waits up to 10 minutes on the first run, then reports a `notice` with the starts left. Once the update is required, `observe` mode keeps the notice and `block` mode reports `block`, which the app shows as a full-screen screen with one Update Now action. A web app always gets `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` and the `updateFloorChanged` event. `updateFloorNow()` opens the app's store page (the Play app or the App Store when the link is theirs).
- When the update becomes required, the device sends one stuck report: its last 50 self-update attempts with result codes and timings, plugin, OS and device model, network type, installed and floor versions, and a random install id. After it updates, it sends one recovered ping. Neither carries personal data.
- `native-update/update-floor`: the same client without Capacitor, for a Tauri window or a browser extension, with `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` and `tauriUpdateStep` (extensions count days, 7 by default, instead of starts). The pure `decideFloor()` is exported for other runtimes.
- `native-update floor get <app>` and `native-update floor set <app> --platform <platform>` read and change an app's floor through the management API. Settings left out keep their value; a new minimum version gets its suggested version code.
- The floor needs the backend release that serves `/v1/update-floor`. Against an older server every check answers `allow`, so nothing changes for an app until a floor is set.

### Deprecated

- native-update 4.x (Capacitor 8) gets security fixes only until 14 February 2027. After that it gets no releases; use native-update 5 with Capacitor 9.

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

- Require Capacitor 9 peers and build against its current official plugins. The public JavaScript API, signed OTA format, CLI protocol and server contract are unchanged.
- Move the Android plugin to AGP 9.4.1, Gradle 9.8.2, compile SDK 37 and min SDK 26. AGP supplies Kotlin; AndroidX Core now uses `androidx.core:core` 1.19.1. R8 consumer rules remain included.
- Set the iOS plugin deployment target to 16 and constrain its CocoaPods Capacitor dependency to major 9.
- Release the same plugin under `native-update-capacitor` at 5.0.0. See `docs/MIGRATION.md` for the host-app steps.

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

- **CLI `bundle flutter-patch <release.apk>`** turns a release APK into a Dart code patch (`lib/<abi>/libapp.so`) and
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

## [4.3.0] - 2026-11-19

The update protocol learns which SDK is asking. Groundwork for the native Android, Flutter and React Native SDKs that
share this licence and backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Added

- **Every update check sends `X-Client-Sdk: capacitor` and `X-Sdk-Version`** (web, Android and iOS). The server uses
  them to offer only builds this plugin can run.
- **`payloadType` on the update-check response** (server field; a Capacitor app is only ever offered `web_bundle`).
- **CLI `deploy --payload-type <web_bundle|assets>`** (default `web_bundle`) and the matching `payload_type` field on the
  Management API upload (OpenAPI 1.2.0).

### Server

- Builds carry a `payload_type`. An `assets` build is never offered to a Capacitor or React Native client, and a web
  bundle is never offered to a native Android, Flutter or iOS SDK (`PAYLOAD_NOT_SUPPORTED`). A client older than the
  header is treated as Capacitor, so every existing app keeps receiving its web bundles.
- The device record keeps the reporting SDK and its version.

## [4.2.4] - 2026-11-19

Android native fixes, found and proven on a physical phone. They are in native code, so consumers need a new app build
(store or sideload); an OTA bundle cannot carry them.

### Fixed

- **Android OTA never started for a flat `configure({ config })` without `maxBundleSize`.** Optional fields were read with
  org.json getters that throw on a missing key, so configuration failed and OTA stayed off. Every optional field is now
  read null-safely (ISSUE-14).
- **A failed update check read as "no update".** The native check now logs why it failed and `checkForUpdate()` rejects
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

## [4.1.2] - 2026-10-26

### Changed

- **License.** From this version the package is published under the Native Update License (see `LICENSE`):
  free to install and use in the apps you build, with a Native Update account or your own server that
  implements the documented update contract, and not to be redistributed on its own. Versions before 4.1.2
  remain under the MIT license they were published with. Native Update is a hosted service, not an open-source
  project.
- The README and the AI integration guide no longer describe a self-hostable Laravel backend; the hosted
  service or your own contract server are the two supported backends. No code or API change.

## [4.1.1] - 2026-10-21

### Changed

- Refreshed the supported Capacitor 8, CLI, build, lint and test dependencies without changing the public
  plugin API. TypeScript remains on the fleet-safe 6.0 line.
- Refreshed the bundled CLI's Chalk and Express dependencies and verified both ESM and CommonJS package
  entry points plus the installed CLI help path from the candidate tarball.

## [4.1.0] - 2026-09-05

### Fixed

- **A locally-signed bundle can now actually be uploaded (ISSUE-08).** `builds.signature` existed, the model
  exposed it and `/v1/updates/check` already served it — but no upload validation accepted a signature and
  neither store path set one from input. So `native-update bundle sign` produced a detached `.sig` that
  nothing could carry to the server, every build landed `signature: null`, and an app configured
  `requireSignature: true` rejected the download **on device**, indistinguishable from "no update arrived".
  `POST /apps/{app}/builds` now accepts an optional `signature` on both the dashboard and public planes,
  stores it, and serves it on the update-check.

### Added

- `native-update deploy --signature <file>`, and **automatic pick-up of the sibling `.sig`** that
  `bundle sign` writes — the documented local-signing flow now works end to end without a new flag to learn.
- `bundle sign` records `bundleSha256` in its `.sig`, and `deploy` **refuses** to upload a signature whose
  checksum does not cover the bundle being sent. The server cannot detect that mismatch (it holds no public
  key to check against), so without this guard a stale `.sig` would publish a release every device rejects.

### Notes

- A caller-supplied signature **wins over server-side signing** and is never silently replaced — signing a
  consumer's bundle with the server key would produce a release that fails on device while every server-side
  check looked healthy.
- The server deliberately does **not** verify a caller-supplied signature: it never holds that public key.
  Verification happens on the device, against the key compiled into the binary, where it fails closed.

## [4.0.2] - 2026-08-06

### Fixed

- Prevent update checks from offering an active bundle whose semantic version is equal to or older
  than the device's current bundle, with the public TypeScript helper enforcing the same rule as a
  defense-in-depth check.
- Report the Android binary `versionName` from `current()` while the default bundled web assets are
  active, so a newly installed store build cannot be mistaken for version `1.0.0` and downgraded.

### Backend deploy required

- Deploy the update-check downgrade guard and verify `/api/version` returns `2026.08.06.2`.

## [4.0.1] - 2026-08-05

### Fixed

- Excluded nested Yarn install state from the published tarball and made the normalized `bin` and
  repository metadata explicit. Runtime code is unchanged from 4.0.0.

## [4.0.0] - 2026-08-05

### Added

- **Real delta delivery.** The canonical backend generates deterministic `NUDELTA/1` copy/literal
  patches from the last three compatible active builds, stores only patches smaller than 85% of the
  full target archive, and advertises them on the existing update-check response. Web, Android, and
  iOS validate the patch checksum, source checksum, operation bounds, target size, and final target
  checksum; every failure falls back to the signed full bundle.
- Active GitHub Actions gates for the plugin, website, Laravel backend, Android, iOS, CLI, examples,
  dependency audits, publish-artifact inspection, and the no-source-map policy.
- Focused TypeScript delta tests and Laravel reconstruction/signed-download tests; the backend suite
  now contains 426 passing tests (1,253 assertions), alongside 83 Android plugin tests.

### Changed

- Requires Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, Android compile/target SDK 36,
  Gradle 8.14.5, and current supported dependencies across every monorepo unit.
- Standardizes the wire and all verifiers on `RSA-SHA256` (RSASSA-PKCS1-v1_5 with SHA-256), matching
  the backend signer. Removed false RSA-PSS/ECDSA fallback claims.
- Configuration is immutable after initialization. `setUpdateUrl()` remains a deprecated no-op;
  changing locked settings requires `reset()` followed by a new `initialize()`/`configure()` call.
- Android sensitive configuration now uses a non-exportable Android Keystore AES-256-GCM key rather
  than deprecated EncryptedSharedPreferences. iOS Keychain entries are device-only.
- Reveal endpoints for retrievable API/access-token secrets are POST-only, rate-limited, audited,
  and return no-store headers. Keystore replacement validates ZIP structure and uploads the new
  private object before deleting the old one.

### Fixed

- Native bridge return/argument shape drift, omitted iOS bridge methods, double-resolved
  initialization calls, nonfunctional background helper instances, fake worker responses, download
  cancellation tracking, boot-time signed-ZIP deletion, and inconsistent HTTPS/host/path checks.
- PayPal subscription plan changes now call the vendor-supported revise operation.
- The published examples and marketing snippets now use the real package name, v4 configuration
  shape, signed manifest fields, delta-aware download helper, and Capacitor 8 APIs.

### Backend deploy required

- Apply `2026_08_05_000001_create_delta_patches_table.php`, rebuild Laravel caches, restart PHP-FPM
  when needed for OPcache, and verify `/api/version` returns `2026.08.05.1`.

## [3.4.2] - 2026-07-25

### Fixed

- 🔴 **Android release builds failed for every consumer.** `android/build.gradle` called
  `getDefaultProguardFile('proguard-android.txt')`, which the current Android Gradle Plugin hard-rejects
  because that file bundles `-dontoptimize`. The call is evaluated at **configuration** time, so a
  consuming app's `./gradlew :app:processReleaseManifest` and `bundleRelease` failed during evaluation of
  `:native-update` — **even with `minifyEnabled false`**. Now uses `proguard-android-optimize.txt`, which
  is what every other Capacitor plugin already uses. Consumers carrying a local yarn `patch:` for this can
  drop it.

### Changed

- **README rewritten to the canonical package pattern** and renamed `Readme.md` → `README.md`. The
  previous file shipped with no heading anchors across 24 sections, no table of contents, an internal
  `## Current State` audit block, and relative links (`./LICENSE`, `./CONTRIBUTING.md`,
  `./docs/deployment/…`) that are dead wherever npm renders the README outside the repository. Limitations,
  Changelog and Keywords sections added; every link is now absolute and probed.
- `funding` added; `description` shortened to match the README's one-line promise.
- **`.npmignore` deleted.** It coexisted with the `files` allowlist, which silently wins — and it listed
  `CHANGELOG.md`, which `files` explicitly ships. Proven inert before removal: packing with and without it
  produced identical 136-file lists.

## [3.4.1] - 2026-07-25

### Fixed

- 🔴 **`require('native-update')` returned an empty object.** Every CommonJS consumer got `{}` — no
  error, just nothing — while ESM consumers got all 28 exports. `package.json` declares
  `"type": "module"`, which makes Node treat **every `.js` file as ESM**, and the CommonJS artifact was
  emitted as `dist/plugin.cjs.js`. That `.js` ending meant genuinely-CommonJS output (`exports.X = …`)
  was loaded as an ES module, exposing no named exports. The artifact is now `dist/plugin.cjs`, whose
  extension forces CommonJS regardless of `type`; `main` and `exports["."].require` updated to match.
  Proven with identical bytes under two extensions in one directory: `.cjs` → 28 exports,
  `.cjs.js` → 0. `dist/plugin.esm.js` is unaffected and stays ESM.
- **`repository` pointed at the documentation site**, not a git remote, so `npm repo` and the registry's
  Repository link did not lead to source. Now `git+https://github.com/aoneahsan/native-update.git` with
  an explicit `"type": "git"`.
- **`cli/CLAUDE.md` and `cli/AGENTS.md` were shipping inside the tarball.** Those are internal
  agent-instruction files and have no business in a published package; the `files` entry `"cli/"` swept
  them in. Excluded with `!**/CLAUDE.md` and `!**/AGENTS.md`. Tarball goes 138 → 136 files, with every
  real artifact retained.

No runtime behaviour changed for ESM consumers.

## [3.4.0] - 2026-07-23

### Added
- **Full app lifecycle on the Public Management API.** Beyond builds, the
  `/api/public/v1` plane now creates, edits, and deletes **apps**; manages an
  app's **API keys** (list, create, rotate, reveal, restrict, revoke, deprecate,
  delete — the secret is only ever shown on create/rotate/reveal); manages its
  **signing key** (show public key + fingerprint, create, rotate — the private
  key never leaves the server); and stores a private **keystore backup** (upload
  and download a `.zip` up to 10 MB, held with private visibility and only ever
  streamed back through the API, never a public URL). CI or an agent can now
  provision and run an app end to end without the dashboard. Machine-readable
  spec: <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json>
  (now v1.1.0), with a front-matter-stripped Markdown mirror at `/raw/*.md`
  indexed by `/raw/manifest.json`.
- **`all_apps` token scope.** An access token can now cover **every app you own**
  — the ones you have and any created later — instead of a fixed ticked list.
  Creating an app with a specifically-scoped token auto-attaches the new app to
  it. `GET /token` reports `all_apps`.
- **Two more opt-in delete permissions.** Alongside `builds.delete`, a token can
  be granted `apps.delete` and `keys.delete` (both off by default). Deleting an
  app or a key without the matching permission answers
  `403 TOKEN_PERMISSION_DENIED`. Access tokens themselves stay **dashboard-only**
  — nothing on the API can create, rotate, or delete one.
- **Build controls:** a `mandatory` flag on upload and edit; a `BUILD_NOT_READY`
  guard so a build cannot be forced `active` before its upload job completes; and
  rollout pause/resume via `enabled`, alongside the percentage (`0` halts).
- **New CLI commands** for the whole surface: `apps create|show|update|delete`,
  `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`,
  `apps signing show|create|rotate`, and
  `apps keystore upload|info|download|delete`. Auth via `NATIVE_UPDATE_TOKEN`, as
  with `deploy`.

### Backend
- Requires a deploy: new public-plane controllers and routes for app CRUD,
  API-key management, signing keys, and the keystore backup; migrations for the
  keystore backup and the `all_apps` token flag; and a permissions seeder re-run
  for the new `apps.delete` and `keys.delete` permissions. 423 PHPUnit tests pass.

## [3.3.1] - 2026-07-16

### Changed
- README now documents the public management API and the `deploy` / release-control
  CLI commands added in 3.3.0. npm is where CI and agent users land, so the
  package's own front page needed to say the feature exists.

### Fixed
- Dashboard: the access-token form rendered a `<Badge>` (a block element) inside a
  `<p>`, so browsers auto-closed the paragraph and produced malformed DOM. Caught by
  running the page — type-check, lint, and build all passed it.

## [3.3.0] - 2026-07-16

### Added
- **Public Management API — manage your apps and releases over HTTP.** Everything
  the dashboard does (list apps, upload a bundle, publish, promote between
  channels, adjust a rollout, delete) is now an API at
  `https://nativeupdatebe.aoneahsan.com/api/public/v1`, for CI, scripts, and
  agents. Machine-readable spec:
  <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json>
- **Access tokens** — a new user-level credential (`nu_pat_…`), created in the
  dashboard under **Access Tokens**:
  - **App-scoped.** Tick the apps a token may manage; it reaches nothing else.
    Anything out of scope answers 404, never 403, so the API cannot be used to
    discover other people's apps.
  - **Permission split.** Every token has an implied `manage` (read, upload,
    publish, promote, rollout). **`builds.delete` is opt-in and off by default**,
    so a leaked CI token can ship a release but never erase your history.
  - **Retrievable.** Copy a token from the dashboard anytime, or rotate it — the
    old secret stops working immediately. Same posture as app API keys.
  - Distinct from app API keys (`nu_app_…`), which authenticate the plugin inside
    your app. The two are not interchangeable, and the public plane deliberately
    sends no CORS headers: an access token has no origin restrictions and belongs
    in a CI secret, never a browser.
- **Queued uploads with a job to poll.** `POST /apps/{app}/builds` answers **202**
  with `{job_id, status_url}` — a 202 means accepted, not live. Devices only ever
  receive `active` builds, so a release is invisible until `GET /jobs/{jobId}`
  reports `completed`. On failure the job reports `error`, the build never goes
  live, and the owner is emailed.
- **New CLI commands** (no new dependencies):
  - `native-update deploy <webDirOrZip> --app <app> [--wait]` — zips a directory
    if needed, uploads it, and with `--wait` blocks until the release is live,
    exiting non-zero if it fails, so a broken release fails your pipeline.
  - `native-update token info` · `apps list` · `builds list|promote|rollout|status|delete`
    · `jobs status`.
  - Auth via `NATIVE_UPDATE_TOKEN` (preferred — a `--token` flag leaks into shell
    history and CI logs); `NATIVE_UPDATE_SERVER` for self-hosted backends.

### Changed
- Bundle-upload logic (duplicate-version and monotonic-version guards, sync and
  queued storage paths, zero-copy promotion) moved into a shared
  `BuildUploadService`, so the dashboard and the public API cannot drift apart.
  No behaviour change to the dashboard.

### Backend
- Requires a deploy: two migrations (`access_tokens` + `access_token_app`,
  `api_jobs`) and a `RolesPermissionsSeeder` re-run for the new
  `access-tokens.manage` permission.

## [3.2.0] - 2026-07-14

### Added
- **API-key client restrictions — ship `nu_app_…` keys directly in your app,
  no self-hosted proxy needed.** In the dashboard (Apps → API Keys →
  Restrictions) you can now lock each key to its clients:
  - **Web** — allowed origins (exact `https://app.example.com` or a
    `https://*.example.com` wildcard), enforced against the browser's `Origin`
    header. The public update API (`/v1/updates/check`, analytics, signed
    download) is now callable straight from the browser (permissive CORS on
    that plane; the real gating is the per-key check, not CORS).
  - **Android** — allowed apps by package name + signing-cert SHA-256/SHA-1.
  - **iOS** — allowed apps by bundle identifier.

  A key with **no** restrictions keeps working from anywhere (unchanged,
  back-compatible). A restricted key that a client does not satisfy gets a
  `403 API_KEY_RESTRICTED` (the response never leaks the allowlist).
- **`LiveUpdate.getAppIdentity()`** returns this app's client identity
  (Android: applicationId + signing-cert SHA-256/SHA-1; iOS: bundle id; web:
  `{ platform: 'web' }`). Use it when you perform your OWN update-check fetch,
  then attach the `X-Android-*` / `X-Ios-*` headers. The plugin's native
  update-check attaches them automatically.

### Notes
- Android/iOS restrictions require the app to be built with **native-update
  ≥ 3.2.0** (older builds send no identity headers and will be blocked by an
  Android/iOS restriction). Web restrictions work with any version.
- The native identity headers are **client-attested** (parity with Google
  API-key app restrictions): they stop cross-site/casual key reuse and quota
  abuse, not a determined attacker replaying headers by hand. Only the web
  Origin check is browser-enforced.

## [3.1.5] - 2026-07-14

### Changed
- **npm `repository` link now points to the public documentation site**
  (`https://nativeupdate-docs.aoneahsan.com`) instead of the private source
  repository (which returned 404 for the public on the npm package page).
  Metadata-only release — no plugin code, API, or runtime changes.

## [3.1.4] - 2026-07-14

### Fixed
- **CLI `bundle create --version <v>` now works.** The long-form `--version`
  flag was swallowed by the root `-V, --version` option (commander's default
  parsing matches program options anywhere on the line), so
  `native-update bundle create ./dist --version 1.2.0` printed the CLI version
  and exited instead of building the bundle. The program and every parent
  command now use `enablePositionalOptions()`, so flags after a subcommand
  reach the leaf command. Short `-v` and the root `native-update --version`
  are unchanged.
- **CLI `bundle create` no longer crashes on `archiver` import.** `archiver`
  v8 is ESM with named-only exports (no default export), so the previous
  `import archiver from 'archiver'` threw at load. Migrated to the v8 API
  (`import { ZipArchive }` + `new ZipArchive({ zlib: { level: 9 } })`); the
  `.pipe()`/`.directory()`/`.finalize()` flow is unchanged.

## [3.1.3] - 2026-07-14

### Fixed
- **[CRITICAL] Native Android/iOS update checks now speak the real wire
  contract.** Both native layers previously called the dead
  `{serverUrl}/check` path with NO auth headers, so on-device `sync()` /
  `getLatest()` / background checks silently reported "up to date" forever
  against the hosted backend. They now issue
  `GET {serverUrl}/v1/updates/check?channel=…` with `X-API-Key`,
  `X-Device-ID` (stable per-install UUID, newly minted/persisted),
  `X-Current-Version` (active bundle version — Android previously
  hardcoded "1.0.0"), `X-Platform`, and `X-App-Version` (binary version),
  and parse the v3 response fields
  (`version`/`downloadUrl`/`checksum`/`signature`/`size`/`mandatory`/`releaseNotes`).
- **Flat `initialize(PluginInitConfig)` now configures the NATIVE layers
  too.** Native `configure`/`initialize` only accepted the wrapped
  `{ config: {...} }` shape and rejected the flat form outright, so
  serverUrl/apiKey never reached Android/iOS. Both shapes (plus nested
  `UpdateConfig`) are now accepted and normalized.
- **`configure({ liveUpdate })` can finally carry the API key** — new
  `LiveUpdateConfig.apiKey` field, mapped through to the config manager
  and the native layers.
- **Web `getLatest()` implemented** (was a hardcoded `{available:false}`
  stub) — now delegates to the shared `/v1/updates/check` implementation.
- **`@capacitor/filesystem` + `@capacitor/preferences` declared as
  peerDependencies** — the web path statically imports them, but they were
  only devDependencies, so consumers got runtime module-resolution failures
  with no install-time warning.
- **Legacy-key error is actionable:** `INVALID_API_KEY_FORMAT` now tells
  you to mint an `nu_app_…` key in the dashboard.

### Added
- **Dashboard API-key management** (backend + app detail page): create
  (max 3 active keys per app), rotate (replaces the secret in place; old
  value dies immediately), delete, and copy-anytime reveal (keys now stored
  encrypted at rest alongside the lookup hash — keys minted before this
  release can't be revealed, only rotated). Lifecycle actions are
  rate-limited per app from a DB-backed audit trail: create 1/hour,
  rotate 1/hour per key, and 10/30-days + 20/180-days caps per action —
  friendly 429s with retry timing. The ConfigPage now emits copy-paste
  snippets with the app's REAL bundle id, API key, and the canonical
  backend URL.

### Changed
- **Canonical `serverUrl` rule documented everywhere:**
  `https://nativeupdatebe.aoneahsan.com/api` — the plugin appends
  `/v1/updates/check`. Fixed the wrong `…/api/updates` examples in the
  website's AI docs dump and the stale `api.nativeupdate.aoneahsan.com`
  host in MIGRATION.md.
- **node-express example implements the real contract** (X-API-Key auth,
  contract field names, SHA-256 checksums at upload, semver comparison) —
  it previously served the legacy fictional shape.
- **Canonical documentation moved to
  [nativeupdate-docs.aoneahsan.com](https://nativeupdate-docs.aoneahsan.com)**
  (Docusaurus on GitHub Pages, CI-deployed on every push). README and all
  package links now point there; `nativeupdate.aoneahsan.com/docs/*` URLs
  301-redirect to the matching page, so previously published links keep
  working.
- **npm tarball slimmed.** `files[]` now ships a curated doc set
  (`docs/CHANGELOG.md`, `docs/MIGRATION.md`, `docs/server-requirements.md`,
  `docs/KNOWN_LIMITATIONS.md`) instead of the whole `docs/` tree — 134 files
  instead of 321, and internal planning material no longer ships to npm.
- **Docs corpus consolidated + corrected.** The duplicated in-repo consumer
  guides (quick start, feature guides, api/, getting-started/, guides/,
  examples set) were deleted in favor of the docs site; the retained docs
  were corrected to the real API (nested `configure` config, `SyncResult.status`,
  `canRequestReview().canRequest`, real event names, real
  `/v1/updates/check` wire contract, correct backend host).

- **react-capacitor example** `capacitor.config.ts` dropped inert config keys
  and the stale `analytics: { provider: 'firebase' }` block (Firebase was
  removed from the SDK in v3.0.0).

## [3.1.2] - 2026-07-14

### Fixed
- **npm README fully refreshed and de-contradicted.** Removed the false
  "yarn workspace / workspace:*" and "3 examples incl. Firebase backend"
  claims (two example apps; the example uses yarn's `portal:` protocol),
  replaced the legacy "What You Need to Build" scaffold section with an
  accurate "What Ships in This Package", corrected `startImmediateUpdate`
  → `performImmediateUpdate`, fixed the live-update example to the real
  `SyncResult.status` + `getLatest()` flow, corrected the requirement to
  Capacitor 8.x and the backend host to `nativeupdatebe.aoneahsan.com`.
- **AI-INTEGRATION-GUIDE.md now matches the real API.** Nested
  `UpdateConfig` for `configure()`, `SyncResult.status` enum,
  `download({url, version, checksum})`, `canRequestReview().canRequest`,
  the real event names, the `/v1/updates/check` wire contract (was a
  fictional `GET /api/check`), no nonexistent `bundle upload` command, and
  no legacy `play:core` Gradle instruction (the plugin bundles Play App
  Update + Play Review already).
- **Website docs viewer no longer renders the SPA shell as markdown.**
  Hosting rewrites answer `200 text/html` for missing files; the viewer now
  rejects HTML responses and falls through to the real file, so
  `/docs/AI-INTEGRATION-GUIDE` renders correctly and "View Raw Markdown"
  always points at an existing `.md` URL.

### Changed
- **Single source of truth for the version: root `package.json`.** The CLI
  already reads it; the website now bakes it into `__APP_VERSION__`,
  JSON-LD `softwareVersion`, `humans.txt`, and `llms-full.txt` at build
  time ({{PKG_VERSION}} placeholders), and `cli/package.json` no longer
  carries its own version field. No file hardcodes the version anymore.
- **Website `package-docs` copies are synced from the repo root on every
  build** (`yarn sync:package-docs`, refresh-only — internal docs are never
  newly published), ending the stale-copy drift (the public copy was stuck
  at the v2.0.0-era content).

## [3.1.1] - 2026-07-13

### Fixed
- **Update checks now share ONE wire-contract implementation.** New
  `src/core/update-check.ts` implements the `/v1/updates/check` contract;
  `plugin.ts`, the version manager, and the background scheduler's live
  fallback all route through it. The latter two previously called paths
  the backend never served (`/check`, `/updates/latest`), so their remote
  checks could never succeed against the hosted backend.

### Changed
- **Native app-store version paths documented as extension points.** The
  `/app-version` endpoints used by the native app-store update module are
  now explicitly documented (JSDoc + docs) as custom-backend extension
  points rather than hosted-backend routes. No public API changes.

## [3.1.0] - 2026-07-02

### Added
- **`exports` map in package.json.** Modern conditional exports
  (`types`/`import`/`require`) with `./dist/*` and `./cli/*` wildcard
  passthrough so existing deep imports keep resolving. Legacy
  `main`/`module`/`types`/`unpkg` fields retained.
- **`website/.env.production`.** Production builds now always bake the
  production backend URL; the dev `.env` can safely point at localhost.
- **Composite index `builds(app_id, channel, status, created_at)`.**
  Covers the update-check lookup's sort; removes a filesort from the
  hottest query.

### Changed
- **Update-check hot path (backend).** The two per-request DB writes
  (device activity + analytics event) now run after the response is
  sent (`dispatch(...)->afterResponse()`), and the latest-build lookup
  is cached for 45s with model-event invalidation. Rollout bucketing
  stays per-device and uncached.
- **`analytics:cleanup` now also prunes `analytics_events`** in 5000-row
  chunks (previously only device-activity rows; the events table grew
  unboundedly).
- **Web validateUpdate() reuses downloaded bundle bytes.** Validating a
  bundle right after `download()` no longer re-downloads it to hash.
- **Landing page animation engine loads lazily** (LazyMotion): ~44 KB
  of framer-motion moves off the first-paint critical path.
- **Firebase Hosting config consolidated** to the repo root with
  long-lived immutable caching for hashed assets and revalidation for
  HTML.
- CORS `supports_credentials` disabled (bearer-token auth needs no
  credentialed CORS).

### Removed
- 9 dead env keys from `website/.env` (Firebase-era), 10 commented-out
  debug lines in `src/web.ts`, 2 framework scaffold test files.

### Fixed
- Doc drift: backend is Laravel 13 (not 11); the test suite is PHPUnit
  (not Pest); canonical backend host is `nativeupdatebe.aoneahsan.com`.

## [3.0.1] - 2026-05-11

### Added
- **Documentation site.** A new public Docusaurus documentation site
  ships alongside the marketing site. 58 pages total: SDK reference
  (23), CLI reference (9), Backend setup (5), Platform guides (3),
  Tutorials (2), How-to guides (6), Concepts (6), Getting Started (2),
  About + intro pages. Full Diátaxis coverage. Lives in the sibling
  `native-update-docs/` repository; deployed to Firebase Hosting at
  `docs.nativeupdate.aoneahsan.com`. Discovery files (`robots.txt`
  with 30+ AI-bot allowlist, `llms.txt`, `llms-full.txt`, `humans.txt`,
  `.well-known/security.txt`, `sitemap-index.json`, `sitemap.xml`)
  and 3 JSON-LD blocks per page (WebSite, SoftwareApplication,
  Organization) for AI-search citability.
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`.** 10-section
  DIY security checklist covering dep hygiene, authentication,
  authorization, CORS/CSRF, bundle integrity, file safety, data
  handling, operational safety, mobile platform integration,
  9 specific attack paths, and a final sanity sweep.
- **`docs/PERFORMANCE.md` + `tools/bench/`.** Vitest microbench
  scaffold for the SHA-256 checksum and RSA-SHA256 signature hot
  paths, with calibration targets and a regression-investigation
  workflow.
- **CI: example-bundle workflow.** `.github/workflows/example-bundle.yml`
  builds, signs, and attaches an OTA bundle from `example-apps/react-capacitor`
  to each GitHub Release. Also runs weekly as a drift-detection canary.
- **Example-app capability cards.** `example-apps/react-capacitor/src/App.tsx`
  now demonstrates App Update (`getAppUpdateInfo` + `openAppStore`),
  App Review (`canRequestReview` + `requestReview`), and Background
  Update (toggle with `allowMeteredConnection` + `nextCheckTime`)
  alongside the existing Live Update flow. One section per feature
  area.

### Fixed
- **`website/src/pages/ExamplesPage.tsx`.** Removed the stale third
  example card advertising the `example-apps/firebase-backend`
  directory, which was deleted in v3.0.0. The GitHub source link
  404'd and the description ("Firestore manifests") contradicted the
  website's own v3 architecture rule.

### Documentation
- **`docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`**
  produced by the production-readiness audit Batch 9 sweep. Documents
  3 deferred follow-ups (stale MDX docs mirror, HomePage missing
  Screenshots/Demo section, DocsPage size violation) and 7 surfaces
  confirmed healthy.
- **`docs/MARKETING_WEBSITE_TRACKER.md`** annotated as SUPERSEDED with
  a redirect block to the new findings doc.
- **`example-apps/react-capacitor/README.md`** documents the React 18
  vs 19 version-choice reasoning (the plugin is React-version-agnostic;
  the example pins React 18 to maximise readable audience).

### Closed
- **Production-readiness audit (10 batches)** initiated 2026-05-08 is
  complete as of 2026-05-11. Authoritative tracker:
  `docs/tracking/production-readiness-audit-tracker.json`. The flow
  enters a 7-day cooldown; next allowed re-run 2026-05-18.

## 3.0.0 development draft (not published) — 2026-05-04

### Removed (BREAKING)
- **Firestore backend.** `backendType: 'firestore'` and the
  `firestore: { … }` config field are gone. The plugin now speaks HTTP
  to a single backend (the hosted Native Update SaaS / Laravel
  reference implementation in `backend/`). Apps using the Firestore
  branch must switch to `serverUrl` + `apiKey` — see
  [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md).
- **`src/firestore/` module.** `FirestoreClient`, `ManifestReader`,
  `firestore.rules`, `firestore.indexes.json`, the schema types, and
  the `FirestoreConfig` public export are removed.
- **`example-apps/firebase-backend/`.** The standalone Firebase Cloud
  Functions example is removed; `example-apps/node-express/` is the
  reference HTTP implementation of the `/v1/updates/check` contract.

### Changed
- Rollout / device-info / update-check types moved to
  `src/types/rollout.ts` and are re-exported from the package root.
  `FirestoreTimestamp` is replaced by `RolloutTimestamp` (`number |
  string | Date`) with a `toEpochMs()` helper.
- Website auth-service drops the Firestore user-profile mirror. The
  Laravel `ValidateFirebaseToken` middleware already upserts the user
  record from verified token claims on every authenticated request, so
  the client mirror was redundant.

## [2.0.0] - 2026-04-18

### Native (Android + iOS)
- **Boot-time bundle re-verification.** On every cold start the plugin
  re-hashes the active OTA bundle and compares against the checksum
  stored at install time. If the host app configured a public key and the
  bundle carries a signature, the signature is re-verified too. Mismatch
  triggers an immediate rollback to the previous known-good bundle and
  emits `updateStateChanged` with `status: 'ROLLBACK'`. Closes an
  on-disk-tampering gap on rooted/jailbroken devices.
- **Automatic rollback on crash loop.** Activating a bundle marks it as
  pending-verify. Each cold start before `notifyAppReady()` fires
  increments a counter; after 2 failed boots the plugin rolls back to
  the previous bundle automatically. Catches a bundle that crashes the
  app before it can tell the plugin it booted cleanly.
- Bundle metadata now persists the signature alongside checksum so the
  boot re-verify can run without needing the manifest or a re-download.
- **iOS zip-slip + zip-bomb protection.** Bundle extraction now inspects
  every archive entry before writing to disk: rejects symlinks, absolute
  paths, and any path that resolves outside the destination directory,
  and caps total uncompressed size at 500 MB. A malicious bundle can no
  longer overwrite files outside the sandbox or exhaust device storage.
  (Android does not currently extract bundles in-plugin; when that is
  added, the same validation must be applied.)
- **Secure storage is now always on.** Android persists secrets only
  through `EncryptedSharedPreferences` (Keystore-backed); iOS persists
  only through the Keychain. The `secureStorage: false` opt-out is
  removed — passing it is ignored. On web, `initialize()` config is
  sanitised before write-through to `localStorage`: `apiKey`, top-level
  and `liveUpdate.publicKey`, and `security.publicKey` are stripped, so
  a compromised script or stale cache cannot surface the credential.
  Host apps must pass the apiKey/publicKey on every `initialize()`.
- **Android background retries are bounded + backoff-aware.** All three
  enqueue sites (periodic, one-shot, notification-action) now pass
  `setBackoffCriteria(EXPONENTIAL, 30s)`. The worker itself caps at
  5 retry attempts per run, so a persistently-failing server can no
  longer burn battery in a tight retry loop — total wall-clock budget
  for a failing run is ~15 minutes before falling through to the next
  scheduled tick.
- **iOS background-task diagnostics.** `BGTaskScheduler.submit` errors
  are now classified (`.notPermitted`, `.tooManyPendingTaskRequests`,
  `.unavailable`) and logged with actionable messages. `.notPermitted`
  almost always means the host app's `Info.plist` is missing the
  scheduler identifier — previously a silent failure. We also cancel
  any prior pending request before resubmitting to dodge the
  "already-scheduled" edge case observed on a few iOS versions. Host
  apps must declare `BGTaskSchedulerPermittedIdentifiers` with
  `com.aoneahsan.nativeupdate.background` in their own Info.plist —
  the framework's plist does not propagate to the app bundle.

### Security (BREAKING)
- **Signature verification fails closed.** If the host app configures
  `publicKey`, `requireSignature`, or `enableSignatureValidation`, a missing
  signature now throws instead of silently passing. Previously, a manifest
  with the signature field stripped out would bypass all integrity checks.
- **Checksum verification fails closed.** `verifyChecksum(data, '')` now
  throws. Every OTA bundle manifest must ship a SHA-256 checksum; a missing
  one is treated as tampering.
- **Monotonic version enforcement persists across reinstalls.** The plugin
  now records the highest version ever applied per channel in Preferences
  and refuses to apply any older bundle — even if the active-bundle state
  was wiped. Closes a downgrade-attack path.
- **`setUpdateUrl()` is deprecated and ignored at runtime.** The update
  server URL is fixed at `initialize()` time. Runtime mutation was an XSS
  attack path (compromised WebView could repoint updates to a hostile
  host). Re-call `initialize()` to switch servers.
- **Removed `allowDowngrade` from `UpdateOptions`.** Downgrades are a
  debug/recovery operation and do not belong in a production option flag.
- **Removed `enableEncryption`, `encryptionKey`, `encryptionSalt` from
  the public API.** Bundle encryption was only wired on the web path and
  never implemented on Android or iOS — the option shipped a false
  guarantee. Sign bundles (RSA-PSS/ECDSA) and serve them over HTTPS; the
  plugin's existing verification is the correct integrity primitive.

### Backend (native-update/backend)
- API key checksum comparison uses `hash_equals` (timing-safe) — closes a
  byte-by-byte response-time leak on brute-force against short suffixes.
- Bundle download asserts `build->app_id === authenticated app->id` as
  defense-in-depth beyond the signed URL.
- Device identifiers are HMAC-SHA256 hashed (keyed by `APP_KEY`) via an
  Eloquent mutator before landing in `analytics_events` and
  `device_activities`. Casual DB access can no longer correlate a row back
  to a specific device.
- Build upload rejects versions ≤ current channel head unless an explicit
  rollback flow is used. Prevents accidental and malicious downgrades on
  live channels.
- `GET /api/health` unauth'd endpoint added for Hostinger uptime pings.
- `/api/v1/*` now carries a route-level `throttle:600,15` as
  defense-in-depth on top of per-key rate limiting in middleware.
- `.env.example` tightened for production defaults: `APP_ENV=production`,
  `APP_DEBUG=false`, `LOG_LEVEL=warning`, `LOG_CHANNEL=daily`,
  `DB_CONNECTION=mysql`.
- **Signed bundle URLs include checksum + app_id in their signed payload**
  and `BundleController::download` re-asserts both against the `Build`
  row before streaming. A replayed URL whose Build was flipped to
  archived now returns 403 instead of serving the old bundle.
- **Signed URL TTL moved from 5 minutes → 30 minutes and made
  configurable** via `NATIVE_UPDATE_DOWNLOAD_TTL_MIN`. Five minutes
  frequently expired mid-download on a slow mobile link.
- **Bundle downloads stream through Laravel**, never redirect to the
  underlying storage URL — comment enforces the invariant. Keeps auth,
  rate-limit, and audit in one chokepoint.
- **Signing-key decryption is now per-request memoised** in
  `SigningKey::getPrivateKey()`. `rotate()` and `revoke()` clear the
  cache so stale keys can't leak across a long-running worker.

### Optimization
- **Resume-download correctness.** `resumeDownload()` now records whether
  the server actually returned HTTP 206 (Partial Content) and decides
  whether to concatenate the partial prefix or discard it accordingly.
  Previously a server that fell back to HTTP 200 (full response)
  silently produced a corrupted bundle by double-writing the prefix —
  a latent corruption bug on CDNs that don't honour Range.
- **Jittered exponential backoff on download retry.** `downloadWithRetry`
  now adds ±25% random jitter to each retry interval. Avoids the
  thundering-herd scenario where many clients retry in lockstep after a
  common failure (CDN blip, server restart) and hammer a recovering
  server simultaneously.
- **Auto-cleanup is now the default.** After a successful bundle apply
  the plugin keeps the last 3 bundles (active + 2 recent) and deletes
  the rest. Host apps that want the old every-bundle-forever behavior
  can pass `cleanupOldBundles: false` explicitly.

### Payments (BREAKING)
- **Stripe + Cashier removed; PayPal (`srmklive/paypal`) takes over.**
  New `SubscriptionController` exposes `subscribe → activate → cancel /
  resume / changePlan` with PayPal's approval-URL flow. Webhook endpoint
  moved from `/api/webhooks/stripe` → `/api/webhooks/paypal`, with a new
  `PayPalWebhookController` that verifies transmissions via PayPal's
  own `verifyWebHook` API.
- New migration `2026_04_18_000001_add_paypal_provider_to_subscriptions`
  introduces provider-agnostic columns (`provider`,
  `provider_subscription_id`, `provider_status`, `provider_plan_id`) on
  `subscriptions`, `subscription_items`, and `users`. Legacy `stripe_*`
  columns are kept nullable for one release to ease rollback.
- `.env.example` replaces `STRIPE_*` with `PAYPAL_MODE`,
  `PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`, `PAYPAL_PLAN_PRO`,
  `PAYPAL_PLAN_ENTERPRISE`, `PAYPAL_WEBHOOK_ID`.
- `User` model drops the Cashier `Billable` trait and grows an
  `activeSubscription()` helper against the new schema.

### Migration
- Apps relying on `allowDowngrade: true` in `UpdateOptions` will fail to
  apply older bundles. Remove the flag and treat rollback as a separate
  flow.
- Apps passing `enableEncryption`, `encryptionKey`, or `encryptionSalt`
  to `initialize()` or `configure()` will see them silently dropped.
  Rely on signature + checksum verification for integrity.
- Apps calling `setUpdateUrl()` at runtime will receive a deprecation
  warning and the call is a no-op. Pass `serverUrl` to `initialize()`.

## [1.4.9] - 2026-03-11

### Added
- Firestore-backed manifest reads through `backendType: 'firestore'`
- Secure manifest lookup support via `apiKeys/{apiKey}/manifests/{channel}`
- Concrete no-cost backend implementation guide for `website + Firestore + Google Drive`

### Changed
- Website dashboard publish flow aligned to Google Drive asset uploads plus Firestore manifest publishing
- Website dashboard configuration/docs now recommend Firestore instead of the old `/api/updates` path
- Package config types now expose Firestore configuration for production app integration

### Fixed
- Manifest publishing now writes the full manifest shape to both secure and compatibility Firestore paths
- Google Drive asset uploads now preserve correct filenames for ZIP bundles and generated manifest files

## [1.4.5] - 2026-02-25

### Changed
- Updated all dependencies to latest versions
- Full verification suite passing (81 tests, 0 lint warnings)
- Android Gradle build verified (assembleDebug successful)
- Website and Firebase Functions builds verified
- Release-ready state confirmed

### Maintenance
- Package updates: Capacitor 8.x, TypeScript 5.9.3, Vitest 4.0.18, ESLint 9.39.2
- Node.js engine requirement: >=24.13.0

## [1.0.7] - 2025-08-15

### Fixed
- **Critical Android Build Issues**:
  - Fixed Google Play app-update library dependencies by using explicit version 2.1.0 instead of variable
  - Resolved kotlinVersion resolution issues by hardcoding version in gradle plugin
  - Made all Google Play Services dependencies use explicit versions to prevent resolution errors
  - Added variables.gradle file for better variable management
  - Ensured no manual intervention is required by users

### Changed
- Updated package version to 1.0.7
- Hardcoded critical dependency versions in Android build.gradle to prevent resolution issues

## [1.0.6] - 2025-08-15

### Fixed
- **Android Build Issues**:
  - Fixed Google Play app-update library version error (changed from non-existent 18.2.0 to correct 2.1.0)
  - Fixed `kotlinVersion` MissingPropertyException by properly defining it in buildscript ext block
  - Added missing Kotlin stdlib dependency
  - Reorganized build.gradle structure to ensure proper variable scope

### Documentation Fixes
- Corrected all API method references to match TypeScript definitions
- Fixed method signatures and parameters across all documentation
- Updated event names to match the 4 defined events (downloadProgress, updateStateChanged, backgroundUpdateProgress, backgroundUpdateNotification)
- Removed references to non-existent methods
- Fixed broken documentation links

### Android Configuration
- kotlinVersion: 1.9.22 (stable version)
- playAppUpdateVersion: 2.1.0 (correct Google Play version)
- playReviewVersion: 2.0.1
- All dependencies now use proper version variables

## [1.4.0] - 2026-01-19

### Added

- Complete TypeScript implementation with strict typing
- Core plugin architecture with modular design
- Comprehensive error handling system
- Security validation framework
- Bundle management system
- Download manager with retry logic
- Version management capabilities
- Configuration manager
- Logging system with multiple log levels
- Cache management
- Background update support
- Plugin initialization system

### Changed

- Migrated from class-based to functional architecture
- Improved type definitions and interfaces
- Enhanced security with input validation
- Better error messages and error codes

### Fixed

- Removed circular dependencies
- Fixed TypeScript compilation issues
- Proper exclusion of test files in tsconfig
- Removed console.log statements in favor of Logger

## 0.0.2 development draft (not published)

### Added

- Comprehensive documentation for all features
- Bundle signing and security utilities
- CI/CD pipeline with GitHub Actions
- Example update server implementation
- TypeScript strict mode
- ESLint v9 flat config support

### Fixed

- Security vulnerabilities in update process
- TypeScript compilation errors
- Path traversal prevention

### Security

- Enforced HTTPS for all update downloads
- Added RSA signature verification
- Implemented checksum validation
- Added certificate pinning support

## 0.0.1 development draft (not published)

### Added

- Initial release of Capacitor Native Update plugin
- Live/OTA update functionality
  - Bundle download and management
  - Multiple update strategies (immediate, background, manual)
  - Delta update support
  - Automatic rollback on failed updates
  - Update channels (production, staging, development)
  - End-to-end encryption and signature verification
  - Bundle integrity checks with SHA-256/512 checksums
- Native app update functionality
  - App store version checking
  - Immediate and flexible update flows (Android)
  - Direct app store navigation
  - Version comparison and update priority
- App review functionality
  - In-app review prompts using native APIs
  - Smart triggering with configurable conditions
  - Rate limiting to respect platform quotas
- Security features
  - HTTPS enforcement by default
  - Certificate pinning support
  - Public key signature verification
  - Input validation and sanitization
  - Secure storage using platform keystores
- Platform support
  - iOS implementation using Swift
  - Android implementation using Kotlin
  - Web fallback implementation
- Comprehensive TypeScript definitions
- Example application demonstrating all features
- Extensive documentation
  - API reference
  - Security guidelines
  - Migration guide
  - Feature overview

### Security

- Enforced HTTPS for all update operations by default
- Required checksum validation for all bundle downloads
- Implemented path traversal prevention
- Added secure storage for sensitive configuration

### Known Issues

- ESLint configuration needs update for v9 compatibility
- Certificate pinning requires manual certificate configuration
- Delta updates require server-side implementation
