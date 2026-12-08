---
sidebar_position: 1
title: App Update — 概要
description: native-updateのApp Update APIは、Google Playのアプリ内更新とiOS App Storeのバージョン確認を共通のインターフェースで扱い、Capacitorアプリから新しいアプリ本体への更新を案内します。
keywords: [native-update App Update, Capacitorアプリ内更新, Playアプリ内更新, iOS App Storeバージョン確認, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — 概要

**`native-update`のApp Update APIは、Google Playのアプリ内更新とiOS App Storeのバージョン確認を一つのインターフェースで扱います。** AndroidではPlayのアプリ内更新を開始でき、iOSではインストールのためApp Storeを開きます。ネイティブコードを変更する修正には新しいストア版が必要で、Live Updateでは配信できません。

このページは全体像を説明します。詳細は次を参照してください。

- [メソッド](./methods.md) — 五つのメソッドのTypeScriptシグネチャ
- [型](./types.md) — `AppUpdateInfo`、`OpenAppStoreOptions`
- [イベント](./events.md) — 七つのライフサイクルイベント
- [設定](./config.md) — `AppUpdateConfig`の各フィールド

## App Updateを使う場面

| やりたいこと | 適しているか | 備考 |
|---|---|---|
| 重要なネイティブコード修正の更新を促す | ✅ はい | Androidで`immediateUpdateAllowed`なら`performImmediateUpdate()`を使います。iOSではApp Storeを開きます。 |
| 緊急ではない更新をバックグラウンドでダウンロードする | ✅ はい（Androidのみ） | `startFlexibleUpdate()`を使います。 |
| ストアページへ案内する | ✅ はい（全プラットフォーム） | `openAppStore()`を使います。 |
| JavaScriptやWebアセットだけを更新する | ❌ いいえ | [Live Update](../live-update/overview.md)を使います。 |
| 更新ファイルを自分で配信する | ❌ いいえ | App Updateはストアが管理する更新の流れを開始するだけです。 |

## プラットフォームごとの動作

二つのストアが提供するAPIは大きく異なります。プラグインは共通のインターフェースを提供しますが、各メソッドの動作は次のとおりです。

| メソッド | Android（Play Core） | iOS（App Store） | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | 利用可能なバージョン、優先度、許可されたPlayの更新方法を返します。 | バンドルIDからApp Storeのバージョン情報を確認します。 | アプリストア版の更新なしを返します。 |
| `performImmediateUpdate()` | Playの全画面を使う更新を開始します。 | **非対応。** `PLATFORM_NOT_SUPPORTED`を返します。Appleに同等のAPIはありません。 | **非対応。** |
| `startFlexibleUpdate()` | Playのフレキシブル更新（バックグラウンドでダウンロードし、前面で適用を促す）を開始します。 | **非対応。** `PLATFORM_NOT_SUPPORTED`を返します。 | **非対応。** |
| `completeFlexibleUpdate()` | ダウンロード済みのフレキシブル更新を適用するため、アプリを再起動します。 | **非対応。** | **非対応。** |
| `openAppStore()` | 設定した`packageName`のPlay Storeリンクを開きます。 | 設定した`appStoreId`のApp Storeリンクを開きます。 | Webのストアページを新しいタブで開きます。 |

重要なネイティブコード修正を配信する場合は、次のように分岐します。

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

## 更新の優先度（Android）

Playのアプリ内更新は各リリースに0～5の優先度を付けます。高いほど緊急です。プラグインはその値を`AppUpdateInfo.updatePriority`にそのまま返します。表示方法はアプリのコードで選びます。

| 優先度 | 典型的な用途 | 推奨する表示 |
|---|---|---|
| 0 | 緊急ではない | 次のリリースまで案内を省きます。 |
| 1～2 | 改善、小さな修正 | 閉じられる控えめなバナー。 |
| 3 | 重要な修正 | 一度は延期できるダイアログ。 |
| 4 | 深刻な修正 | 延期できない案内からフレキシブル更新へ。 |
| 5 | セキュリティ、データ整合性 | `performImmediateUpdate()`で更新までアプリを止めます。 |

優先度はPlay Consoleのリリース手順か[Play Developer API](https://developers.google.com/android-publisher/api-ref/edits/tracks#resource)で設定します。iOSには同等の値がありません。`clientVersionStalenessDays`と独自バックエンドの`minimumVersion`を使って判断できます。

## 動作の流れ

```mermaid
sequenceDiagram
    participant App as Capacitorアプリ
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: Play Core / iTunesで照会
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt 重要な更新（Android、即時更新を許可）
        App->>SDK: performImmediateUpdate()
        SDK->>Store: 全画面の更新を開始
        Store-->>App: アプリをインストールして再起動
    else 緊急ではない更新（Android、フレキシブル）
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: バックグラウンドでダウンロード
        SDK-->>App: appUpdateProgressイベント
        Store-->>SDK: appUpdateReadyイベント
        App->>SDK: completeFlexibleUpdate()
    else iOSまたは代替経路
        App->>SDK: openAppStore()
        SDK->>Store: ストアへのリンクを開く
    end
```

## App Updateに必要なこと

1. **`appStoreId`と`packageName`を設定する。** [設定](./config.md)に両方指定すると、対象のストアにかかわらず`openAppStore()`が使えます。
2. **最低バージョンの基準を持つ。** AndroidではPlayの優先度、全プラットフォームでは独自のサーバー設定を使えます。プラグインにはサーバー側のバージョン制限サービスが含まれないため、バックエンドや機能フラグの仕組みで管理します。
3. **`openAppStore()`への代替経路を用意する。** 即時更新とフレキシブル更新はAndroid専用です。iOSではストアページへ案内するため、その画面の流れも設計してください。

## よくある質問

### iOSに即時更新やフレキシブル更新がない理由は？

プラグインのiOS側はApp Storeのバージョンを確認し、インストールのためにストアページを開きます。iOSではPlayと同じ方式のアプリ本体の即時・フレキシブル更新を開始できません。

### Androidの即時更新とフレキシブル更新の違いは？

**即時更新**は全画面でアプリを止め、利用者が更新を承諾するか中止するまで使えません。重要なセキュリティ修正に向いています。**フレキシブル更新**はアプリを使い続けながらバックグラウンドでダウンロードします。完了後、`completeFlexibleUpdate()`で短い再起動を促します。緊急ではない更新に向いています。

### Play Storeがあるか検出できますか？

Playがないデバイス（GMSのないHuawei、F-Droidからのインストールなど）では、`getAppUpdateInfo()`の`updateAvailable`、`flexibleUpdateAllowed`、`immediateUpdateAllowed`が`false`になります。更新の流れを開始する前にこれらの値を確認してください。

### tvOS、watchOS、wearOSでも使えますか？

いいえ。対象はiOS、iPadOS、Androidのスマートフォンとタブレットです。

### 本番公開せずにアプリ内更新をテストできますか？

Playから配信したテストビルドと、より新しい利用可能なリリースを用意し、実機で確認します。iOSのストアリンク経路も別に確認してください。メタデータをモックした結果だけでネイティブ更新の成功と判断しないでください。

### Appleのアプリ評価依頼の回数制限に含まれますか？

含まれません。App UpdateとApp Reviewは独立しています。評価依頼の制限は[App Review — 概要](../app-review/overview.md)を参照してください。

---

<div className="nu-author-card">
Native Updateチームによるリファレンスです。根拠となる型定義はプラグインリポジトリの<code>src/definitions.ts</code>です。食い違いを見つけたら<a href="https://nativeupdate.aoneahsan.com/contact">お知らせください</a>。
</div>
