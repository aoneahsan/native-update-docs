---
sidebar_position: 2
title: 公開 API — エンドポイント
description: トークン照会、アプリの作成・更新・削除、API キー、署名鍵、キーストアのバックアップ、ビルド、アップロード、昇格、ロールアウト、削除、ジョブ状態を curl の例とともに説明します。
keywords: [native-update API エンドポイント, OTA アップロード API, アプリ作成 API, API キー管理, 署名鍵 API, キーストアバックアップ API, ビルド昇格 API, ロールアウト API]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# エンドポイント

ベース URL: `https://nativeupdatebe.aoneahsan.com/api/public/v1`
すべてのリクエストに付ける認証ヘッダー: `Authorization: Bearer nu_pat_…`

以下の例では次を前提とします。

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` には数値 ID、またはアプリ作成時に Native Update が生成する `app_id`（例: `07a6b603-fefc-4d0d-941e-8989a59ca780`）を指定できます。CI ではアプリの存続期間中は変わらない `app_id` を使ってください。新しいアプリには新しい `app_id` が割り当てられます。`com.example.app` 形式の値はアプリの `bundle_id` です。

## トークン

### `GET /token`

トークンの内容と操作できる対象を返します。最初に呼び出すと、アプリ ID を推測する必要がなくなり、削除権限の有無も確認できます。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

`all_apps: true` は、そのトークンで所有するすべてのアプリにアクセスできることを意味します。この場合、`apps` は現時点の一覧で、後から作るアプリも対象になります。トークンのシークレットはここでは返されません。ダッシュボードからコピーしてください。

## アプリ

### `GET /apps`

トークンが管理できるアプリを返します。ページごとに 20 件、最大 50 件です。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — 作成

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| フィールド | 必須 | 説明 |
|---|---|---|
| `name` | はい | 表示名 |
| `bundle_id` | いいえ | 逆 DNS 形式のパッケージ ID。プラットフォーム全体で一意で、設定後は変更できません |
| `platform` | いいえ | `ios` · `android` · `both`（既定値は `both`） |
| `description` | いいえ | 自由記述 |

新しいアプリを含む **201** を返します。**特定のアプリ**に限定されたトークンで作成した場合は、そのトークンに新しいアプリが自動で紐付けられ、すぐに管理できます。

| ステータス | コード | 理由 |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | `bundle_id` が別のアプリで使用されています |
| 422 | `APP_LIMIT_REACHED` | プランのアプリ数上限に達しています |

### `PATCH /apps/{app}` — 編集

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

`name`、`platform`、`description` を変更します。**`bundle_id` は変更できず**、このリクエストでは受け付けません。更新後のアプリを含む **200** を返します。

### `DELETE /apps/{app}`

**`apps.delete`** 権限のあるトークンが必要です。権限がなければ 403 `TOKEN_PERMISSION_DENIED` を返します。

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

削除は取り消せず、アプリのビルドと API キーも**連動して削除**されます。

## ビルド

### `GET /apps/{app}/builds`

新しい順で返します。`channel` と `status` で絞り込めます。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| パラメーター | 値 |
|---|---|
| `channel` | `production` · `staging` · `development` |
| `status` | `uploading` · `processing` · `active` · `archived` · `failed` · `paused` |
| `per_page` | 1～50（既定値 20） |
| `page` | ページ番号 |

不明な `channel` または `status` を指定すると、フィルターを無視せず 422 を返します。

### `GET /apps/{app}/builds/{build}`

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — アップロード

必ずキューに登録されます。状態確認用のジョブを含む **202** を返します。詳しくは[非同期ジョブ](/public-api/async-jobs)を参照してください。

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

| フィールド | 必須 | 説明 |
|---|---|---|
| `file` | はい | `.zip` バンドル。既定の最大サイズは 100 MB |
| `version` | はい | 厳密な semver（例: `1.2.0`）。チャネルの最新バージョンより**新しい**必要があります |
| `channel` | はい | `production` · `staging` · `development` |
| `release_notes` | いいえ | 最大 5000 文字 |
| `min_native_version` | いいえ | ネイティブアプリの最小バージョン |
| `payload_type` | いいえ | `web_bundle`（既定）: Capacitor または React Native のコード。`assets`: ネイティブ Android または Flutter アプリが読むファイルで、コードではありません。端末には SDK が適用可能なビルドだけを提供します |
| `rollout_percentage` | いいえ | 1～100、既定値 100 |
| `mandatory` | いいえ | リリースを端末向けメタデータで必須と示します。方針をどう適用するかはホストアプリが決めます。SDK が自動でインストールすることはありません。既定値は `false` |
| `signature` | いいえ | バンドルのバイト列に対する base64 形式の分離署名、RSA-SHA256（**4.1.0 以降**） |

:::tip 署名方式は二種類。`signature` なら秘密鍵を手元に保てます
アプリに**サーバー側の署名鍵**があれば、サーバーが各バンドルに署名するため、このフィールドは不要です。`native-update bundle sign` を使って**ローカルで署名**し、秘密鍵を手元に保管して公開鍵をバイナリへ組み込む場合は、生成した署名をここに送ります。送信した値が**サーバー側の署名より優先**され、置き換えられることはありません。

CLI の `deploy` はバンドルの隣にある `.sig` を自動で読み込み、記録されたチェックサムが送信するバンドルと一致しなければアップロードを**拒否**します。

サーバーは公開鍵を持たないため、送信された署名を**検証しません**。端末がアプリに組み込まれた鍵で検証し、不正な署名は拒否されます。4.1.0 より前は署名を送る手段がなかったため、ローカル署名方式では `requireSignature: true` を満たせませんでした。
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

次の二つはジョブ作成前に直ちに拒否されます。

| ステータス | コード | 理由 |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | 同じバージョンが既にチャネルにあります |
| 422 | `VERSION_NOT_NEWER` | チャネルの有効な最新バージョンより新しくありません |

バージョンを単調増加させる規則により、稼働中のチャネルへのダウングレードを防ぎます。これは操作ミスや、修正済みのバージョンを再配信する行為も防ぎます。

### `PATCH /apps/{app}/builds/{build}` — 一時停止、再開、アーカイブ

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| フィールド | 値 |
|---|---|
| `status` | `active` · `paused` · `archived` |
| `release_notes` | 最大 5000 文字 |
| `min_native_version` | 文字列または null |
| `mandatory` | 真偽値 |

端末には `active` のビルドだけが提供されるため、一時停止は次回の更新確認から有効になります。

`uploading`、`processing`、`failed` のビルドを手動で `active` にすると **422 `BUILD_NOT_READY`** を返します。ビルドが有効になるのはアップロードジョブの完了後だけです。

### `POST /apps/{app}/builds/{build}/promote`

再アップロードせずにビルドを別のチャネルへコピーします。新しい行は同じ保存済みバンドルを参照します。

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

新しいビルドを含む **201** を返します。`promoted_from_id` はコピー元を指します。同じチャネルへ昇格させると 422 `ALREADY_IN_CHANNEL` を返します。

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| フィールド | 値 |
|---|---|
| `rollout_percentage` | 0～100。10 → 25 → 50 → 100 と段階的に拡大できます。`0` は新規配信を停止します |
| `enabled` | 真偽値。割合を変えずにロールアウトを一時停止（`false`）または再開（`true`）します |

どちらか一方、または両方を送ります。一時停止すると新しい端末への配信を止め、再開すると同じ割合から続けます。

### `DELETE /apps/{app}/builds/{build}`

**`builds.delete`** 権限のあるトークンが必要です。権限がなければ 403 `TOKEN_PERMISSION_DENIED` を返します。

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

削除は取り消せません。保存済みバンドルはバックグラウンドで整理されます。別のチャネルへ昇格させたビルドは引き続き動作します。昇格先は同じ保存オブジェクトを共有し、整理処理もその参照を考慮します。

## API キー

アプリ API キー（`nu_app_…`）は、アプリ内のプラグインが端末向け更新 API に接続する際に使います。ここで発行、ローテーション、再表示、制限、廃止ができます。シークレットが表示されるのは作成、ローテーション、再表示のときだけです。

### `GET /apps/{app}/api-keys`

アプリのキーを安全なフィールドだけで一覧表示します。シークレットは返しません。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — 作成

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

**201** を返します。`plaintext_key` は完全なキーです。キーが表示されるのはここか `reveal` のときだけです。

| ステータス | コード | 理由 |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | アプリの有効なキーは最大 **3 個**です。先に一つを更新または廃止してください |
| 429 | `KEY_ACTION_RATE_LIMITED` | 一定期間のキー操作が多すぎます。`Retry-After` ヘッダーで示される時間だけ待ってください |

### `GET /apps/{app}/api-keys/{key}`

指定したキーの安全なフィールドだけを返します。形式は上記と同じです。

### `POST /apps/{app}/api-keys/{key}/rotate`

新しいシークレットを発行し、古いものを直ちに無効にします。**200** を返します。

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

再表示可能なキーの平文を取得します。**200** を返します。

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

再表示機能が導入される前に発行されたキーは **409 `PLAINTEXT_UNAVAILABLE`** を返します。コピー可能なシークレットが必要ならローテーションしてください。

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

キーを特定のクライアントに制限するか、制限を解除します。詳しくは [API キーの制限](/how-to/restrict-api-keys)を参照してください。

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

| フィールド | 説明 |
|---|---|
| `origins` | 許可する Web オリジン。スキームとポートは**完全一致**。`http://` はローカルホストのみ。ホストの完全一致または `https://*.example.com` のワイルドカード |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]` |
| `ios` | `[{ bundle_id, team_id? }]` |

**空の本文を送るとすべての制限が解除**され、キーはどこからでも使えるようになります。更新後のキーを含む **200** を返します。

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` はキーを直ちに無効にします。`deprecate` はキーを使える状態に保ちながら、廃止予定として記録します。どちらも更新後のキーを含む **200** を返します。

### `DELETE /apps/{app}/api-keys/{key}`

**`keys.delete`** 権限のあるトークンが必要です。権限がなければ 403 `TOKEN_PERMISSION_DENIED` を返します。

```json
{ "data": { "deleted": true, "id": 6 } }
```

キーが存在しなければ 404 `KEY_NOT_FOUND` を返します。

## 署名鍵

各アプリで有効にできる署名鍵は最大一つです。返されるのは**公開鍵**とそのフィンガープリントだけで、秘密鍵はサーバーから出ません。

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

鍵が未設定の場合も 404 ではなく `200` を返します。

```json
{ "data": { "configured": false } }
```

設定済みの場合:

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — 作成

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

**201** を返します。アプリに署名鍵が既にある場合は **409 `SIGNING_KEY_EXISTS`** です。代わりにローテーションしてください。

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

新しい公開鍵を含む **200** を返します。ローテーション対象の有効な鍵がなければ **409 `NO_ACTIVE_SIGNING_KEY`** です。先に鍵を作成してください。

## キーストアのバックアップ

Android の署名用キーストアのコピーを ZIP 形式で保存すると、CI マシンや新しいチームメンバーが取得できます。`.zip` は**非公開**で保管され、API 経由でのみストリーミングされます。公開 URL にはなりません。

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

バックアップがない場合:

```json
{ "data": { "configured": false } }
```

設定済みの場合（メタデータのみ）:

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — アップロード・置換

multipart 形式です。`file` は**必須**で、**10 MB 以下の `.zip`** でなければなりません。再アップロードすると以前のバックアップが置き換わります。

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

上記のメタデータを含む **201** を返します。ZIP 以外のファイルは **422 `KEYSTORE_MUST_BE_ZIP`** です。

### `GET /apps/{app}/keystore/download`

保存した `.zip` を `application/zip` として返します。非公開ストレージからプロキシ配信するため、公開リンクは露出しません。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

バックアップがなければ **404 `KEYSTORE_NOT_FOUND`** を返します。

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## ジョブ

### `GET /jobs/{jobId}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

ジョブは、そのアプリを管理できるすべてのトークンから確認できます。トークンを更新しても進行中のデプロイを追跡できなくなることはありません。

## エラー

| ステータス | コード | 意味 |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | トークンが送られていません |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | `nu_pat_…` トークンではありません（`nu_app_…` は端末向け API のキーです） |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | 値が途中で切れているか、入力ミスがあります |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | 不明または失効済みのトークンです |
| 401 | `ACCESS_TOKEN_INVALID` | 有効期限が切れています |
| 403 | `ACCOUNT_SUSPENDED` | トークンが属するアカウントは停止されています |
| 403 | `TOKEN_PERMISSION_DENIED` | オプトイン権限（`builds.delete` · `apps.delete` · `keys.delete`）がありません。`details.required_permission` を参照してください |
| 404 | `APP_NOT_FOUND` · `BUILD_NOT_FOUND` · `KEY_NOT_FOUND` · `KEYSTORE_NOT_FOUND` · `JOB_NOT_FOUND` | 対象が存在しないか、トークンの管理対象外です |
| 409 | `VERSION_ALREADY_EXISTS` · `BUNDLE_ID_TAKEN` · `SIGNING_KEY_EXISTS` · `NO_ACTIVE_SIGNING_KEY` · `PLAINTEXT_UNAVAILABLE` | 前提条件が競合するか満たされていません |
| 422 | `VERSION_NOT_NEWER` · `ALREADY_IN_CHANNEL` · `APP_LIMIT_REACHED` · `MAX_KEYS_REACHED` · `BUILD_NOT_READY` · `KEYSTORE_MUST_BE_ZIP` | リクエスト内容が拒否されました |
| 429 | `KEY_ACTION_RATE_LIMITED` · — | レート制限です。毎分 120 件、毎時 30 アップロード、またはキー操作の上限。`Retry-After` ヘッダーを確認してください |
| 500 | `UPLOAD_FAILED` | バンドルを処理対象として受け付けられませんでした |
