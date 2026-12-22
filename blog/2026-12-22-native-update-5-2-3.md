---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Native Update 5.2.3 release notes, with 5.2.0 to 5.2.2: iOS live updates rebuilt, Swift Package Manager, a bundle for each platform, and sample projects."
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0 was published on npm on 2026-12-18, and 5.2.3 followed on 2026-12-22. If you're on an earlier 5.2, install 5.2.3: it holds every fix below. The full release history is in the [changelog](/changelog).

<!-- truncate -->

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

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy).** One Native Update app can now hold a separate bundle for each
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
- **[Swift Package Manager](/platforms/ios).** The package ships a `Package.swift`, which `npx cap add ios` uses on Capacitor 9.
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
