---
sidebar_position: 4
title: API 契約
description: native-update バックエンドの HTTP 契約。端末向けの六つのエンドポイント、要求・応答、認証、状態コード、エラー形式、フィールドの意味。
keywords: [native-update API 契約, Capacitor OTA API, HTTP エンドポイント, 署名付き URL, API キー認証]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# API 契約

このページでは v5 の端末向け更新確認と、ホスト型サービスが併せて提供する経路を説明します。自前のバックエンドでも端末向け契約を実装できますが、小規模な Express の例にはホスト型サービスの管理機能がなく、アップロード経路もホスト型の管理 API とは異なります。

契約は小さくても、フィールド名は厳密です。違う名前にすると SDK が応答を正しく解釈できません。バックエンドを作成・監査する前に確認してください。

:::note 端末向けの契約
ここに示すエンドポイントは**アプリ**が呼び、アプリ API キー（`nu_app_…`）で認証します。

CI やスクリプトからのアップロード、公開、昇格、配信割合の変更は、管理アクセストークン（`nu_pat_…`）を使う別の経路です。[公開管理 API](/public-api/overview)を参照してください。二種類のトークンは交換できません。
:::

## 共通の規則

端末向け更新サーバーとバンドルのダウンロードには HTTPS を使います。SDK は HTTPS 以外の更新 URL を拒否します。CLI のローカル確認サーバーは v5 の端末向けバックエンドではありません。

基準 URL は `NativeUpdate.initialize()` に渡す `serverUrl` です。以下の端末向けパスはその URL からの相対パスです。ホスト型サービスでは `https://nativeupdatebe.aoneahsan.com/api` を使います。SDK が `/v1/updates/check` を追加します。自前のサーバーでは Express の例のように `/api` のないオリジンを使うこともできます。

更新がない場合も成功応答は `200 OK` にします。SDK は HTTP 状態ではなく本文の `available` で区別します。`4xx` と `5xx` は実際の失敗に使ってください。`expiresAt` などの時刻にはタイムゾーン付き ISO 8601 を使います。

## 認証

| パス | 認証 | 用途 |
|---|---|---|
| `{serverUrl}/v1/updates/check` | `X-API-Key: <key>` ヘッダー | 端末からの更新確認。 |
| 確認応答の署名付き `downloadUrl` | URL クエリ内の署名 | ホスト型サービスからのバンドル取得。SDK は絶対 URL をそのまま使います。 |
| ホスト型の管理 API | `nu_pat_…` | CLI によるリリース管理。[公開管理 API](/public-api/overview)を参照。 |

SDK はアプリ API キーで更新を確認し、返された URL からダウンロードします。このキーではバンドルをアップロード・公開できません。ホスト型ダッシュボードの認証は端末向け契約の対象外です。

### API キーの要件 {#api-key-requirements}

SDK は不透明な文字列のキーを `X-API-Key` で送ります。ホスト型サービスでは次を適用します。

- キーは一つのアプリに紐付きます。ミドルウェアは最初の 12 文字（`key_prefix`）で `apps.api_keys` を探し、`key_hash` に対して全文を bcrypt で検証します。後段の処理は、利用者が送ったアプリ ID ではなく、解決した `$app->id` で検索します。
- 既定の `rate_limit` は 15 分あたり 600 リクエストです。超えると `Retry-After` 付きの `429 Too Many Requests` を返します。経路側の `throttle:600,15` も先に動き、IP 単位の上限になります。
- `revoked` は直ちに拒否されます。`deprecated` は警告を記録しながら使用でき、鍵の切り替えに使います。`expires_at` を過ぎた鍵は無効です。

自前のバックエンドでも、キーを平文保存せず、開発用と本番用を分け、別テナントのバンドルを取得できないようにしてください。

## エンドポイント：`GET /api/health`

認証のいらない軽量な稼働確認です。外部の監視や配布後の動作確認に使います。SDK は読みません。

**応答：** `200 OK`

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

自前のバックエンドでは四つのフィールドは任意です。障害の調査に役立つ内容を返してください。

## エンドポイント：`GET {serverUrl}/v1/updates/check`

SDK が `sync()` または `checkForUpdate()` のたびに呼ぶ、中心となるエンドポイントです。

**必須ヘッダー：**

| ヘッダー | 必須 | 説明 |
|---|---|---|
| `X-API-Key` | はい | アプリを識別します。欠落・無効なら `401`。 |
| `X-Device-ID` | はい | 安定した不透明な端末 ID。SDK はプラットフォームの端末 ID をハッシュ化します。MAU と段階的配信に使い、欠落なら `400 MISSING_DEVICE_ID`。 |
| `X-Current-Version` | はい | 端末で現在有効なバンドルの版。同じ版ならサーバーは処理を短縮します。 |
| `X-Platform` | はい | `ios`、`android`、`web`、`all`。プラットフォーム別のビルドを選びます。 |
| `X-App-Version` | いいえ | ストアから配布されたネイティブバイナリの版。`minNativeVersion` の判定に使います。 |

**クエリ：** `channel` は任意で、既定値は `production` です。SDK は `config.channel` を渡します。

**更新なしの応答：** `200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

SDK は `message` の文言ではなく `available` を確認します。更新なしとなる理由には、チャンネルのビルドがない、端末が配信割合に含まれない、現在の版が最新と同じ、プラットフォームが違う、`min_native_version` に対してバイナリが古い、などがあります。

**請求に関する保留（ホスト型サービスのみ）：** `200 OK`。新しいリリースはありますが、開発者アカウントが猶予期間を過ぎてもプランの上限を超えているため配信しません。SDK 4.2.0 以降は `held` / `heldMessage` として返し、古い SDK では更新なしと解釈されます。

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

自前のサーバーはこの応答を提供する必要はありません。

**更新ありの応答：** `200 OK`

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

フィールドの意味：

- `version`（文字列、必須）— バンドルの SemVer。インストール後の `current_version` に使うため、同じ文字列で往復できる必要があります。
- `bundleId`（文字列、必須）— バンドルの UUID。分析にも使います。ホスト型サービスは UUIDv7 を作成しますが、安定し、バンドル間で一意ならほかの UUID も使えます。
- `downloadUrl`（文字列、必須）— **絶対 URL**。相対パスは不可です。SDK がそのまま開きます。本番では短い有効期限を設けてください。SDK は失効した URL を更新しません。
- `checksum`（文字列、署名検証時に必須）— バンドル ZIP の SHA-256 を小文字の 16 進数で表します。SDK が取得後に再計算し、不一致なら適用しません。
- `signature`（文字列、既定では必須）— バンドルのバイト列への RSA-SHA256 署名を Base64 で表します。アプリに組み込んだ公開鍵で検証します。署名なしは明示的な開発用設定でのみ許可され、ネイティブのリリースビルドでは無効です。
- `signatureAlgorithm`（文字列、署名がある場合は必須）— 正確に `RSA-SHA256`。
- `size`（数値、必須）— バイト数。進捗率に使います。
- `mandatory`（真偽値、任意）— アプリ側の更新ポリシーに使うメタデータ。ネイティブ `sync()` は確認だけなので、取得と適用はアプリで決めます。既定 `false`。
- `releaseNotes`（文字列、任意）— 利用者向けの説明文。SDK はアプリの更新案内へそのまま渡します。
- `minNativeVersion`（文字列、任意）— `X-App-Version` と比較され、ネイティブバイナリが古ければ提供しません。新しいネイティブコードに依存する JS を配るときに使います。
- `expiresAt`（ISO 8601 文字列、任意）— `downloadUrl` の期限。SDK にとっては情報表示用で、期限の適用はサーバーが行います。
- `delta`（オブジェクトまたは `null`、任意）— 現在の版に対応する `NUDELTA/1` パッチの情報。パッチと再構築後のバンドルを別々に検証し、失敗すれば `downloadUrl` の完全バンドルに切り替えます。

**エラー応答：** `X-Device-ID` が空なら `400 MISSING_DEVICE_ID`。API キーの欠落、失効、期限切れは `401 Unauthorized`。レート制限超過は `429 Too Many Requests` です。共通の形式は次のとおりです。

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## エンドポイント：署名付き `GET /v1/bundles/{build}/download`

バンドル ZIP をストリームで返します。認証は `signature=`、`expires=` と、URL 生成時に組み込む `app_id`、`checksum`、`device` に基づく署名付きクエリで行います。

**要求ヘッダー：** OS の HTTP クライアントが送るもの以外は不要です。応答には `X-Bundle-Checksum` と `Content-Length` が付き、再開可能なダウンロードに使います。

**応答：** `200 OK` では `Content-Type: application/zip`、`Content-Disposition: attachment; filename="bundle-<version>.zip"` とともにバイト列を返します。

署名の欠落・無効・期限切れ、URL 内の `app_id` とビルドの不一致、`checksum` とサーバーの記録の不一致は `403 Forbidden` です。漏えいや改ざんのあった URL から別テナントのバンドルを取得できないようにします。保存先にファイルがなければ `404 Not Found` です。

ホスト型サービスの署名付き URL は 30 分間有効です。自前のサーバーでも、遅いモバイル通信で 20 MB を超えるバンドルを取得できるよう、少なくとも同程度の期限を設けてください。5 分では途中で期限切れになる場合があります。

## エンドポイント：`POST /api/v1/analytics/mau`

SDK がアプリのフォアグラウンド復帰時に送る、結果を待たない MAU 記録です。重複送信は抑制されます。ホスト型サービスの MAU 請求に使います。

**ヘッダー：** `X-API-Key`、`X-Device-ID`、`X-Platform`、`X-App-Version`、`X-Bundle-Version`。要求本文は不要です。

**応答：** `200 OK`

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

`X-Device-ID` が空なら `400 MISSING_DEVICE_ID` です。SDK はこの送信のネットワーク失敗を更新処理へ伝えません。耐久的な記録をリクエスト中に行えないならキューに入れ、すぐに `200` を返してください。

## エンドポイント：`POST /api/v1/analytics/download`

バンドルのダウンロード完了または失敗を記録します。SDK が各試行後に送ります。

**ヘッダー：** `X-API-Key`、`X-Device-ID`、`X-Platform`、`X-App-Version`。

**要求本文：**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id`（UUID、必須）— `/updates/check` の `bundleId`。
- `status`（文字列、必須）— `complete` または `failed`。
- `error`（500 文字以下、任意）— `failed` の場合の SDK からの説明。

**応答：** `200 OK` の `{"success": true}`。呼び出し元アプリにそのバンドル ID がなければ `404 BUILD_NOT_FOUND`。ホスト型サービスは成功時に `builds.downloads_count` も増やします。自前のサーバーでは必要に応じて数えます。

## エンドポイント：`POST /api/v1/analytics/install`

SDK が適用を試みた後の成功、失敗、ロールバックを記録します。ヘッダーは `/analytics/download` と同じです。

**要求本文：**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id`（UUID、必須）。
- `status`（文字列、必須）— `complete`、`failed`、`rollback`。新しいバンドルの起動失敗を検出して以前の版へ戻した場合は `rollback`。
- `error`（500 文字以下、任意）— `failed` の場合。
- `previous_version`（50 文字以下、任意）— ロールバック元の版。

**応答：** `200 OK` の `{"success": true}` または `404 BUILD_NOT_FOUND`。ホスト型サービスは `complete` で `builds.installs_count`、`rollback` で `builds.rollbacks_count` を増やし、ダッシュボードのビルド画面に表示します。

## エラー形式

すべてのエラー応答は次の形式です。

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` は `MISSING_DEVICE_ID`、`BUILD_NOT_FOUND`、`INVALID_API_KEY`、`RATE_LIMITED`、`SIGNATURE_VERIFICATION_FAILED` など、SDK が分岐に使える安定した文字列です。`message` は人向けで、リリース間で変わるため解析しないでください。[SDK のエラーコード](/reference/sdk/security/error-codes)にある値を優先し、バックエンドごとに別名を増やさないようにします。

## フィールド名の確認

自前のバックエンドで `version` を `latestVersion`、`downloadUrl` を `url`、`checksum` を `sha256` と変えないでください。SDK はホスト型サービスの名前と一致するフィールドを読みます。

| フィールド | 型 |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string（UUID） |
| `downloadUrl` | string（絶対 URL） |
| `checksum` | string（16 進数 SHA-256） |
| `signature` | string（Base64 RSA-SHA256） |
| `size` | number（バイト） |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string（SemVer） |
| `expiresAt` | string（ISO 8601） |

## 管理者

[Native Update チーム](/about)が `native-update` とこのページを管理しています。
