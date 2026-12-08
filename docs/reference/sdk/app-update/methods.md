---
sidebar_position: 2
title: App Update — Methods
description: Reference for all 5 App Update API methods in native-update — getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore. Each entry includes signature, parameters, errors, and a runnable example.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# App Update — Methods

Every public method on the App Update interface. Signatures are copied verbatim from `src/definitions.ts` in the plugin repo.

```typescript
import { NativeUpdate } from 'native-update';
```

All methods return `Promise<T>` and throw a typed `UpdateError` for failure cases. The most relevant codes for App Update are listed in the [common errors](#common-errors) section at the bottom.

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

The single read-only call. Returns whether an update is available, what flows are allowed for it, and store-managed download progress (when a flexible update is mid-flight).

**Returns** [`AppUpdateInfo`](./types.md#appupdateinfo) — `updateAvailable`, `currentVersion` and platform-dependent optional fields. Android reports a Play version **code** as `availableVersion`; iOS reports a version string from Apple's catalogue.

**Throws** `UPDATE_CHECK_FAILED` when the Play or App Store lookup fails. An Android device without a Play update available returns `updateAvailable: false`.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

Call it on cold start or resume when your app needs a version decision. Avoid a polling timer.

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

On Android, requests Google Play's immediate update flow when Play allows it. On iOS, the native bridge opens the App Store instead. Persist current work before starting a flow that can interrupt the screen.

On web, this is not an app-store binary update path. Check `immediateUpdateAllowed` on Android and handle a platform error when the flow is unavailable.

**Best for**: security patches, breaking server contract changes, data-integrity fixes (priority 5).

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Save current work
The immediate flow can interrupt the current screen. Persist edits before starting it, and handle cancellation when the user returns.
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Triggers Google Play's **background download** flow. The user accepts a small Play dialog, then the download proceeds in the background while the user keeps using your app. When the download finishes, the SDK fires the [`appUpdateReady`](./events.md#appupdateready) event — that is your cue to call [`completeFlexibleUpdate()`](#completeflexibleupdate).

Subscribe to [`appUpdateProgress`](./events.md#appupdateprogress) for a download progress UI.

On iOS, the native bridge rejects this method because App Store downloads do not use Play's flexible flow. Web behavior is separate from the native store flow; do not use it to update a browser deployment.

**Best for**: non-critical improvements, bug fixes (priority 1–4).

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Finishes a flexible update — applies the downloaded APK and relaunches the app. Call this only after the [`appUpdateReady`](./events.md#appupdateready) event fires.

**Throws** `PLATFORM_NOT_SUPPORTED` on iOS / web, `UPDATE_NOT_AVAILABLE` if no flexible update is downloaded, or `UPDATE_FAILED` if Play cannot complete installation.

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Opens a store destination on native platforms. Android defaults to the installed package name; iOS requires a usable App Store ID from `options.appId`, a configured `storeUrl.ios`, or Info.plist `AppStoreId`. The fields in [config](./config.md) have platform-specific behavior.

| Parameter | Type | Required | Description |
|---|---|---|---|
| `options.appId` | `string` | no | Override the configured app ID. iOS expects the numeric App Store ID; Android expects the Java package name. |

On iOS, the call fails if no App Store ID is available. Android can open the installed app's Play page without an explicit ID.

```typescript
// Explicit iOS App Store ID, or Android package name:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

On iOS this opens an `itms-apps://` destination, with an HTTPS App Store fallback. On Android it opens `market://details?id=<packageName>`, with a Play web URL fallback. The web implementation uses its configured web update URL or the current origin; use an app-specific outbound store link in a browser.

---

## Common errors

| Code | When you see it | What to do |
|---|---|---|
| `UPDATE_CHECK_FAILED` | Play or App Store lookup failed | Retry on the next foreground; keep the current app usable. |
| `UPDATE_NOT_ALLOWED` | Play does not permit the requested immediate or flexible flow | Check the matching `getAppUpdateInfo()` flag before starting it. |
| `UPDATE_NOT_AVAILABLE` | `completeFlexibleUpdate()` ran before Play finished downloading | Wait for `appUpdateReady`. |
| `UPDATE_FAILED` | Play could not start or complete the update | Report the error and offer `openAppStore()`. |
| `PLATFORM_NOT_SUPPORTED` | Calling `startFlexibleUpdate()` or `completeFlexibleUpdate()` on iOS | Use `openAppStore()` for iOS installation. |
| `APP_ID_REQUIRED` | Opening the iOS App Store without an app ID | Set `appStoreId` in [config](./config.md). |
| `OPEN_STORE_FAILED` | The device could not open its store page | Show the store URL as a fallback. |

The [error code reference](../security/error-codes.md) lists the public SDK enum. Native bridge rejections can also use the codes in this table.

---

<div className="nu-author-card">
Method reference verified against the plugin bridge and <code>src/definitions.ts</code> as of <strong>2026-12-03</strong>. Documented by the Native Update team.
</div>
