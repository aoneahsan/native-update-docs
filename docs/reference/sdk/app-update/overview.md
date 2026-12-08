---
sidebar_position: 1
title: App Update — Overview
description: The App Update API of native-update wraps Google Play In-App Updates and the iOS App Store version check behind one cross-platform interface, letting your Capacitor app prompt users to update the binary from inside the app.
keywords: [native-update app update, capacitor in-app updates, play in-app updates, ios app store version check, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Overview

**The App Update API of `native-update` wraps Google Play In-App Updates and an iOS App Store version check behind one interface.** Android can start an in-app Play update. iOS opens the App Store for installation. A fix that changes native code needs a new store binary; Live Update cannot deliver it.

This page is the mental model. Follow the linked pages for the full reference:

- [Methods](./methods.md) — all 5 methods with TypeScript signatures
- [Types](./types.md) — `AppUpdateInfo`, `OpenAppStoreOptions`
- [Events](./events.md) — 7 lifecycle events
- [Config](./config.md) — `AppUpdateConfig` field-by-field

## When to use App Update

| You want to… | App Update fits? | Notes |
|---|---|---|
| Prompt for a critical native-code fix | ✅ Yes | Use `performImmediateUpdate()` when Android reports `immediateUpdateAllowed`; send iOS users to the App Store. |
| Let users download a non-critical update in the background | ✅ Yes (Android only) | Use `startFlexibleUpdate()`. |
| Send users to the store page | ✅ Yes (cross-platform) | `openAppStore()` works everywhere. |
| Update only JavaScript / web assets | ❌ No | Use [Live Update](../live-update/overview.md) for that. |
| Push the update file yourself | ❌ No | App Update only triggers store-managed update flows. |

## Platform behaviour matrix

The two stores expose very different APIs. The plugin gives you one interface; what each method does on each platform is summarised below.

| Method | Android (Play Core) | iOS (App Store) | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | Returns the available version, priority, and allowed Play flows. | Checks App Store version information for the bundle ID. | Reports no app-store binary update. |
| `performImmediateUpdate()` | Requests Play's immediate update flow. | Opens the App Store; iOS has no equivalent in-app install flow. | No native store install occurs. |
| `startFlexibleUpdate()` | Triggers Play's flexible (background download + foreground prompt) flow. | **Not supported.** Throws `PLATFORM_NOT_SUPPORTED`. | **Not supported.** |
| `completeFlexibleUpdate()` | Asks Play to complete a downloaded flexible update. | **Not supported.** | **Not supported.** |
| `openAppStore()` | Opens the Play Store deep link for the configured `packageName`. | Opens the App Store deep link for the configured `appStoreId`. | Opens the web App Store / Play Store page in a new tab. |

In practice, your "we have a critical native fix" flow looks like:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## Update priorities (Android)

Play In-App Updates exposes a 0–5 priority for each release. Higher means more urgent. Android returns Play's value in `AppUpdateInfo.updatePriority`; iOS may report 5 when its configured `minimumVersion` exceeds the installed version. Your app decides what to show and whether to block access:

| Priority | Typical use | Recommended UI |
|---|---|---|
| 0 | No urgency | Skip the prompt entirely until the next release. |
| 1–2 | Improvements, minor fixes | Soft banner; user can dismiss. |
| 3 | Important fixes | Modal prompt; user can defer once. |
| 4 | Critical fixes | Ask the user to update; choose an allowed Play flow. |
| 5 | Security / data-integrity | Request an immediate Play flow when allowed, and enforce any app-level version requirement yourself. |

Set Android priority in your Play release. iOS does not receive Play priority; its App Store lookup may report `clientVersionStalenessDays`, and the plugin's configured `minimumVersion` can set a reported priority of 5. Neither field enforces an app-level block on its own.

## Mental model

```mermaid
sequenceDiagram
    participant App as Your Capacitor app
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: Play Core / iTunes lookup
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, immediate allowed
        App->>SDK: performImmediateUpdate()
        SDK->>Store: launch blocking update
        Store-->>App: Play manages installation
    else Non-critical (Android, flexible)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: download in background
        SDK-->>App: appUpdateProgress events
        Store-->>SDK: appUpdateReady event
        App->>SDK: completeFlexibleUpdate()
    else iOS or fallback
        App->>SDK: openAppStore()
        SDK->>Store: deep link
    end
```

## What every App Update flow needs

1. **A usable store destination.** Android can use the installed package name. iOS needs an App Store ID from the call, `storeUrl.ios`, or the app's `AppStoreId` setting; see [config](./config.md).
2. **A minimum-version policy if you need one.** Play priority and the iOS `minimumVersion` setting provide signals. The host app must implement any access block itself.
3. **A fallback to `openAppStore()`.** Immediate / flexible updates are Android-only. On iOS you always end up sending users to the App Store page — design your UI for that path first.

## Frequently asked questions

### Why doesn't iOS support immediate / flexible updates?

The plugin's iOS flow checks the App Store version and opens the store page for installation. It cannot start Play-style immediate or flexible binary installation on iOS.

### What's the difference between immediate and flexible update on Android?

**Immediate** asks Play to present its foreground update flow. **Flexible** lets Play download while the user keeps using the app; after the download, call `completeFlexibleUpdate()` to ask Play to install it. The host app decides how to handle cancellation or a failed request.

### Can I detect if the user has Play Store installed?

`getAppUpdateInfo()` will return `updateAvailable: false` and `flexibleUpdateAllowed: false` / `immediateUpdateAllowed: false` on devices without Play (Huawei without GMS, F-Droid installs, etc.). Always check those flags before triggering an update flow.

### Does this work on tvOS, watchOS, or wearOS?

No. The plugin targets phones and tablets (iOS, iPadOS, Android phone/tablet form factors).

### How do I test in-app updates without publishing to production?

Use a Play-distributed test build with an available higher-version release and exercise the flow on a real device. Test the iOS store-link path separately. Do not infer a successful native update from a mocked metadata response alone.

### Do these flows count toward Apple's app-review prompt limit?

No. App Update prompts and App Review prompts are independent. See [App Review — Overview](../app-review/overview.md) for review throttling.

---

<div className="nu-author-card">
Reference pages by the Native Update team. Source of truth: <code>src/definitions.ts</code> in the plugin repo. Spot a discrepancy? <a href="https://nativeupdate.aoneahsan.com/contact">Tell us</a>.
</div>
