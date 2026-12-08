---
sidebar_position: 9
title: backend create — セルフホスト型の Express 更新サーバーを生成する
description: native-update backend create express は、プラグインの更新確認に応答し、アップロードされたバンドルに署名して、HTTPS プロキシの背後から端末へ配信する小さな Express サーバーを生成します。
keywords: [native-update backend create, セルフホスト OTA サーバー, Capacitor 更新サーバー, native-update Express サーバー, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — セルフホスト型の Express 更新サーバーを生成する

**`native-update backend create express` は、プラグインが行う更新確認（`GET /v1/updates/check`）に応答し、アップロードされたバンドルに秘密鍵で署名して、その ZIP を端末へ送る小さな Node.js サーバーを生成します。** 1つのアプリを1つの端末キーで扱い、バンドルは JSON インデックスと一緒にディスクへ保存し、自前の HTTPS リバースプロキシの背後で動きます。5.0.4 以降はパッケージリポジトリの `example-apps/node-express` と同じコードで、両者に差分が出るとテストがパッケージのビルドを失敗させます。

アカウント、ダッシュボード、ロールアウト率、差分パッチ、オブジェクトストレージは含まれません。これらはホスト型サービスの [Native Update](/backend/overview) にあります。

## 書式

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## 引数とオプション

| 引数・オプション | 既定値 | 説明 |
|---|---|---|
| `<type>` | — | 唯一のテンプレートである `express`。 |
| `-o, --output <dir>` | `./native-update-backend` | 書き出し先のディレクトリ。すでに存在する場合は終了コード `1` で停止し、何も上書きしません。 |
| `-h, --help` | — | ヘルプを表示して終了します。 |

## 生成されるファイル

```
native-update-backend/
├── server.js        # サーバー全体
├── package.json     # express 5, multer 2, cors, dotenv と npm start
├── .env.example     # サーバーが読み込む設定の一覧
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # セットアップ、アップロードと確認のコマンド
```

## ルート

| ルート | 呼び出し元 | 動作 |
|---|---|---|
| `GET /v1/updates/check?channel=production` | プラグイン | `X-API-Key` と `X-Device-ID` が必要で、`X-Current-Version` を読みます。チャネルで最新の有効なバンドルが端末のバージョンより新しい場合にだけ提供します。 |
| `GET /v1/bundles/:id/download` | プラグイン | バンドルの ZIP を送ります。 |
| `POST /api/bundles/upload` | `X-Admin-Key` を持つ管理者 | 100 MB までの ZIP 1つとセマンティックバージョンを受け取り、SHA-256 チェックサムを計算して、バイト列そのものに RSA-SHA256 で署名します。 |
| `GET /api/bundles` | `X-Admin-Key` を持つ管理者 | すべてのアップロードを一覧表示します。 |
| `GET /api/health` | 監視ツール | `{ "status": "ok" }` を返します。 |

提供時の応答には `version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`（`RSA-SHA256`）、`payloadType`（`web_bundle`）、`size`、`mandatory`、`releaseNotes` が含まれます。各フィールドは [API 契約](/backend/api-contract) で説明しています。

## セットアップ

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

`.env` に次の値を設定します。

| 設定 | 値 |
|---|---|
| `PUBLIC_BASE_URL` | プロキシの HTTPS オリジン（例：`https://updates.example.com`）。ダウンロード URL はここから組み立てられます。 |
| `API_KEY` | 長いランダムな値。アプリが `X-API-Key` として送ります。 |
| `ADMIN_KEY` | アップロードと一覧に使う、別の長いランダムな値。 |
| `SIGNING_PRIVATE_KEY_FILE` | `keys generate` が書き出した `private-….pem` ファイル。 |
| `PORT`、`HOST` | プロキシがプロセスに接続する場所。既定値は `3000` と `127.0.0.1` です。`HOST=0.0.0.0` にするのは、プロキシが別のコンテナで動く場合だけにしてください。 |

その後 `npm start` を実行します。必須の値が欠けているか、`PUBLIC_BASE_URL` が HTTPS でない場合、サーバーはすぐに停止し、何が問題かを表示します。プラグインは暗号化されていない HTTP を localhost でも拒否するため、端末は必ずプロキシ経由でサーバーに接続します。

## リリースをアップロードして確認する

```bash
npx native-update bundle create ./www --version 1.1.0
# 表示される「File:」のパスを使います。例：
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

確認の応答は `available: true` と上記のフィールドです。すでに `1.1.0` の端末や、別のチャネルでの確認には `available: false` が返ります。

## アプリを接続する

対応する公開鍵をアプリに組み込み、プラグインを一度だけ設定します。`serverUrl` は `PUBLIC_BASE_URL` の値、`apiKey` は `API_KEY` です。

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## 提供以外の応答

| ステータス | 本文 | 条件 |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | `X-API-Key` のない確認。 |
| `401` | `{ "code": "API_KEY_INVALID" }` | 異なるキーでの確認。キーは定数時間で比較します。 |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | `X-Device-ID` のない確認。 |
| `401` | `Invalid or missing X-Admin-Key header` | 管理キーのないアップロードまたは一覧。 |
| `400` | 理由（例：`Only ZIP bundles are accepted`） | ZIP 1つではない、またはセマンティックバージョンのないアップロード。 |
| `413` | `Bundle exceeds the 100 MB limit` | 100 MB を超えるバンドル。 |
| `404` | `Bundle not found` | 不明なバンドル ID。ID は既知でもファイルがディスクから消えている場合は `Not Found` を返します。 |

## 運用前に知っておくこと

- インスタンスは1つだけで動かしてください。2つのプロセスが同時に `metadata.json` に書き込むと、アップロードが失われることがあります。
- `bundles/` と `metadata.json` をバックアップしてください。`.gitignore` により、これらと `.env`、`keys/` は git に入りません。
- 秘密鍵はサーバーから出さないでください。秘密鍵を持つ人は、アプリが受け入れるバンドルに署名できます。
- すべての端末が同じ `API_KEY` を使い、ダウンロード URL は知っている人なら誰でも使えます。大規模な運用で追加するものは [Node と Express の参照用バックエンド](/backend/node-express-minimal) にまとめています。

## 5.0.4 より前

5.0.3 までのこのコマンドは、プラグインの更新確認に一度も応答しない Express、Firebase、Vercel のひな形を生成し、`--with-monitoring` と `--with-admin` は架空の数値を返すルートを追加していました。5.0.4 では Express テンプレートをこのページの動作するサーバーに置き換え、残りは廃止しました。

| 廃止されたもの | 現在の動作 |
|---|---|
| `backend create firebase`、`backend create vercel` | 終了コード `1` で停止し、`backend create express` またはホスト型サービスを案内します。 |
| `--with-monitoring`、`--with-admin` | 通知を表示するだけで、何も変わりません。 |

## よくあるエラー

| メッセージ | 原因 | 対処 |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | 出力先ディレクトリがすでに存在します。 | 別の `--output` を指定します。 |
| `The firebase template was retired in 5.0.4: …` | 廃止された種類（`firebase` または `vercel`）。 | `express` かホスト型サービスを使います。 |
| `Unknown backend type "<type>". The one template is express.` | それ以外の種類。 | `express` を使います。 |
| `Could not write the server: <message>` | 権限の拒否やディスク容量不足などのファイルシステムエラー。 | 原因を解消してから再実行します。 |

これらの場合の終了コードは `1`、成功時は `0` です。

## 成功時の表示

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## 管理者

[Native Update チーム](/about)が `native-update` とこのページを管理しています。
