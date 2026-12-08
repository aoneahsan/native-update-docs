---
sidebar_position: 3
title: Node と Express の参照用バックエンド
description: 小規模な Express の例で v5 の更新確認エンドポイントを確認し、本番環境に導入する前に必要な変更を理解します。
keywords: [native-update Express, OTA バックエンドの例, 更新確認の契約]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Node と Express の参照用バックエンド

パッケージのリポジトリには、1つのアプリについて v5 の端末向け更新確認に応答する小規模なサーバー `example-apps/node-express/index.js` があります。5.0.4 以降は、[`backend create express`](/reference/cli/backend-create) が同じファイルを `server.js` としてプロジェクトに書き出し、`package.json`、`.env.example`、README も添えます。メタデータはローカル JSON ファイルに保存し、ID を指定してバンドルファイルを配信します。ホスト型サービスにあるアプリ間の分離、ロールアウト制御、署名付きダウンロード URL、運用上の保護機能は備えていません。

## 実装されている機能

| メソッド | パス | 用途 |
|---|---|---|
| `GET` | `/api/health` | ヘルスチェックのレスポンス |
| `GET` | `/v1/updates/check?channel=...` | 端末の更新確認。`X-API-Key` と `X-Device-ID` が必要 |
| `GET` | `/v1/bundles/:id/download` | ID を指定したバンドルのダウンロード |
| `POST` | `/api/bundles/upload` | `X-Admin-Key` で保護された管理者用アップロード |
| `GET` | `/api/bundles` | 管理者用バンドル一覧 |

更新確認レスポンスには `available`、`version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`、`payloadType`、`size`、`mandatory`、`releaseNotes` が含まれます。キーのない確認には 401 `MISSING_API_KEY`、異なるキーには 401 `API_KEY_INVALID`、端末 ID がない場合は 400 `MISSING_DEVICE_ID` を返します。SDK は `GET {serverUrl}/v1/updates/check` を要求するため、アプリの `serverUrl` には、このルートを Express に転送する HTTPS のオリジンを指定します。この例では、生成するダウンロード URL のために `PUBLIC_BASE_URL` が `https://` で始まる必要があります。ローカル HTTP の端末向けバックエンドとしては使えません。

## 実行する

この例には `API_KEY`、`ADMIN_KEY`、`SIGNING_PRIVATE_KEY_FILE`、HTTPS の `PUBLIC_BASE_URL` が必要です。ローカル環境またはシークレットストアで設定し、署名用秘密鍵はリポジトリの外に保管してください。プロセスは既定で `127.0.0.1:3000` で待ち受け（`HOST` と `PORT` で変更できます）、信頼できる HTTPS リバースプロキシの背後で動きます。端末向けの `serverUrl` と `downloadUrl` は HTTPS でなければなりません。セットアップ、アップロード、更新確認の手順は [`backend create`](/reference/cli/backend-create) のページで説明しています。

アップロードルートは ZIP を受け取り、設定された秘密鍵で SHA-256 チェックサムと RSA-SHA256 署名を計算します。`X-Admin-Key` は、端末の更新確認に使うアプリ API キーとは別です。この例には `native-update deploy` が使うホスト型の管理 API は実装されていません。アップロードルートはこの例専用です。

## 大規模な運用で追加するもの

- 共有 JSON ファイルの代わりに、トランザクションとアプリ単位の認可を備えたデータベースを使用する。
- API キーをハッシュ化してスコープを限定し、リクエストにレート制限を設け、脅威モデルに応じて端末またはアプリを認可する。
- ダウンロードへのアクセスを制限する。この例の固定されたバンドル ID の URL は、知っている人なら再利用できる。
- バンドルを提供する前に、チャネル、ロールアウト対象、ネイティブ互換性を確認する（この例が確認するのは ZIP 形式、100 MB の上限、セマンティックバージョンだけ）。
- 管理された証明書による HTTPS、耐久性のあるオブジェクトストレージ、監視、検証済みの復旧手順を用意する。

レスポンスの `mandatory` は、ホストアプリの更新方針に使うメタデータです。ネイティブの `sync()` にバンドルをダウンロードまたは適用させるものではありません。アプリはフォアグラウンドで `checkForUpdate()`、`downloadUpdate()`、`applyUpdate()` を明示的に実行し、正常に描画した後で `notifyAppReady()` を呼び出す必要があります。完全なホスト型バックエンドについては [Native Update](./overview.md)、通信フィールドについては [API 契約](./api-contract.md)を参照してください。

## 管理者

この参照ページは [Native Update チーム](/about)が管理しています。
