---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Native Update 5.1.0 release notes: the update floor, the lowest version each platform of your app still accepts, with notices, a stuck report and block mode."
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0 was published on npm on 2026-12-14. The full release history is in the [changelog](/changelog).

<!-- truncate -->

## [5.1.0] - 2026-12-14

### Added

- The [update floor](/how-to/set-an-update-floor) (update flow, layer 3): the lowest version each platform of an app still accepts, set on the server per app and platform (Android, iOS, desktop, extension). `checkUpdateFloor({ trigger })` reads it after the first paint on each cold start and on resume, only when online and never on a timer. Below the floor the plugin runs Play's immediate in-app update (Android) and an OTA check and apply through the usual verified path, waits up to 10 minutes on the first run, then reports a `notice` with the starts left. Once the update is required, `observe` mode keeps the notice and `block` mode reports `block`, which the app shows as a full-screen screen with one Update Now action. A web app always gets `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` and the `updateFloorChanged` event. `updateFloorNow()` opens the app's store page (the Play app or the App Store when the link is theirs).
- When the update becomes required, the device sends one stuck report: its last 50 self-update attempts with result codes and timings, plugin, OS and device model, network type, installed and floor versions, and a random install id. After it updates, it sends one recovered ping. Neither carries personal data.
- `native-update/update-floor`: the same client without Capacitor, for a Tauri window or a browser extension, with `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` and `tauriUpdateStep` (extensions count days, 7 by default, instead of starts). The pure `decideFloor()` is exported for other runtimes.
- `native-update floor get <app>` and `native-update floor set <app> --platform <platform>` read and change an app's floor through the management API. Settings left out keep their value; a new minimum version gets its suggested version code.
- The floor needs the backend release that serves `/v1/update-floor`. Against an older server every check answers `allow`, so nothing changes for an app until a floor is set.

### Deprecated

- native-update 4.x (Capacitor 8) gets security fixes only until 14 February 2027. After that it gets no releases; use native-update 5 with Capacitor 9.
