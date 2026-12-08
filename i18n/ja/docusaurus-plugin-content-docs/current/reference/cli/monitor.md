---
sidebar_position: 8
title: monitor — 統計を一度だけ読み取る
description: "native-update monitorは、ご自身で運用するバックエンドの/api/statsを読み取り、現在のバージョン、チャネル、ダウンロード数、稼働中のインストール数、最近の操作を一度だけ表示して終了します。"
keywords: [native-update monitor, OTA配信統計, Capacitor更新統計CLI, native-updateセルフホストバックエンド]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — ご自身のバックエンドの統計を読み取る

**`native-update monitor`は、ご自身で運用するバックエンドの`/api/stats`ルートを読み取り、現在のバージョン、チャネル、累計と当日のダウンロード数、稼働中のインストール数、最近の操作を表示して終了します。** 最新の数値が必要なときは、もう一度実行してください。

このルートは、下記の形式でご自身のバックエンドが提供するものです。ホスティングされたサービス、`native-update server start`、`backend create`が生成するサーバーには`/api/stats`ルートがありません。ホスティングされたサービスでは、ダッシュボードがこれらの数値を表示し、ビルドやジョブの進行に合わせて自動で更新されます。

このコマンドは読み取り専用です。HTTPの`GET`リクエストを1回送り、結果をターミナルに出力します。成功すると終了コード`0`、失敗すると`1`で終了します。

## 書式

```bash
npx native-update monitor --server <url> [options]
```

## オプション

| オプション | 必須 | 既定値 | 説明 |
|---|---|---|---|
| `-s, --server <url>` | **はい** | — | バックエンドのベースURL。コマンドが`/api/stats`を付け加えます。 |
| `-k, --key <key>` | いいえ | — | APIキー。`Authorization: Bearer <key>`として送ります。バックエンドが`/api/stats`を保護している場合に必要です。 |
| `-h, --help` | — | — | ヘルプを表示して終了します。 |

## 実行例

### 手元のマシンのバックエンド

```bash
npx native-update monitor --server http://localhost:3000
```

### 保護された本番バックエンド

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`Authorization: Bearer …`ヘッダーは、`--key`を指定したときだけ送信されます。

## 表示内容

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

数値、チャネル、操作履歴は、バックエンドが返した値です。最近の操作の欄は、リストに項目がある場合だけ表示されます。

## `/api/stats`の応答形式

すべてのフィールドは省略できます。バージョンがない場合は`N/A`、チャネルがない場合は`production`、件数がない場合は`0`と表示されます。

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

## 一度だけ読み取る理由

バージョン5.0.3までの`monitor`は、5秒ごとに問い合わせを繰り返していました。タイマーは最大でその間隔ぶん遅れ、開いているターミナルすべてに一日中負荷をかけます。そのため、バージョン5.0.4からは一度だけ読み取ります。リリースに合わせて変わる数値を見たい場合は、ホスティングされたダッシュボードを使ってください。サービスが変更を知らせた時点で読み直します。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `Error: --server URL is required` | `--server`がありません。 | `--server https://your-backend.example.com`を指定します。 |
| `<url> has no /api/stats route.` | バックエンドが404を返しました。ホスティングされたサービス、`server start`、`backend create`が生成するサーバーにはこのルートがありません。 | バックエンドでルートを提供するか、ホスティングされたダッシュボードを使います。 |
| `Could not read the statistics: fetch failed` | ネットワークエラー、DNSの失敗、サーバーに到達できない、またはTLSの失敗です。 | URLを確認し、同じマシンから`curl`で試します。 |
| `Could not read the statistics: the server answered 401` | バックエンドがキーを求めているのに、`--key`がないか誤っています。 | `--key <api-key>`を指定します。 |
| `Could not read the statistics: the server answered 500` | バックエンドのエラーです。 | バックエンドのログを確認します。 |

## 注意点と制限

- **ルートは1つだけ。** CLIが読み取るのは`/api/stats`だけで、パスを変えるオプションはありません。
- **絞り込みなし。** チャネル別の数値には、`/api/stats?channel=staging`のような絞り込みをバックエンドが受け付ける必要があります。CLIに`--channel`オプションはありません。
- **色。** `NO_COLOR=1`を設定すると色なしで出力します。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
