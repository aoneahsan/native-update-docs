---
sidebar_position: 4.5
title: Set an update floor
description: "Set the lowest version each platform of your app still accepts. Below it the app updates itself first, then shows a notice; block mode stops the app."
keywords: [minimum app version, force update capacitor, update floor, required update screen, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# How-to: Set an update floor

Some devices never update. The store update waits for Wi-Fi, a live update keeps failing, or nobody opens the store. An update floor is for those devices: the lowest version each platform of your app still accepts.

It's the last layer. Live updates and Play's in-app update come first, and the floor acts only on a device they left behind. Nothing changes for an app until you set one.

## What a device below the floor does

| When | What happens |
|---|---|
| First start below the floor | The device updates itself: Play's immediate update on Android, and a live update check. It has 10 minutes for this; after that your app shows the notice. |
| Each later start | It tries again, and the notice says how many starts are left. |
| The third of those starts | It sends you one stuck report with its update log. In block mode your app also shows a full screen with one button, Update Now. |
| After it updates | It sends one recovered ping, and its report shows Recovered. |

Coming back to the app never counts as a start. The floor is read on a start and on a return, only when the device is online, and never on a timer. A browser extension counts days instead of starts, 7 by default. A web app is never below a floor, because it updates itself.

## 1. Draw the notice and the block

The plugin decides; your app draws. `checkUpdateFloor()` returns a verdict, and your screens keep your own words and colours.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### Desktop apps and browser extensions {#desktop-and-extensions}

Tauri apps and browser extensions have their own package, [`native-update-client`](https://www.npmjs.com/package/native-update-client). It needs no Capacitor, reads the floor at the right moments, and hands you what to draw.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

The Tauri setup and every option are in the [package's README](https://www.npmjs.com/package/native-update-client).

## 2. Set the floor

In the dashboard, open the app, then **Update floor** → **Set a floor**. Enter the minimum version. The version code is suggested from the version's second number, so `1.16.0` gets `16`; change it if your codes count differently.

Start with **Observe and report**. A stuck device then shows a notice and sends its log, and nothing is blocked. Switch to **Observe and block** when an old version has to stop. From a terminal or CI:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. Read the stuck reports

**Stuck devices** lists the devices that are still below the floor after their starts ran out. Each report holds the device's last 50 update attempts with their results, the versions, the OS and the device model. A device is an anonymous label: no name, account or location is sent. You get at most one email a day per app.

## Before you turn on block mode

- Publish the new version first. A floor above your newest release stops devices that have nothing to update to.
- Block mode needs a store page, because the screen's one button opens it. On Android you can leave it empty: the app's Play listing is used.
- Your app enforces the block, so it's a support tool and not a security boundary. Keep the checks that protect data on your server.

## Which apps have it

| App | What you need |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 or newer |
| Tauri and browser extensions | `native-update-client` 1.0.0 or newer |
| Flutter, React Native and native iOS | SDK 1.4.0 or newer |
| Native Android | SDK 1.3.0 or newer |
| Web | Nothing: a web app updates itself |

A Capacitor 8 app gets it by moving to `native-update` 5 with Capacitor 9.

## Related

- [Roll back a bad bundle](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Native Android](/frameworks/native-android#update-floor) · [Native iOS](/frameworks/native-ios#update-floor)

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
