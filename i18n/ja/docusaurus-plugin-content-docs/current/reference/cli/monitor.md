---
sidebar_position: 8
title: monitor — 配信状況を確認する
description: native-update monitorはバックエンドの/api/statsを5秒ごとに取得し、現在のバージョン、チャネル、ダウンロード数、最近の操作をターミナルに表示します。段階的配信の確認に使えます。
keywords: [native-update monitor, OTA配信ダッシュボード, Capacitor更新統計CLI, native-updateターミナル表示]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — ターミナルで配信状況を確認する

**`native-update monitor`はバックエンドの`/api/stats`を5秒ごとに取得し、現在のバージョン、チャネル、累計と当日のダウンロード数、稼働中のインストール数、最近の操作を小さなターミナル画面に表示します。** ブラウザーを開かずに段階的配信を見守る際に使えます。

このコマンドは読み取り専用です。HTTPの`GET`リクエストを送り、結果をターミナルに表示します。`Ctrl+C`で正常に終了します。

## 書式

```bash
npx native-update monitor --server <url> [options]
```

## オプション

| オプション | 必須 | 既定値 | 説明 |
|---|---|---|---|
| `-s, --server <url>` | **はい** | — | バックエンドのベースURL。`/api/stats`を付けて5秒ごとに取得します。 |
| `-k, --key <key>` | いいえ | — | APIキー。`Authorization: Bearer <key>`として送ります。`/api/stats`が保護されている場合に必要です。 |
| `-h, --help` | — | — | ヘルプを表示して終了します。 |

## 実行例

### ローカルの開発サーバーを監視する

```bash
npx native-update monitor --server http://localhost:3000
```

注意：`native-update server start`に付属する開発サーバーは`/api/stats`を実装していません。`monitor`は実際のバックエンド向けです。契約を実装する本番バックエンドでは、このエンドポイントを公開してください。

### 認証が必要な本番バックエンドを監視する

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`Authorization: Bearer …`ヘッダーは`--key`を指定した場合だけ送信されます。

## 表示例

取得に成功するたびに画面が消去され、次のような情報が表示されます。

```
📊 Update Monitor - 14:35:22
──────────────────────────────────────────────────

Current Version:
  Latest: 1.4.0
  Channel: production

Download Statistics:
  Total Downloads: 12,847
  Downloads Today: 1,203
  Active Installs: 9,512

Recent Activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)

Press Ctrl+C to stop
⠋ Updating...
```

数値、チャネル、操作履歴には、バックエンドが`/api/stats`から返した値が入ります。

## 想定する`/api/stats`の応答形式

CLIは柔軟に読み取ります。すべてのフィールドは省略可能で、欠けた値は`N/A`または`0`と表示されます。次の形式のJSONを返してください。

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

更新契約を実装する本番バックエンドには、このエンドポイントも実装してください。

## 取得間隔、再試行、失敗時の処理

- **取得間隔：** 5秒（5000ミリ秒）。現在は変更できません。
- **最初の取得は即時：** 正常なサーバーなら約1秒以内に表示されます。
- **失敗の許容回数：** 連続5回で終了します。途中の失敗は`Failed to fetch stats (N/5): <reason>`と表示されます。
- **終了条件：** 連続5回失敗すると`Giving up after 5 consecutive failures.`を表示し、終了コード`1`を返します。一度でも成功すれば失敗回数はリセットされます。
- **シグナル処理：** `SIGINT`（Ctrl+C）と`SIGTERM`を受けると、スピナーと取得間隔を停止して終了コード`0`を返します。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `Error: --server URL is required` | `--server`の指定漏れ | `--server https://your-backend.example.com`を指定します。 |
| `Failed to fetch stats (N/5): fetch failed` | ネットワーク、DNS、サーバーへの接続、TLSハンドシェイクの失敗 | URLを確認し、同じマシンから`curl`で接続して原因を切り分けます。 |
| `Failed to fetch stats (N/5): Server returned 401` | バックエンドが認証を要求しており、`--key`がないか無効 | `--key <api-key>`を指定し、APIキーの形式を確認します。 |
| `Failed to fetch stats (N/5): Server returned 404` | バックエンドに`/api/stats`がない | エンドポイントを実装するか、そのバックエンドでは`monitor`を使わないでください。 |
| `Failed to fetch stats (N/5): Server returned 500` | バックエンド側のエラー | バックエンドのログを確認します。 |
| `Giving up after 5 consecutive failures.` | 成功なしで5回連続失敗 | 原因を修正し、`monitor`を再実行します。 |

## 注意点と制限

- **ストリーミングではなく定期取得。** CLIは5秒ごとに取得し、WebhookやSSEには接続しません。統計の反映は最大5秒遅れます。
- **エンドポイントは一つ。** CLIが取得するのは`/api/stats`だけです。パスを変更するオプションはありません。
- **絞り込みなし。** 特定チャネルの統計が必要なら、バックエンド側で絞り込み（例：`/api/stats?channel=staging`）を実装する必要があります。さらに二つの`monitor`を起動するか、バックエンドを変更する必要があります。`--channel`オプションのパッチは受け付けています。
- **色覚に配慮した専用モードなし。** 表示には`chalk`の既定色が使われます。`NO_COLOR=1`で色を完全に消せます。
- **非対話モードなし。** 取得ごとに`console.clear()`で描画します。対話式ターミナルには向きますが、ログ収集には向きません。ログ収集にはcronなどから`curl`で`/api/stats`を取得してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
