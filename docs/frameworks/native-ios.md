---
sidebar_position: 1.5
title: Native iOS (Swift)
description: Signed over-the-air asset updates with rollback and the update floor for native Swift and SwiftUI iOS apps, with the NativeUpdateSDK Swift package.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Native iOS (Swift)

`NativeUpdateSDK` brings Native Update to an iOS app written in Swift or SwiftUI. It uses the same account,
licence and dashboard as the Capacitor plugin.

**What it updates:** an *asset bundle*, a ZIP of files your app reads (images, JSON config, copy), never code.
App Store Review Guideline 2.5.2 doesn't allow a native app to download code, and the server never offers an iOS
app a code bundle. For code changes, ship an App Store release; the update floor brings people onto it.

| Package | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| Version | 1.4.0, from repository tag `v5.2.0` |
| iOS | 16.0, Swift 5.9 |
| Dependencies | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. CryptoKit, Security and URLSession come with the system. |

## Install

In Xcode, choose **File → Add Package Dependencies**, enter `https://github.com/aoneahsan/native-update` and add
the `NativeUpdateSDK` library to your app target. In a `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

The package ships its own privacy manifest (`UserDefaults`, reason `CA92.1`), so the app's privacy report
includes it.

## Start it

Initialise once at launch, before any screen reads an updated file. It runs the cold-start checks there:
integrity, rollback, new binary.

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

Once the first screen is up and working, on every start:

```swift
NativeUpdate.notifyAppReady()
```

## Read updated files

`file()` returns the updated copy from the active bundle, or `nil` when the bundle doesn't have it. Fall back to
the copy built into the app:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## Check and download

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` switches straight away instead. The default, `.nextStart`, never changes files
under a screen that is already showing.

## Publish a bundle

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` marks the ZIP as files. A Capacitor or React Native app is never offered it, and this
package is never offered a web bundle.

## What it guarantees

- **Integrity:** a bundle is used only after its SHA-256 matches and its RSA-SHA256 signature verifies with your
  public key. Both are checked again on every cold start. Signatures can only be turned off in a debug build.
- **Safety:** unpacking refuses any entry that escapes its folder and anything over the size limits (100 MB
  download, 300 MB unpacked by default).
- **Rollback:** a new bundle that hasn't reached `notifyAppReady()` within two cold starts is rolled back, and
  that bundle is never offered to that device again.
- **New binary:** an App Store update retires bundles made for the older build.
- **Disk:** bundles live in Application Support, excluded from backup. After a healthy start, only the active
  bundle, its rollback target and a staged download are kept.
- **Delta downloads:** when the device runs a version the server still holds, it downloads a small `NUDELTA/1`
  patch and rebuilds the new bundle from the current one, then checks it exactly like a full download. Any problem
  falls back to the full download.

## Update floor

`UpdateFloor.check(.coldStart)` at launch and `UpdateFloor.check(.resume)` when the app comes back read the
lowest version you allow on iOS. Below it the app first tries its own asset update, then shows your notice for a
few starts, then reports the device; in block mode it blocks. Your app draws the notice and the block;
`UpdateFloor.updateNow()` opens the App Store page.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

Set the floor in the dashboard or with `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## Sample app

`sdk/ios/Example` in the repository is a SwiftUI app on this package: the active bundle, check, download for the
next start or now, and the floor's notice and block.

## Error codes

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, on `NativeUpdateError.code`. Messages never contain file paths or keys.
