---
sidebar_position: 99
slug: /about
title: About Native Update
description: Native Update delivers signed live updates for Capacitor, React Native, Flutter and native Android apps. Learn how to reach the team and how the SDKs are licensed.
keywords: [Native Update, native-update, Capacitor OTA updates, React Native OTA, Flutter updates, Native Update License]
last_update:
  date: 2026-10-26
  author: Native Update team
---

# About Native Update

Native Update delivers signed live updates to supported apps without waiting for store review for every change. The hosted service provides a dashboard, API and CLI for uploading bundles and releasing them by channel and percentage. Apps receive them through the [Capacitor plugin](https://www.npmjs.com/package/native-update), the [React Native SDK](/frameworks/react-native), the [Flutter SDK](/frameworks/flutter) or the native Android SDK. The Capacitor plugin supports Android and iOS; the other three SDKs support Android today.

Live updates can carry web or JavaScript bundles, supported assets and Flutter Dart code in eligible sideloaded Android apps. Changes to compiled native code still need a new app binary.

The Native Update team builds and maintains the service, SDKs and this documentation.

## Reach us

| Need | Where |
|---|---|
| A question, a bug or a gap in these docs | [Contact page](https://nativeupdate.aoneahsan.com/contact) |
| Plans and pricing | [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) |
| The package | [npmjs.com/package/native-update](https://www.npmjs.com/package/native-update) |

## License

From version 4.1.2, the `native-update` package ships under the proprietary Native Update License, included in the package as `LICENSE`. You may install it and use it, without charge, inside the apps you build, to receive updates from the Native Update service or from your own server that implements the [documented update contract](/backend/api-contract). Versions published before 4.1.2 keep the license they were published with. Use of the hosted service, dashboard, API and CLI is governed by the [Terms of Service](https://nativeupdate.aoneahsan.com/terms).

Native Update is not open source. The product source is private; this documentation site is the public reference.
