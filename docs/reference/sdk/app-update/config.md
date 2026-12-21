---
sidebar_position: 5
title: App Update — Config
description: "How native-update's App Update settings reach the Android, iOS and web implementations in version 5, and which of them each platform actually reads."
keywords: [AppUpdateConfig, native-update config, appStoreId, packageName, in-app update config]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# App Update — Config

`AppUpdateConfig` is the `appUpdate` section of `UpdateConfig`. Pass that shape to `NativeUpdate.configure()` **before** calling another SDK method. The native Android and iOS bridges receive the nested section. The web implementation converts it to a flat initialization object and keeps only `appStoreId` and `packageName`.

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` accepts a different type, `PluginInitConfig`, with top-level `appStoreId` and `packageName`. It does not accept a typed `appUpdate` section. On native platforms, the App Update sub-plugin is configured only from the nested section passed through `configure()`; do not assume the flat identifiers alter native store behavior. Reconfiguration after initialization requires `reset()`.

## What each field does

| Field | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | No effect on Play's in-app update check. | The native store opener reads `AppStoreId` from Info.plist or an explicit `openAppStore({ appId })`; the nested field is not read there. The version check looks up the installed bundle identifier. | Forwarded by `configure()` to flat initialization; the current web app-update manager does not use it for version checks. |
| `packageName` | The native store opener defaults to the installed package and accepts `openAppStore({ appId })`; Play checks the installed app. | No effect. | Forwarded by `configure()` to flat initialization; the current web app-update manager does not use it for version checks. |
| `minimumVersion` | Not used by the Play check. | If the installed version is below this value, `getAppUpdateInfo()` reports priority 5. It does not make an unavailable App Store release available. | Not forwarded by `configure()`. |
| `updatePriority` | Play supplies priority; this value is not used. | Not used; priority 5 can come from `minimumVersion`. | Not forwarded by `configure()`. |
| `storeUrl.ios` | Not used. | The native store opener can extract an App Store ID from this URL. | Not forwarded by `configure()`. |
| `storeUrl.android` | Not used by the native store opener. | Not used. | Not forwarded by `configure()`. |
| `checkOnAppStart` | Not implemented as an automatic check. | Not implemented as an automatic check. | Not forwarded by `configure()`. |
| `allowDowngrade` | Not used by Play's update check. | Not used by the App Store lookup. | Not forwarded by `configure()`. |

The Android bridge stores the nested configuration, but Google Play decides whether an update exists and which update flows and priority are allowed. The iOS bridge checks Apple's catalogue by the installed app's bundle identifier.

## Apply a release policy in the host app

Call `getAppUpdateInfo()` explicitly at app start or resume. If your product requires a newer binary, enforce that rule in the host app and offer `performImmediateUpdate()` where Play allows it, or `openAppStore({ appId })` for the correct store destination. The fields above do not create a required-update gate on their own.

See [App Update methods](./methods.md) and [update strategies](../../../concepts/update-strategies-compared.md).

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
