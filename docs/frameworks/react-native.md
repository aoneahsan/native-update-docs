---
sidebar_position: 2
title: React Native
description: "Signed over-the-air JavaScript bundle updates with rollback, plus Play in-app update and review, for React Native 0.80+ with native-update-react-native."
keywords: [react native ota, react native code push alternative, react native bundle update, hermes ota update, native-update-react-native]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# React Native

`native-update-react-native` updates a React Native app's JavaScript bundle over the air, on the same account,
licence and dashboard as the Capacitor plugin.

| Package | `native-update-react-native` |
|---|---|
| Version | 1.4.0 |
| React Native | 0.80 or newer, New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, through CocoaPods |

## Install

```bash
yarn add native-update-react-native
```

The SDK starts natively, before React loads, so that a bundle which breaks the app can still be rolled back.
Point the React host at the active OTA bundle:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

On iOS the package needs iOS 16. The 0.88 template starts at 15.1, so raise both `platform :ios, '16.0'` in the `Podfile` and the app target's Minimum Deployments in Xcode. Start the SDK in `AppDelegate`, return the active bundle from `bundleURL()` in release builds, then run `pod install`:

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
}
```

## Use it from JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

For an update that has to run now, `download(info, 'now')` followed by `restart()` relaunches the app on the new
bundle. Only do this when the person expects the restart.

## Publish a bundle

Build the bundle the way a release build does, compile it to Hermes bytecode, and deploy the folder:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

Set `--min-native` to the app version the bundle was built against. A JavaScript bundle can only call the native
modules its binary has, so a release that adds or changes native code goes through the store.

For iOS, build with `--platform ios --bundle-output out/main.jsbundle` and compile it with `node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. A Hermes bundle runs only on the platform it was built for, so deploy each one with its platform: `--platform android` and `--platform ios`. Devices are offered only the bundle for their platform, or one deployed for all. Apps that already use one Native Update app per platform keep working as they are.

## Update floor

Set a minimum version for the app in Native Update. A device running anything older tries to update itself, then
tells its user, and in block mode it stops at a full-screen block.

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Below the floor:

1. The device updates itself first: Play's immediate update on Android, then a signed bundle for the next start. On that first
   run the verdict is `'wait'` for up to 10 minutes (the floor's first-run wait), so your app shows nothing yet. Call
   `NativeUpdate.updateFloorStatus()` again at `floor.waitUntil` or on the next resume; it makes no request.
2. Each later cold start shows your notice with the starts left. A resume never counts as a start, and neither does
   the relaunch `restart()` makes (on iOS it reloads React in the same process).
3. At the third of those starts (the floor can set 1 to 50) the device sends Native Update one stuck report with its
   update log. In block mode your app shows the block from then on; in observe mode, the default, the notice stays.
4. A device that reaches the floor sends one recovered ping.

The notice and the block are your app's own screens, in your words: the SDK draws nothing. Update Now opens the store
link the floor gives, any other HTTPS link it gives, or this app's own Play or App Store listing. Offline, no start is counted and
no report is sent; the device keeps to the last floor it read. A report carries the versions, OS, device model,
network type and update log under a random install id the SDK makes, and nothing personal.
`checkUpdateFloor(trigger, { storeUpdate: false })` or `{ otaUpdate: false }` skips that self-update step.

More: [Set an update floor](/how-to/set-an-update-floor).

## What it guarantees

- **Integrity:** a bundle runs only after its SHA-256 matches and its RSA-SHA256 signature verifies. Both are
  checked again on every cold start, before React loads.
- **Rollback:** a new bundle that hasn't reached `notifyAppReady()` within two cold starts is rolled back to the
  previous one, and that bundle is never offered to that device again.
- **New binary:** a store update retires bundles made for the older build.
- **Payload safety:** the server only offers a React Native app JavaScript bundles, never a native asset set.
- **Delta downloads (1.2.0+):** when the device runs a version the server still holds, it downloads a small `NUDELTA/1`
  patch and rebuilds the new bundle from the current one, then checks it exactly like a full download. Any problem
  falls back to the full download.

## Play in-app update and review

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
