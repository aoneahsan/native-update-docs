---
sidebar_position: 2
title: iOS Platform Guide
description: Everything you need to wire native-update into an iOS Capacitor app — Info.plist keys, BGTaskScheduler permitted identifiers, background mode capabilities, ATS exceptions, SKStoreReviewController throttling, keychain usage, App Store Review guideline compliance, privacy manifest entries.
keywords: [native-update ios, capacitor ios ota, bgtaskscheduler permitted identifiers, skstorereviewcontroller throttling, ios background app refresh native update, app store review guidelines ota]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS Platform Guide

`native-update` runs on iOS as a Capacitor plugin written in Swift. The runtime SDK reaches iOS through the Capacitor bridge. Background tasks need host-app capabilities; App Store redirects and review prompts use platform APIs. This page covers the required host configuration and device checks.

The work breaks into five areas: deployment target and Capacitor version, Info.plist additions (BGTaskScheduler identifiers, background modes, ATS), Privacy manifest, App Store Review guideline considerations, and TestFlight / Xcode debugging. The order in this page matches the order to add them to a fresh Capacitor iOS project.

## Deployment target and dependencies

The plugin's `NativeUpdate.podspec` requires `ios.deployment_target = '16.0'`. Your host app's `ios/App/Podfile` should match or exceed this. Version 5.2.0 is tested on the iOS Simulator; check your upgraded app on a device before you release it.

The plugin depends on one package, [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, which unpacks bundles; SPM and CocoaPods fetch it for you. The Swift Package Manager path (`File → Add Package Dependencies` in Xcode 15+) and the legacy CocoaPods path both work. Capacitor 9 prefers SPM; the plugin supports both. For SPM:

```
File → Add Package Dependencies → choose the `native-update` package
```

For CocoaPods:

```bash
cd ios/App
pod install
```

`npx cap sync ios` runs whichever you have set up. Mixing SPM and CocoaPods in the same project works for Capacitor's core packages but causes header-search-path conflicts with `native-update` — pick one and stick to it.

## Info.plist additions

If you enable background checks, add the task identifier and background app refresh mode to your host app's `ios/App/App/Info.plist`. iOS reads the host app's file for runtime capabilities.

### BGTaskSchedulerPermittedIdentifiers

The background-update feature uses `BGTaskScheduler` (iOS 13+). iOS only fires background tasks whose identifier appears in this allowlist. Without it, every `BGTaskScheduler.shared.submit()` call returns `.notPermitted` and background updates silently never run.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

The identifiers support iOS background task registration. The current `BGAppRefreshTask` flow checks availability; it does not download or apply a Live Update bundle. iOS chooses when the task runs.

If you change the plugin's identifiers (forking the plugin), update both this key AND the plugin's `BackgroundUpdatePlugin.swift` constants — the strings must match exactly or iOS rejects the registration. Do not change the identifiers unless you understand the consequence (every existing user's scheduled task becomes orphaned and re-schedules on next launch).

### UIBackgroundModes

The current background-update feature uses `BGAppRefreshTask` and requires the background app refresh mode. It does not register a `BGProcessingTask`.

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

In Xcode's Signing & Capabilities pane, enable the background fetch/app refresh capability for the host app. Confirm the generated `UIBackgroundModes` value in the built app.

A capability you do not need for this API: "Remote notifications". Its optional iOS update-available notification is a local notification posted after a background check; it does not use APNs. Request local notification permission before relying on it.

Register the background task when the app starts, so iOS can run a check even when it opens the app without a screen:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

The plugin's bundle download uses URLSession over HTTPS. Apple's App Transport Security (ATS) is on by default and rejects plain HTTP. The plugin's own Info.plist (for the framework, not the host app) sets all `NSAllowsArbitraryLoads*` flags to `false` explicitly — defense-in-depth in case a host app accidentally permits arbitrary loads.

The CLI `server start` command is a local inspection server, not a v5 device update backend. An ATS exception does not make it compatible with the native SDK. Use the hosted service or an HTTPS backend that implements the [API contract](/backend/api-contract) for device tests.

### Update prompt copy (optional)

The plugin uses `SKStoreReviewController` for in-app reviews; the system handles all copy. The plugin does NOT prompt the user for an update via an iOS-controlled UI — Apple does not provide an "App Update Prompt" API equivalent to Android's Play In-App Updates. If you want a custom prompt before redirecting users to the App Store, surface that prompt in your own React/Vue/etc. UI and call `NativeUpdate.openAppStore()` on confirm.

## Privacy manifest (iOS 17.4+)

Apple requires a privacy manifest that declares use of required-reason APIs. From 5.2.0 the plugin ships its own `PrivacyInfo.xcprivacy` with the two entries below, and Xcode adds it to the app's privacy report. An app on an earlier version declares them in its own manifest. See [Apple's privacy manifest documentation](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).

The iOS source uses two required-reason API categories relevant to this example:

`NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`) — the plugin caches non-sensitive state like the last sync timestamp. The reason code is `CA92.1` ("Access info from same app, per documentation").

`NSPrivacyAccessedAPICategoryFileTimestamp` (`File timestamp APIs`) — the plugin checks bundle file mtimes during install. The reason code is `C617.1` ("Inside app or group container").

Your host app's `PrivacyInfo.xcprivacy` (drop into `ios/App/App/`):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

Review the app and every included SDK for additional required-reason APIs. Use Xcode's generated privacy report and the App Store Connect upload result to validate the final archive; the host app's complete declaration depends on its other dependencies too.

## SKStoreReviewController throttling

The plugin's `requestReview()` calls `AppStore.requestReview(in:)`. Apple's documented limit is 3 prompts per user per 365-day window per app. iOS itself enforces this — your code can call `requestReview()` as often as you like; iOS will silently no-op the 4th+ call.

The plugin layers its own throttling on top, configurable via `AppReviewConfig`:

`minimumLaunchCount` (default 3) — won't request a review until the app has launched this many times.

`minimumDaysSinceInstall` (default 7) — won't request a review until this many days after the first launch.

`minimumDaysSinceLastPrompt` (default 90) — won't send another plugin request within that period. It does not guarantee that the system will display a sheet.

There is no programmatic feedback from iOS about whether the prompt appeared. A successful native call returns `shown: true` and the compatibility alias `displayed: true`; neither confirms visible UI. Treat the call as best effort.

See [SDK Reference → App Review → Overview](/reference/sdk/app-review/overview) for the configurable knobs and the recommended call-site pattern.

## App Store Review guideline compliance

[App Store Review Guideline 2.5.2](https://developer.apple.com/app-store/review/guidelines/) restricts downloaded code that introduces or changes an app's features or functionality. The use of a `WKWebView` does not grant blanket approval for every OTA payload. Keep the submitted binary functional, limit OTA payloads to changes allowed by the current guideline, and review a planned release against that rule before publishing it.

Two boundaries the plugin respects, that you should not push against:

The plugin only replaces web assets — HTML, CSS, JS, fonts, images. It does NOT swap native Swift binaries; it cannot, because iOS app sandboxing prevents apps from executing arbitrary binaries from app storage. If you try to ship a bundle that includes a `.dylib` or compiled native code, the plugin's bundle-create CLI will accept it (it ZIPs everything you point at) but the install will fail at runtime when iOS refuses to load the binary.

The plugin's `min_native_version` field is the canonical way to coordinate JS that depends on new native code. Push a new app-store binary first; once it has a healthy adoption rate, push the OTA bundle with `min_native_version` set to the new binary version. Older binaries skip the bundle automatically.

Two review risks to check in the host app:

**Downloaded code changes functionality.** Ship new native capabilities and material features in the submitted binary. Do not use OTA delivery to turn a minimal submitted shell into a different app.

**Incomplete submitted app.** Make the installed binary usable before it receives any update. Test the first launch with update checks unavailable.

## Keychain usage

The signing **public** key is supplied in the app's initialization config. There is no `setSigningKey()` method and the SDK does not fetch a replacement trust key from the update server. A device replacement installs the app binary and receives the public key configured in that binary. Keep the signing **private** key outside the app. Rotating the trusted public key requires a new binary release; see [Rotate signing keys](/how-to/rotate-signing-keys).

## TestFlight and Xcode debugging

The In-App Review API and the bundle-signature-verification path are the two iOS-specific features that benefit from TestFlight testing:

For In-App Review prompts, test the call in a development build. [Apple's StoreKit documentation](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) says the review view is shown in development mode, while a TestFlight-distributed build does not display it. In production, the platform may suppress a request; the plugin's `shown` result does not prove visible UI.

For bundle signature verification, use `npx native-update bundle verify` with the public key configured in the host app. A mismatch between that key and the signing private key will fail regardless of how the app binary was distributed. The SDK does not read `native-update.config.js` by filename; the host app must pass the trusted key during initialization.

Useful Xcode log filters during debugging (Console.app → process: your app name):

`native-update` — every plugin log line is prefixed with this string. Filter Console.app and you see only this plugin's output.

`BGTaskScheduler` — iOS system logs about background-task scheduling. If checks do not run, inspect registration and submit errors, then verify the host app's identifier and background mode in its built Info.plist.

`SKStoreReviewController` — useful when examining review requests, but do not assume system logs reveal whether a particular user saw a sheet.

## What the plugin does NOT do on iOS

Push-notification-driven updates. The plugin can post local update-available notifications on Android and iOS after a background check. It does not receive APNs pushes or use a push to start an OTA download. If you need APNs-driven behavior, you must build that integration in the host app.

Forced app-store updates. iOS has no Play-style in-app binary install flow. The plugin's `getAppUpdateInfo()` compares the installed binary version with the App Store lookup result; `performImmediateUpdate()` opens the App Store on iOS. The host app decides whether to block access while an older binary is installed.

WatchOS / tvOS / visionOS support. The plugin compiles for iOS only. Capacitor's WatchOS extension support is limited and the plugin has not been tested there. File an issue if you need this.

## Smoke testing on iOS

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

Run on a simulator or device and confirm:

A `NativeUpdate.sync()` call from startup returns a `SyncResult` with `status`, such as `UP_TO_DATE` or `UPDATE_AVAILABLE`; native `sync()` checks availability without downloading or applying. Inspect the result and device logs for failures.

`NativeUpdate.notifyAppReady()` from the same code path completes without error. Same gotcha as Android: skipping this leaves the SDK in "pending review" state.

For background tasks, use a real device for the final scheduling check. Enable background updates, leave the app, and inspect task registration and availability-check results. iOS chooses when a scheduled task runs. For a debug-only simulation, Xcode can invoke the registered task identifier through LLDB:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

(Use this private debugging selector only in an Xcode-attached development build.)

## Next steps

- Read the [Android Platform Guide](./android.md) — the parallel surface for Android.
- Read [SDK Reference → Background Update → Overview](/reference/sdk/background-update/overview) for the cross-platform scheduling model.
- Read [SDK Reference → App Review → Overview](/reference/sdk/app-review/overview) for the recommended call-site pattern around Apple's review-prompt throttle.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
