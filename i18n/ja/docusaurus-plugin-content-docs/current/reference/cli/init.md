---
sidebar_position: 2
title: init — native-updateの設定ファイルを作る
description: native-update initはアプリID、サーバーURL、アプリAPIキー、既定のチャネルを尋ね、native-update.config.jsを生成します。--exampleを付けると動作する連携コードの例も作成します。
keywords: [native-update init, Capacitor OTA設定, native-update.config.js, native-update導入]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — native-updateの設定ファイルを作る

**`native-update init`は対話式の初期設定コマンドです。四つの質問に答えると`native-update.config.js`が作成され、`--example`を付けた場合は、その隣にインポート可能な連携コードの例も作られます。** プラグインをインストールした直後に、プロジェクトごとに一度実行します。

## 書式

```bash
npx native-update init [options]
```

## オプション

| オプション | 既定値 | 説明 |
|---|---|---|
| `--example` | `false` | 更新確認、ダウンロード、ステージングを行う`native-update-example.js`も作成します。 |
| `--backend <type>` | `custom` | 最後の「Next steps」の一覧だけを変えます。`express`では`backend create express`を実行する手順が加わり、`custom`では何も加わりません。`firebase`と`vercel`では、これらのテンプレートが5.0.4で廃止されたことを知らせる通知が表示されます。 |
| `-h, --help` | — | ヘルプを表示して終了します。 |

## 対話式の入力項目

常に次の四項目を尋ねます。現在、非対話モードはありません。`--example`を付けると連携コードのひな形も書き出します。

| 入力項目 | 種類 | 検証・既定値 | 説明 |
|---|---|---|---|
| **App ID** | テキスト | 必須、空欄不可 | ホスト型ダッシュボードが発行した`app_id`のUUID（例：`550e8400-e29b-41d4-a716-446655440000`）を指定します。`config.appId`に保存され、CLIは空欄でないことだけを確認します。 |
| **Update server URL** | テキスト | 既定値：`https://nativeupdatebe.aoneahsan.com/api` | `config.serverUrl`に入ります。独自運用なら自身のHTTPSバックエンドを指定します。 |
| **App API key** | テキスト | 必須、空欄不可 | `config.apiKey`に入ります。ダッシュボードからアプリのキーをコピーし、利用するクライアントに制限してください。 |
| **Default update channel** | 選択 | `production` / `staging` / `development` | `config.channel`に入ります。デバイスが既定で更新確認するチャネルです。 |

## 実行例

### 基本的な初期設定

```bash
npx native-update init
```

上記の四項目を入力すると、`./native-update.config.js`が作成されます。既存の設定ファイルがある場合は、上書き前に確認されます。設定を書き直す際に連携コードの例も欲しければ、ここでも`--example`を指定できます。

### 連携コードの例も作成する

```bash
npx native-update init --example
```

`native-update.config.js`と`native-update-example.js`の両方を作成します。例には、初期化 → 現在の起動を正常と通知 → 更新確認 → ダウンロード → 次のコールドスタートに向けてステージング、という標準的な流れが含まれます。

### Expressバックエンド向けに初期設定する

```bash
npx native-update init --backend express --example
```

`init --example`との違いは、最後の「Next steps」で`npx native-update backend create express`を案内する点だけです。`--backend`は案内を変えるだけで、バックエンド自体は生成しません。

## 設定ファイルの内容

正常に完了すると、入力した値を使った`native-update.config.js`が次のように作られます。

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

`publicKey`は意図的に仮の値です。`keys generate`を実行した後、実際の公開鍵を入れてください。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `Initialization cancelled.` | 既存の`native-update.config.js`を上書きする確認で`No`を選んだ | `init`を再実行して`Yes`を選ぶか、先に既存ファイルを削除します。 |
| `Initialization failed: <message>` | ファイルシステムへの書き込み失敗（権限不足、読み取り専用のマウント、ディスク容量不足） | 書き込み可能なディレクトリから実行します。作業ディレクトリの権限を`ls -l`で確認します。 |

## 次の手順

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

`--backend express`を指定すると、CLIは`npx native-update backend create express`も案内します。このコマンドは動作するセルフホスト型の更新サーバーを生成します。設定方法は[backend create](./backend-create.md)で説明しています。

## 注意点と制限

- 現在の`init`は**対話式のみ**です。`--app-id`、`--server-url`、`--channel`オプションはありません。自動化パイプラインでは入力操作を模倣せず、`native-update.config.js`を直接作成してください。
- 生成される設定ファイルはESMの`export default { … }`を使います。CommonJSのプロジェクトではエクスポートを変えるか、`"type": "module"`を指定したパッケージ内へ移してください。
- `init`は`AndroidManifest.xml`、`Info.plist`、`capacitor.config.ts`を編集しません。プラットフォームごとの設定はプラットフォームガイドを参照してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
