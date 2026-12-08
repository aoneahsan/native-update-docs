---
sidebar_position: 1
title: Live Update — 概要
description: Live Update APIは、インストール済みCapacitorアプリへJavaScriptバンドルをOTAで届けます。メソッド、型、列挙型、イベント、設定のリファレンスを読む前に確認してください。
keywords: [native-update Live Update, Capacitor OTA API, Live Update概要, native-update sync, native-updateバンドル]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — 概要

**`native-update`のLive Update APIは、インストール済みCapacitorアプリへJavaScriptバンドルをOTAで配信し、アプリの再ビルドや再申請なしに、実行時のWebアセットを置き換えます。** プラグインの四分野（ほかはApp Update、App Review、Background Update）の一つで、最も機能が多く、20のメソッド、11の型、5つの列挙型、2つのイベント、1つの設定オブジェクトがあります。

このページでは全体像を説明します。詳細は次のページを参照してください。

- [メソッド](./methods.md) — 公開メソッドのTypeScriptシグネチャ、引数、戻り値、エラー、例
- [型](./types.md) — `BundleInfo`、`SyncOptions`、`SyncResult`、`DownloadOptions`など
- [列挙型](./enums.md) — `UpdateStrategy`、`UpdateMode`、`BundleStatus`、`SyncStatus`、`ChecksumAlgorithm`
- [イベント](./events.md) — `downloadProgress`、`updateStateChanged`
- [設定](./config.md) — `LiveUpdateConfig`の各フィールド

## Live Updateを使う場面

| やりたいこと | 適しているか | 備考 |
|---|---|---|
| App StoreやPlay Storeへ再申請せず、JS、CSS、アセットの修正を配信する | ✅ はい | 基本的な用途です。 |
| 重要なセキュリティ修正を数日ではなく数時間で届ける | ✅ はい | ダウンロード後、適切なタイミングで`applyUpdate()`を明示的に呼びます。 |
| チャネルごとに新機能をA/Bテストする | ✅ はい | `production`、`staging`、`beta`などのチャネルと`setChannel()`を使います。 |
| 一定割合の利用者に段階的に配信する | ✅ はい | バックエンドの配信率判定を更新確認に反映します。 |
| アプリストア版の更新を利用者に促す | ❌ いいえ | App Update APIの役割です。 |
| KotlinやSwiftのネイティブコードを置き換える | ❌ いいえ | アプリストアへの申請が必要です。 |
| 利用者がオフラインの間に更新を届ける | ❌ いいえ | 更新の取得にはHTTP通信が必要です。 |

## 状態の全体像

```mermaid
stateDiagram-v2
    [*] --> Active: アプリ本体に同梱されたバンドル
    Active --> Downloading: 更新確認後にdownloadUpdate()
    Downloading --> Ready: チェックサムと署名を検証
    Downloading --> Failed: 検証または通信の失敗
    Ready --> Active: applyUpdate()または準備済みバンドルの次回コールドスタート
    Active --> Active: notifyAppReady()で正常起動を確定
    Active --> [*]: reset()で元のバンドルへ戻す
```

デバイス上のバンドルは五つの状態のいずれかです。定義は[列挙型](./enums.md#bundlestatus)にあります。メソッドは現在の状態を調べ、次へ進めるか、以前の状態へ戻します。

## 更新の流れ

1. **アプリが起動**します。アプリ本体に同梱されたバンドル、または最後に有効化したOTAバンドルを使います。
2. 通常は起動時や復帰時に**`checkForUpdate()`を呼びます。** プラグインがデバイスのチャネルにある最新バージョンをサーバーへ問い合わせます。AndroidとiOSの`sync()`も確認しますが、インストールはしません。
3. 更新があれば、**アプリのコードから`downloadUpdate()`を呼びます。** 利用可能なら差分パッチ、そうでなければ完全なZIPをダウンロードし、SHA-256とRSA-SHA256署名を検証して`READY`状態で保存します。
4. 利用者が再読み込みを予期できる時点で、**アプリのコードから`applyUpdate()`を呼びます。** 後で切り替える場合は、ダウンロード後に`set({ ...bundle, applyOn: 'next-start' })`を使います。
5. 新しいバンドルが正常に描画されたら、**`notifyAppReady()`を呼びます。** この呼び出しのないコールドスタートが2回続くと、プラグインは前のバンドルへ戻します。
6. **`reset()`**は、デバイスをApp StoreまたはPlay Storeのアプリ本体に同梱されたバンドルへ戻します。

## メソッドの分類

20のメソッドを六つの役割に分けられます。

| 分類 | メソッド | 役割 |
|---|---|---|
| **確認** | `sync`、`getLatest`、`checkForUpdate` | サーバーと通信し、操作が必要か判断します。 |
| **ダウンロード** | `download`、`downloadUpdate`、`cancelDownload`、`cancelAllDownloads`、`isDownloading`、`getActiveDownloadCount` | バンドルを取得し、進行中の処理を調べたり取り消したりします。 |
| **適用と復旧** | `set`、`reload`、`applyUpdate`、`reset`、`notifyAppReady` | ダウンロード済みバンドルを有効化し、正常起動を記録し、必要なら戻します。 |
| **確認** | `current`、`list` | デバイス上のバンドルを調べます。 |
| **設定** | `setChannel`、`setUpdateUrl` | チャネルを切り替えます。`setUpdateUrl`は非推奨で何もしません。サーバー設定は固定されています。 |
| **保守** | `delete`、`validateUpdate` | 古いバンドルを削除し、保存済みバンドルを再検証します。 |

## 本番環境のLive Updateに必要なこと

次の三つは欠かせません。

1. **署名済みバンドル。** [設定](./config.md)で`requireSignature: true`と`publicKey`を指定します。署名なしのバンドルは開発時だけに限ります。
2. **最初の意味ある描画後に`notifyAppReady()`を呼ぶこと。** 省くと更新は次の起動でロールバックします。これは意図した安全策で、CodePush、EAS Update、Capacitor Live Updatesと同様の契約です。
3. **`serverUrl`にHTTPSを使うこと。** 平文HTTPは起動時に拒否されます。iOSのApp Transport Securityも通信を止めますが、プラグインは全プラットフォームで同じエラーを返します。

## 利用料金

SDKのnpmパッケージは[Native Update License](/about)の下で無料で利用できます。サーバー側は次のいずれかを選びます。

- **ホスト型の[Native Updateサービス](https://nativeupdate.aoneahsan.com)。** 小規模なアプリ向けにFreeプランがあり、有料プランは料金ページに掲載されています。
- **[API契約](/backend/api-contract)を実装する独自サーバー。**

SDKには第三者へ送るテレメトリー機能はありません。

## よくある質問

### バンドルのサイズ上限は？

既定の`maxBundleSize`は100MB、`maxUncompressedBundleSize`は500MBです。どちらも[Live Updateの設定](./config.md)で変更できます。OTAリリースに含めるものは、利用者の通信環境も考慮して決めてください。

### Live Updateでネイティブコードを配信できますか？

できません。プラグインが切り替えるのは、JavaScript、HTML、CSS、フォント、画像、JSONなど、Webビルドに含まれるアセットだけです。コンパイル済みのKotlinやSwiftコードを変えるには、新しいアプリストア版が必要です。

### 何を基準に「壊れた」と判断してロールバックしますか？

新しいバンドルでのコールドスタートが`notifyAppReady()`なしで終わると失敗として数えます。2回続くと、次のコールドスタートでそのバンドルを失敗とみなして以前のものへ戻します。問題のあるリリースの新規配信を止めるには、サーバー側の配信率を0%にします。すでにインストールしたデバイスには、ローカルでの復旧か修正版リリースが必要です。

### 差分更新に対応していますか？

はい。v5は、バックエンドに現在のバンドル向けのパッチがある場合、検証付きの`NUDELTA/1`コピー・リテラルパッチをダウンロードできます。クライアントはパッチのチェックサム、元のバンドルのチェックサム、操作範囲、適用後のサイズとチェックサムを確認し、通常のバンドル署名も検証します。パッチが失敗した場合は、署名済みの完全なZIPへ自動で切り替えます。常に完全なZIPを取得するには`enableDeltaUpdates: false`を設定します。

### 既定でどのチャネルが使えますか？

SDKはチャネル名の一覧を強制しません。`production`、`staging`、`beta`、`dev`などがよく使われます。バックエンド側も任意の文字列に対応することが多いですが、実際に許可されるものはダッシュボードのアプリのチャネル一覧で確認してください。

### エミュレーターやシミュレーターでも更新できますか？

エミュレーターやシミュレーターでテストする場合は、[設定](./config.md)で`allowEmulator: true`を指定します。既定値は`false`です。

---

<div className="nu-author-card">
Native Updateチームによるリファレンスです。根拠となる型定義はプラグインリポジトリの<code>src/definitions.ts</code>です。食い違いを見つけたら<a href="https://nativeupdate.aoneahsan.com/contact">お知らせください</a>。
</div>
