---
sidebar_position: 1
title: Android Platform Guide
description: Everything you need to wire native-update into an Android Capacitor app — required permissions, manifest additions for background updates, WorkManager constraints, Play Core integration, ProGuard rules, signing setup, and Play Console-compliance pitfalls.
keywords: [native-update android, capacitor android ota, workmanager background update, play core in-app update, proguard rules native update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Android Platform Guide

`native-update` runs on Android as a Capacitor plugin written in Kotlin. The runtime SDK reaches Android through the standard Capacitor bridge, but several features — background updates, in-app store updates, in-app reviews — require host-app integration that the plugin can't perform on your behalf. This page is the exhaustive list of what you have to add to your Android project. Plan ~30 minutes for first-time integration on a fresh Capacitor app; less for an existing one.

The integration work splits into four areas: SDK + permission setup, manifest additions for the background-update service, Play Core dependency wiring for native app updates and reviews, and the release-build concerns (ProGuard / R8, signing). Each area is small in isolation; the order in this page mirrors the order to add them.

## Capacitor and Android-Gradle versions

The plugin's `android/build.gradle` sets a minimum SDK of 26 and compiles against SDK 37 with AGP 9.4.1. AGP supplies Kotlin. The plugin uses Play Core 2.1.0 for in-app updates and Play Review 2.0.2 for in-app reviews. Your host app controls its target SDK and should meet its current Play requirements.

v5 supports Capacitor 9 only. Mixing Capacitor majors between your host app and other plugins is a common source of `Duplicate class` errors at build time — keep `@capacitor/core`, `@capacitor/android`, and `@capacitor/cli` on the same major version.

## Required permissions

The plugin's `android/src/main/AndroidManifest.xml` declares six permissions that auto-merge into your host app's manifest at build time. You should know what each one does, because the Play Console will ask. The first two are always required; the next four are only required if you enable background updates.

`INTERNET` and `ACCESS_NETWORK_STATE` are normal permissions Android grants at install time without prompting. The first lets the SDK use HTTPS for update checks and downloads; the second lets the background worker check connectivity.

`WAKE_LOCK` supports WorkManager jobs. `FOREGROUND_SERVICE` supports foreground service mode when used. `POST_NOTIFICATIONS` is required from Android 13 (API 33) to show an update-available notification; the worker checks availability and does not download a bundle. `RECEIVE_BOOT_COMPLETED` lets WorkManager rehydrate scheduled jobs after a reboot.

If your app does not use the background-update feature (you only call `sync()` from the foreground), you can suppress the latter four permissions in your host app's manifest with the `tools:node="remove"` attribute. The plugin still works for foreground sync without them.

```xml
<!-- android/app/src/main/AndroidManifest.xml — only if NOT using background updates -->
<uses-permission
    android:name="android.permission.WAKE_LOCK"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.POST_NOTIFICATIONS"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.RECEIVE_BOOT_COMPLETED"
    tools:node="remove" />
```

Add `xmlns:tools="http://schemas.android.com/tools"` to the `<manifest>` root if it is not already there.

## Manifest additions for background updates

If you DO use background updates, two pieces of XML must live inside your host app's `<application>` tag — they cannot auto-merge from the plugin because they depend on WorkManager's foreground-service contract. The plugin ships these snippets in `android/manifest-additions.xml`. Without them: background-update calls crash with `ServiceNotFoundException` and notification action buttons appear but don't respond to taps.

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->

<!-- WorkManager foreground service for background updates -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Broadcast receiver for notification action buttons -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

The `tools:node="merge"` on the service tells Manifest-Merger to merge attributes if you already declare the same service (you usually don't), instead of failing the build with a duplicate-class error. The `android:exported="false"` on the receiver is required from Android 12 (API 31) onwards for any component that doesn't need to be reachable from outside your app — the receiver only handles intents the plugin itself fires.

## WorkManager constraints

`enableBackgroundUpdates()` schedules a `PeriodicWorkRequest` via WorkManager. The current plugin applies these constraints from `BackgroundUpdateConfig`:

`requireWifi` (default `false`) maps to `NetworkType.UNMETERED` when true; when false, the worker uses `NetworkType.CONNECTED`, which may include metered cellular. The current worker checks availability and does not download bundles. Set `requireWifi: true` if your app wants checks only on unmetered connections.

`respectBatteryOptimization` (default `true`) maps to WorkManager's `setRequiresBatteryNotLow(true)`. The OS decides what counts as battery not low; the plugin does not enforce a fixed percentage.

`minimumBatteryLevel` and a charging requirement are not enforced by this worker. Do not rely on either as a delivery gate.

WorkManager itself adds its own gating that you cannot override: Doze Mode and App Standby Buckets defer the worker for hours or days if the device decides the app is unused. The minimum interval for `PeriodicWorkRequest` is 15 minutes — the plugin enforces this minimum even if you pass a shorter `checkInterval`. See [SDK Reference → Background Update → Overview](/reference/sdk/background-update/overview) for the full constraint cascade.

## Play Core: in-app updates and in-app reviews

The plugin uses Google Play App Update 2.1.0 and defaults to Play Review 2.0.2 in `android/build.gradle`; a host build may override the version. Both dependencies come through the plugin. Play-managed in-app update flows require a Play-distributed installation; a sideloaded APK should use a separate update path.

Google controls when the In-App Review sheet appears and does not expose whether it appeared. A successful `requestReview()` result means the platform call completed, not that the person saw a sheet. See [SDK Reference → App Review → Overview](/reference/sdk/app-review/overview) for the plugin's own throttling.

For a realistic Play In-App Update test, install a Play-distributed test build with a higher available version and exercise the flow on a device. The review API can also be called in development, but a successful call does not prove that Play displayed a review sheet. Test the result handling without assuming a prompt appears.

## Network security configuration

The plugin requires HTTPS update endpoints and bundle URLs. The CLI `server start` command is a local bundle-inspection server, not a v5 device update backend. An Android cleartext exception does not add the missing v5 update-check route or make HTTP acceptable to the plugin. Use the hosted service or an HTTPS server that implements the [API contract](/backend/api-contract) for device testing.

The plugin's certificate-pinning feature (see [SDK Reference → Security → Certificate Pinning](/reference/sdk/security/certificate-pinning)) can add a configured public-key check on top of HTTPS.

## ProGuard / R8 rules

The plugin ships its own `android/proguard-rules.pro` which auto-applies when your host app enables R8 minification. The rules keep the plugin's public classes (`com.aoneahsan.nativeupdate.**`), OkHttp's internal classes (needed because OkHttp uses reflection for ALPN), Play Core's `com.google.android.play.**`, and AndroidX Security Crypto (`androidx.security.crypto.**`) intact.

If your host app's R8 step strips a class the plugin needs at runtime, you will see one of:

`NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager` — your minification removed plugin classes. Verify `getDefaultProguardFile('proguard-android-optimize.txt')` is being used (it includes consumer rules from libraries) and that no overzealous `-dontkeep` rule overrides the plugin's `-keep`.

`UnsatisfiedLinkError` mentioning OkHttp or Conscrypt — your config stripped OkHttp's reflection target. Add `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase` if it isn't already in the merged config.

`NoSuchMethodError` in Play Core flows — your config stripped a Play Core method. The plugin's `-keep class com.google.android.play.** { *; }` covers this; verify it merged.

For release builds:

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## Signing setup

Your host app needs to be signed by Google Play App Signing for the In-App Update API to work. The setup happens in the Play Console once per app — enable "Use Play App Signing" when you first upload an AAB to internal testing, and Play handles the signing for you.

For an OTA update, bundle-signature verification is separate from Android's APK signature. When `requireSignature` is enabled, the SDK verifies the RSA-SHA256 signature from update metadata against the trusted public key supplied at initialization. The CLI can generate a caller signature with `bundle sign`; the backend can also use a server-managed key. The device never reads a local `.sig` sidecar. See [SDK Reference → Security → Overview](/reference/sdk/security/overview).

## Play Console rejection rules

Two patterns surface frequently in Play Console rejections when shipping a Capacitor app with the plugin:

**Undeclared sensitive permissions.** The plugin's manifest-merged permissions are all non-sensitive (`INTERNET`, `WAKE_LOCK`, etc.) — but other Capacitor plugins frequently inject `CAMERA`, `RECORD_AUDIO`, or `ACCESS_FINE_LOCATION` into the merged manifest even when your app's code never uses them. Inspect the merged manifest at `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` before every upload. Sensitive permissions in the merged manifest require a privacy-policy disclosure plus a Data Safety form entry — and a sensible runtime-prompt UX inside the app.

**Notification declarations.** The background worker checks availability; it does not start a bundle download or show a persistent "Downloading update" foreground-service notification. If you configure update-available notifications, declare and request the notification permission required by your target Android version. Inspect your app's merged manifest and actual notification behavior before submission.

## Edge-to-edge and gesture insets

Android 15 (API 35) enforces edge-to-edge layouts and gesture navigation by default. The plugin's notification flow uses the system notification UI (not in-app), so the plugin itself has no edge-to-edge concerns. Your host app's own UI must handle WindowInsets correctly — see the Capacitor 9 migration guide. This is a host-app responsibility unrelated to `native-update`.

## Smoke testing on Android

After integrating:

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

Run on a device or emulator and confirm:

A `NativeUpdate.sync()` call from startup returns a `SyncResult` with `status`, such as `UP_TO_DATE` or `UPDATE_AVAILABLE`; it checks availability but does not download or apply an update. Verify the result and inspect device logs for errors if the call fails.

`NativeUpdate.notifyAppReady()` after a successful render confirms the running bundle. Without confirmation, repeated failed cold starts can trigger rollback.

For background updates: initialize the plugin, call `NativeUpdate.enableBackgroundUpdates(config)`, then call `NativeUpdate.triggerBackgroundCheck()` to enqueue an immediate one-time worker. Its promise acknowledges the enqueue; check the resulting worker log or availability notification separately. Leave the app normally and observe the periodic worker on a device when you need to verify OS scheduling. Force-stopping an app is not a reliable test of periodic work.

## Next steps

- Read the [iOS Platform Guide](./ios) — the parallel surface for iOS.
- Read [SDK Reference → Background Update → Config](/reference/sdk/background-update/config) for the full constraint surface.
- Check the merged `AndroidManifest.xml` after the first build for unexpected permission entries from other plugins (see Play Console rejection rules above).

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
