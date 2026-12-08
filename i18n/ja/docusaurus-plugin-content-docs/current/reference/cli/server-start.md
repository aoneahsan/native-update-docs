---
sidebar_position: 7
title: server start — ローカル開発用の更新サーバーを起動する
description: native-update server startは、生成済みバンドルのメタデータとファイルを確認するためのローカルExpressサーバーを起動します。v5デバイスの更新確認契約は実装していません。
keywords: [native-update server start, ローカルOTA開発サーバー, Capacitor更新テストサーバー, native-update Express開発]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — ローカル開発用の更新サーバーを起動する

**`native-update server start`は、生成済みバンドルとメタデータを確認するための小さなExpressサーバーを動かします。** `/api/latest`と`/bundles/<filename>`はCLIからの確認用エンドポイントです。v5 SDKは`/v1/updates/check`を呼び、アプリAPIキーを要求し、ネイティブのダウンロードにはHTTPSを必須とします。そのため、このサーバーをデバイスの更新処理の`serverUrl`には使えません。

これは**開発用ツール**です。認証、レート制限、永続化、段階的配信はありません。ローカルでの確認以外には、ホスト型サービスか実際の本番サーバーを使ってください。

## 書式

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## オプション

| オプション | 既定値 | 説明 |
|---|---|---|
| `-p, --port <port>` | `3000` | 待ち受けるポート。他のサービスと重ならないようにします。 |
| `-d, --dir <dir>` | `./update-bundles` | バンドルZIPとJSONメタデータのディレクトリ。`bundle create`の既定の出力先です。 |
| `--cors` | `true` | 制限のないCORS（`Access-Control-Allow-Origin: *`）を有効にします。既定で有効です。無効にするには`--no-cors`を指定します。 |
| `-h, --help` | — | ヘルプを表示して終了します。 |

## 実行例

### 既定：ポート3000、`./update-bundles`を配信

```bash
npx native-update server start
```

次のように表示されます。

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### ポートとバンドルディレクトリを指定する

```bash
npx native-update server start --port 8765 --dir ./releases
```

### ローカルでバンドルを確認する

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## エンドポイント

| メソッド | パス | 説明 |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | 指定チャネルの最新バンドルのメタデータを返します。`channel`の既定値は`production`です。同じホストの`/bundles/<filename>`を指す`downloadUrl`を加えます。対象がなければ**404**です。 |
| `GET` | `/api/bundles` | バンドルディレクトリ内の`.zip`ファイルを`{ "bundles": ["bundle-…zip", "bundle-…zip"] }`として返します。 |
| `GET` | `/bundles/<filename>` | `express.static`でバンドルZIPを配信します。署名検証も認証もありません。 |
| `GET` | `/health` | `{ "status": "ok", "server": "native-update-dev" }`を返します。 |

### `/api/latest`の応答形式

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

形式は`bundle create`のJSONメタデータと同じで、`downloadUrl`だけが要求時に追加されます。

## デバイスの更新テスト

[v5のAPI契約](/backend/api-contract)を実装し、HTTPSと署名済みバンドルのメタデータを提供するホスト型サービスまたは独自サーバーを使ってください。このローカル確認用サーバーは契約を満たしません。また、モバイルデバイスの`localhost`から開発マシンには接続できません。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | ポート3000が使用中 | `--port <free port>`を指定するか、競合するサービスを止めます。 |
| `Error: ENOENT, no such file or directory '<dir>'`（最初のリクエスト時） | `--dir`が存在しない | 先に`bundle create`を実行するか、正しい出力先を指定します。 |
| `404 {"error":"No bundles found"}` | `--dir`内に指定チャネルのJSONメタデータがない | SDKのチャネルに合う`--channel <channel>`でバンドルを作ります。 |

## 開発サーバーが行わないこと

- **署名検証なし。** ディレクトリ内のZIPをそのまま配信します。デバイスの更新に必要な署名済みv5確認レスポンスは提供しません。
- **認証なし。** ネットワーク上の誰でも`http://<your-ip>:3000`にアクセスできます。信頼できるLAN以外に公開しないでください。
- **レート制限なし。** 大量のリクエストに弱い構成です。
- **段階的配信なし。** チャネル内の最新バンドルを常に返します。段階的配信にはホスト型サービスを使います。
- **分析なし。** ダウンロード統計が必要なら、実際のバックエンドに対して[`monitor`](./monitor.md)を使います。
- **HTTPSなし。** 平文HTTPです。TLSプロキシだけを追加しても、欠けているv5更新確認エンドポイントは用意されません。
- **ディスク上のファイル以外に永続化なし。** 再起動してもファイルは消えず、バンドルディレクトリを削除すればすべて消えます。

## サーバーを止める

`Ctrl+C`を押すと停止します。このコマンドにはCLI独自のシグナルハンドラーがないため、Nodeの既定の動作でプロセスが終了し、ポートが解放されます。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
