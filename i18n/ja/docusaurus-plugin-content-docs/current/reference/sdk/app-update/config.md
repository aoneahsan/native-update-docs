---
sidebar_position: 5
title: アプリ更新 — 設定
description: v5のアプリ更新設定がAndroid、iOS、Webの各実装へ届く経路を説明します。
keywords: [AppUpdateConfig, native-update 設定, appStoreId, packageName, アプリ更新]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# アプリ更新 — 設定

`AppUpdateConfig`は`UpdateConfig`の`appUpdate`セクションです。ほかのSDKメソッドを呼ぶ**前**に`NativeUpdate.configure()`へ渡します。AndroidとiOSのネイティブブリッジは、この入れ子のセクションを受け取ります。Web実装はフラットな初期化設定に変換し、`appStoreId`と`packageName`だけを残します。

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()`が受け取るのは別の型`PluginInitConfig`で、トップレベルに`appStoreId`と`packageName`があります。`appUpdate`セクションは型にありません。ネイティブでは、アプリ更新のサブプラグインは`configure()`に渡された入れ子の設定だけを受け取ります。フラットな識別子がストア動作を変えると考えないでください。初期化後に設定を変える場合は先に`reset()`を呼びます。

## 各フィールドの動作

| フィールド | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | Playの更新確認には影響しません。 | ストアを開く際はInfo.plistの`AppStoreId`か明示的な`openAppStore({ appId })`を使い、入れ子のフィールドは読みません。バージョン確認はインストール済みアプリのbundle identifierで検索します。 | フラットな初期化設定に渡されますが、現行の更新マネージャーはバージョン確認に使いません。 |
| `packageName` | ストアを開く際は既定でインストール済みパッケージを使い、`openAppStore({ appId })`で変更できます。Playはインストール済みアプリを確認します。 | 使いません。 | フラットな初期化設定に渡されますが、現行マネージャーはバージョン確認に使いません。 |
| `minimumVersion` | Playの確認では使いません。 | インストール済み版が下回ると`getAppUpdateInfo()`が優先度5を報告します。App Storeにない版を利用可能にはしません。 | `configure()`から転送されません。 |
| `updatePriority` | 優先度はPlayが返し、この値は使いません。 | この値は使いません。`minimumVersion`から優先度5になる場合があります。 | 転送されません。 |
| `storeUrl.ios` | 使いません。 | ネイティブのストア起動処理がURLからApp Store IDを取り出せます。 | 転送されません。 |
| `storeUrl.android` | ネイティブのストア起動処理は使いません。 | 使いません。 | 転送されません。 |
| `checkOnAppStart` | 自動確認は実装されていません。 | 自動確認は実装されていません。 | 転送されません。 |
| `allowDowngrade` | Playの確認に影響しません。 | App Store検索に影響しません。 | 転送されません。 |

Androidブリッジは入れ子の設定を保存しますが、更新の有無、許可される更新方式、優先度はGoogle Playが決めます。iOSブリッジはインストール済みアプリのbundle identifierでAppleのカタログを調べます。

## ホストアプリでリリース方針を適用する

起動時や復帰時に`getAppUpdateInfo()`を明示的に呼んでください。新しいバイナリが必須なら、ホストアプリでその条件を適用し、Playが許可する場合は`performImmediateUpdate()`、または正しいストアIDを指定した`openAppStore({ appId })`を提示します。上記のフィールドだけで必須更新の制限は作られません。

[アプリ更新のメソッド](./methods.md)と[更新方法の比較](../../../concepts/update-strategies-compared.md)も参照してください。

## このページの管理

[Native Updateチーム](/about)が`native-update`とこのページを管理しています。
