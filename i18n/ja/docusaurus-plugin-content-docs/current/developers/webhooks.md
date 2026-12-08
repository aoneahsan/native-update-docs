---
title: Webhook
description: ビルド、アプリ、アプリキーの変更時に Native Update がサーバーへ送る署名付き POST。イベントの例、Node と PHP での署名検証、再試行、停止、拒否されるアドレスを説明します。
topics: [developers, webhooks, standard webhooks]
keywords: [native-update Webhook, OTA Webhook, ビルド配信 Webhook, Standard Webhooks Node 検証, Standard Webhooks PHP 検証]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhook

**Webhook は、選択した出来事が起きるたびに Native Update がサーバーへ送る署名付きの `POST` です。** たとえば、バンドルの到着、ロールアウトの拡大や一時停止、アプリキーの失効です。サーバーで署名を検証して `2xx` を返し、`#releases` への通知、チケットの作成、自社ダッシュボードの更新などを行えます。

## 送信先を追加する {#add}

1. ダッシュボードの開発者エリアで **Webhooks** を開き、**Add an address** を選びます。
2. サーバーの `https://` アドレスを入力します。必要なら「#releases に投稿」などのメモを添えます。
3. イベントを一つ以上選びます。
4. 署名用シークレット（`whsec_…`）をサーバーの設定にコピーします。送信先が追加されたことをメールでお知らせします。
5. **Send a test** を押します。結果は配信ログに表示されます。

送信先の追加時にはシークレットが画面に表示されるため、過去 10 分以内のサインインが必要です。[二段階認証](/developers/two-step-sign-in)が有効なら認証アプリのコードも求められます。後からシークレットを再表示する場合も同じです。

## リクエスト {#request}

すべてのリクエストは `POST` で、`content-type: application/json`、`user-agent: NativeUpdate-Webhooks/1.0` と、次の三つの [Standard Webhooks](https://www.standardwebhooks.com) ヘッダーが付きます。

| ヘッダー | 内容 |
|---|---|
| `webhook-id` | イベント ID（例: `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`）。再試行や **Send again** でも同じ値なので、重複処理の防止に使えます。 |
| `webhook-timestamp` | この試行の送信時刻。Unix 秒で表されます。 |
| `webhook-signature` | `v1,` と、`id.timestamp.body` に対する base64 形式の HMAC-SHA256。シークレットの更新後 24 時間は、各シークレットにつき一つ、空白で区切られた二つの署名が入ります。 |

本文は常に同じ三つのフィールドから成ります。`data` に入るのはイベント種別ごとに記載されたフィールドだけです。データベースに列が追加されても、意図せずサーバーへ送られることはありません。

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## 署名を検証する {#verify}

JSON として解析する前に、受信したままの**生の**本文で署名を検証してください。時刻がサーバー時計から 5 分を超えてずれるリクエストを拒否すると、捕捉されたリクエストの後からの再送を防げます。[Standard Webhooks のライブラリ](https://github.com/standard-webhooks/standard-webhooks)には `whsec_` シークレットをそのまま渡せます。以下の二例には追加のインストールは不要です。

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

Express では、そのルートだけで本文を生データとして読みます。`app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)` を使い、`req.body.toString('utf8')` を渡してください。

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

`file_get_contents('php://input')` と、小文字に揃えたヘッダー `array_change_key_case(getallheaders())` を渡します。Laravel では `$request->getContent()` と `$request->header('webhook-id')` を使います。

### 既知の結果で検証する {#test-vector}

以下は Native Update の署名処理で生成したリクエストで、上の二つの関数はどちらも `true` を返します。シークレットは Standard Webhooks 仕様の公開テスト値であり、実際のシークレットではありません。タイムスタンプは過去のものなので、`now` には Node で `1795253400000`、PHP で `1795253400` を渡してください。

| | |
|---|---|
| シークレット | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

本文（バイト単位で一致させます）:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

本文の一文字を変えると、両方とも `false` を返す必要があります。

## イベント一覧 {#events}

各例は本文全体です。ID、日付、件数はサンプルです。

### `build.uploaded` {#build-uploaded}

バンドルを受信し、検査が始まったときに送られます。すぐに検査が終わったバンドルでは、続けて `build.rolled_out` も送られます。

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

バンドルが検査を通過し、そのチャネルの端末へ配信可能になったときに送られます。

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

署名の不一致などで、バンドルが検査に失敗したときに送られます。

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

ビルドが別のチャネルへコピーされたときに送られます。`data` は新しいビルド、`promoted_from_id` はコピー元の ID です。

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

人による操作、または起動失敗後の自動停止によって、ロールアウトが拡大、縮小、一時停止、再開されたときに送られます。一時停止は `status: "paused"` で示されます。

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

ビルドが削除されたときに送られます。`data` には削除前のビルドが入ります。

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

アプリが作成されたときに送られます。

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

アプリがビルドとキーを含めて削除されたときに送られます。それらの `build.deleted` やキーイベントは別途送られません。

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

アプリ用の `nu_app_` キーが作成されたときに送られます。キーの値そのものが Webhook に入ることはありません。

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

アプリキーのシークレットが更新されたときに送られます。古いシークレットは直ちに使えなくなります。`key_preview` は新しいキーの先頭部分です。

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

アプリキーが失効し、直ちに使えなくなったときに送られます。

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

**Send a test** を押したときだけ、選択した送信先に送られます。

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## 応答、再試行、無効化 {#retries}

- **配信成功:** 10 秒以内の `2xx` 応答。
- **失敗:** それ以外の応答。リダイレクトも追跡せず失敗扱いです。Native Update が保存するのはステータスと応答の先頭 4 KB だけで、ヘッダーは保存しません。
- **再試行:** 合計 8 回。最初は即時、その後は 5 秒、5 分、30 分、2 時間、5 時間、10 時間、10 時間後に試行します。`webhook-id` は毎回同じです。
- **`410 Gone`:** 送信先を直ちに無効にします。
- **連続 5 日間の失敗:** 送信先を無効にします。いずれの場合も、最後の応答と未送信イベントの件数をメールでお知らせします。

**Turn back on** は送信先を再確認し、新しいイベントの配信を再開します。無効だった間のイベントは配信ログに残ります。**Send again** で元の `webhook-id` のまま個別に再送できます。

## 一時停止 {#pause}

**Pause** は送信先を削除せずに配信を止めます。一時停止中のイベントはログに **skipped** として記録され、送信されません。**Resume** の後で、ログから個別に再送できます。一時停止または無効化した送信先も、プランの Webhook 送信先数に含まれます。

## 署名用シークレットを更新する {#rotate}

**Make a new secret** で送信先に新しい `whsec_…` を発行します。その後 24 時間は、すべてのリクエストに旧・新それぞれのシークレットによる二つの署名が付くため、受信漏れを避けながらサーバーを切り替えられます。以後は新しいシークレットだけで署名します。

## 拒否されるアドレス {#refused}

Native Update は送信先の追加時と毎回の送信前にアドレスを検査し、検査済みのアドレスにだけ接続します。

- `https://` のみ、ポートは 443 または 8443、最大 2,048 文字。
- アドレスにユーザー名やパスワードを含めない。リクエストは署名用シークレットで検証する。
- ローカルまたはプライベートネットワークのアドレスは不可。ループバック、プライベート範囲、リンクローカル（クラウドのメタデータ）、キャリアグレード NAT、文書用・マルチキャスト範囲、IPv6 に埋め込まれた IPv4、`2130706433` など数値形式のホストが含まれます。ホスト名の解決先にこれらが一つでもあれば拒否されます。
- Native Update 自身のホスト、および `localhost`、`.local`、`.internal` の名前は不可。

拒否された送信は失敗として数えられ、そのアドレスからデータは読み取りません。

## 配信ログ {#log}

**Webhooks** ページには直近 50 件のリクエストが表示され、送信先と結果（配信済み、失敗、待機中、スキップ）で絞り込めます。各行には送信本文、サーバーの応答ステータス、所要時間、次の試行時刻が表示されます。ログの保存期間は 30 日です。
