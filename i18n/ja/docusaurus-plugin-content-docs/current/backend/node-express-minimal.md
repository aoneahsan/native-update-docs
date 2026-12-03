---
sidebar_position: 3
title: Node と Express の参照用バックエンド
description: 小規模な Express の例で v5 の更新確認エンドポイントを確認し、本番環境に導入する前に必要な変更を理解します。
keywords: [native-update Express, OTA バックエンドの例, 更新確認の契約]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Node と Express の参照用バックエンド

パッケージのリポジトリには、v5 の端末向け更新確認レスポンスを示す小規模なサーバー `example-apps/node-express/index.js` があります。これは通信形式の参照資料であり、**本番用サービスではありません**。メタデータをローカル JSON ファイルに保存し、ID を指定してバンドルファイルを配信します。ホスト型サービスにあるアプリ間の分離、ロールアウト制御、署名付きダウンロード URL、運用上の保護機能は備えていません。

## 実装されている機能

| メソッド | パス | 用途 |
|---|---|---|
| `GET` | `/api/health` | ヘルスチェックのレスポンス |
| `GET` | `/v1/updates/check?channel=...` | `X-API-Key` を使う端末の更新確認 |
| `GET` | `/v1/bundles/:id/download` | ID を指定したバンドルのダウンロード |
| `POST` | `/api/bundles/upload` | `X-Admin-Key` で保護された管理者用アップロード |
| `GET` | `/api/bundles` | 管理者用バンドル一覧 |

更新確認レスポンスには `available`、`version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`、`size`、`mandatory`、`releaseNotes` が含まれます。SDK は `GET {serverUrl}/v1/updates/check` を要求するため、アプリの `serverUrl` には、このルートを Express に転送する HTTPS のオリジンを指定します。この例では、生成するダウンロード URL のために `PUBLIC_BASE_URL` が `https://` で始まる必要があります。ローカル HTTP の端末向けバックエンドとしては使えません。

## 内容を確認するために実行する

この例には `API_KEY`、`ADMIN_KEY`、`SIGNING_PRIVATE_KEY_FILE`、HTTPS の `PUBLIC_BASE_URL` が必要です。ローカル環境またはシークレットストアで設定し、分離された開発環境で実行してください。署名用秘密鍵はリポジトリの外に保管します。ローカルのリスナーは信頼できる HTTPS リバースプロキシの背後で HTTP を使えますが、端末向けの `serverUrl` と `downloadUrl` は HTTPS でなければなりません。

アップロードルートは ZIP を受け取り、設定された秘密鍵で SHA-256 チェックサムと RSA-SHA256 署名を計算します。`X-Admin-Key` は、端末の更新確認に使うアプリ API キーとは別です。この例には `native-update deploy` が使うホスト型の管理 API は実装されていません。アップロードルートはこの例専用です。

## 本番環境に必要な変更

- 共有 JSON ファイルの代わりに、トランザクションとアプリ単位の認可を備えたデータベースを使用する。
- API キーをハッシュ化してスコープを限定し、リクエストにレート制限を設け、脅威モデルに応じて端末またはアプリを認可する。
- ダウンロードへのアクセスを制限する。この例の固定されたバンドル ID の URL は、知っている人なら再利用できる。
- バンドルを提供する前に、アップロード、バージョン、チャネル、署名、ロールアウト対象、ネイティブ互換性を検証する。
- 管理された証明書による HTTPS、耐久性のあるオブジェクトストレージ、監視、検証済みの復旧手順を用意する。

レスポンスの `mandatory` は、ホストアプリの更新方針に使うメタデータです。ネイティブの `sync()` にバンドルをダウンロードまたは適用させるものではありません。アプリはフォアグラウンドで `checkForUpdate()`、`downloadUpdate()`、`applyUpdate()` を明示的に実行し、正常に描画した後で `notifyAppReady()` を呼び出す必要があります。完全なホスト型バックエンドについては [Native Update](./overview)、通信フィールドについては [API 契約](./api-contract)を参照してください。

## 管理者

この参照ページは [Native Update チーム](/about)が管理しています。
