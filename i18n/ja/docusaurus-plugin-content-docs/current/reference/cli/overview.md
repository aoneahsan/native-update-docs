---
sidebar_position: 1
title: CLI — 概要
description: native-updateのCLIはnpmパッケージに含まれ、初期設定、鍵ペアの生成、バンドル作成、署名と検証、ローカルでのバンドル確認、配信統計の取得、セルフホスト型更新サーバーの生成に使えます。
keywords: [native-update CLI, Capacitor CLI, OTAバンドルCLI, native-updateコマンド, バンドル署名CLI]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — 概要

**`native-update` CLIは、プラグインのnpmパッケージに含まれるNode.jsのコマンドラインツールです。設定ファイル、署名鍵、Web成果物のバンドルを作成し、署名と検証を行い、ホスト型バックエンドへリリースをデプロイできます。バンドルをローカルで配信して確認したり、バックエンドから配信統計を読み取ったり、セルフホスト型の更新サーバーを生成したりもできます。** SDKはデバイス上で動き、CLIは開発マシンやCIで動きます。

グローバルにインストールする必要はありません。CLIは`native-update`パッケージの`bin`として提供されるため、プロジェクトの`package.json`に依存関係を追加すれば`npx native-update <command>`を使えます。

## CLIを使う場面

| やりたいこと | コマンド | 備考 |
|---|---|---|
| 質問に答えて`native-update.config.js`を作る | [`init`](./init.md) | 対話式。アプリID、サーバーURL、アプリAPIキー、チャネルを入力します。 |
| バンドル署名用のRSA鍵ペアを作る | [`keys generate`](./keys-generate.md) | 時刻付きの`private-*.pem`と`public-*.pem`を作ります。 |
| `./dist`や`./www`をZIPとJSONメタデータにまとめる | [`bundle create`](./bundle-create.md) | SHA-256チェックサム、バージョン、チャネル、追加メタデータを記録します。 |
| 秘密鍵でバンドルに署名する | [`bundle sign`](./bundle-sign.md) | RSA-SHA256で署名し、`.sig`のJSONファイルを作ります。 |
| 公開鍵で署名を検証する | [`bundle verify`](./bundle-verify.md) | 署名が無効なら終了コード1を返します。CIの確認に使えます。 |
| ホスト型バックエンドに署名済みバンドルをアップロード・公開する | [`deploy`](./deploy.md) | 配信率の指定と処理完了までの待機に対応します。 |
| ローカルでバンドルを配信する小さなExpressサーバーを動かす | [`server start`](./server-start.md) | 開発専用。デバイス側の流れをテストします。 |
| `/api/stats`を持つバックエンドの統計を一度だけ読み取る | [`monitor`](./monitor.md) | 1回読み取って終了します。 |
| 自前のHTTPSホスト向けに、セルフホスト型のExpress更新サーバーを生成する | [`backend create`](./backend-create.md) | アプリ1つ、端末キー1つ、バンドルはディスクに保存 |

## CLIのインストール

CLIは`native-update`のnpmパッケージに含まれます。三つの使い方があります。

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version`はインストール済みパッケージのバージョンを表示します。

## 全体のヘルプ

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

`-V`または`--version`でも、CLIが含まれるパッケージのバージョンを表示できます。

## 最初のリリースまでの流れ

実際のプロジェクトでは、次の順にコマンドを実行します。

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

その後、ホスト型バックエンドには[`npx native-update deploy`](./deploy.md)を実行します。独自バックエンドなら、そのリリース手順に従って署名済みZIPと`.sig`ファイルをアップロードします。公開後はデバイス側SDKが処理します。

## 終了コード

すべてのCLIコマンドは同じ終了コードを使い、シェルスクリプトやCIから判定できます。

| 終了コード | 意味 |
|---|---|
| `0` | 成功。 |
| `1` | 対処可能なエラー。無効な引数、ファイルの欠落、JSONの解析失敗、署名の不一致、サーバーへの接続失敗など。終了前に`stderr`へ赤いエラーメッセージを表示します。 |

本番向けの処理では、エラーを捕まえて読めるメッセージを出した後に`process.exit(1)`で終了します。Nodeのスタックトレースが出た場合は報告すべき不具合です。

## 出力の形式

- **状態表示**には色付きの絵文字が付きます。`🔨`は作成、`🔏`は署名、`🔍`は検証、`🔑`は鍵、`🚀`はサーバーや初期設定、`📊`は監視です。
- **成功**時は緑の`✅`で終わり、続けて「Next steps」が表示されることがあります。
- **失敗**時は赤い`❌`を`stderr`に書き出します。`<cmd> 2>error.log`ならエラーだけを保存できます。
- **長時間動く**`server start`は、見出しを表示して動き続け、`Ctrl+C`で止めるまで終了しません。`monitor`は1回読み取って終了します。

## バンドル、鍵、設定ファイルの既定の保存先

| 成果物 | 既定の場所 | 変更するオプション |
|---|---|---|
| 生成される設定ファイル | `./native-update.config.js` | 変更不可 |
| 連携コードの例 | `./native-update-example.js`（`--example`指定時のみ） | 変更不可 |
| 署名鍵（`private-<ts>.pem`、`public-<ts>.pem`） | `./keys/` | `keys generate --output <dir>` |
| バンドルZIPとJSONメタデータ | `./update-bundles/` | `bundle create --output <dir>` |
| 署名済みバンドルと`.sig`ファイル | 入力バンドルの隣 | `bundle sign --output <path>` |
| セルフホスト型更新サーバー | `./native-update-backend/` | `backend create express --output <dir>` |

これらの名前や場所は変更できます。デバイス側SDKにとって重要なのは、ビルドマシン上の保存先ではなく、バンドルを配信するURLです。

## CLIが行わないこと

よくある質問なので、ここで整理します。

- **`deploy`コマンドはホスト型バックエンドへアップロードします。** バンドルと省略可能な署名を受け取り、リリースを作成します。一方、`bundle create`、`sign`、`verify`はローカルで処理します。
- **デバイス側SDKを呼び出しません。** `NativeUpdate.checkForUpdate()`などは実際のデバイスやブラウザーで使うメソッドです。CLIはNodeで動きます。
- **`AndroidManifest.xml`や`Info.plist`を編集しません。** プラットフォーム設定は[プラットフォームガイド](/platforms/android)にあります。`init`が書くのはJS側の設定だけです。
- **`backend create`は複数アプリ向けのサービスを作りません。** 生成されるサーバーは、1つのアプリの更新確認に1つの端末キーと1つのプロセスで応答します。アカウント、ロールアウト率、差分パッチはホスト型サービスの機能です。[`backend create`](./backend-create.md)を参照してください。

## よくある質問

### CLIをグローバルにインストールする必要はありますか？

ありません。`native-update`を依存関係に追加すれば、`npx native-update`がプロジェクトの`node_modules`からCLIを見つけます。グローバルインストールでも動きますが、機能上の利点はなく、プロジェクト間でバージョンがずれるおそれがあります。

### 二つのコマンドを並行して実行できますか？

`bundle verify`や`monitor`など、読み取り専用のコマンドは可能です。同じ出力先へ同時に書く`bundle create`や`keys generate`は避けてください。名前に時刻を使うため、同じミリ秒で衝突する可能性があります。

### CLIは外部へ通信しますか？

テレメトリー、分析、自動更新確認はありません。明示的に実行したコマンドだけが通信します。`deploy`は設定されたホスト型APIへアップロードし、`monitor --server <url>`は指定したURLを1回だけ読み取ります。`bundle create`はネットワーク通信を行いません。

### 必要なNodeのバージョンは？

プラグインの`engines.node`と同じ、Node 24.16以降です。CLIはESMと`fetch`を使います。

### ソースコードはどこですか？

CLIは[`native-update`リポジトリ](https://www.npmjs.com/package/native-update)の`cli/`にあります。各コマンドは`cli/commands/*.js`のファイルで、`cli/index.js`が`commander`を使って振り分けます。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
