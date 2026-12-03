---
sidebar_position: 4
title: bundle create — WebビルドをOTAバンドルにまとめる
description: native-update bundle createはビルド済みWebディレクトリをバージョン付きZIPにまとめ、SHA-256チェックサム、チャネル、リリースノートなどを含むJSONメタデータを作ります。
keywords: [native-update bundle create, OTAバンドルZIP, Capacitorライブ更新パッケージ, native-update SHA256, OTAバンドルメタデータ]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — WebビルドをOTAバンドルにまとめる

**`native-update bundle create <webDir>`は、ビルド済みWebディレクトリ（`./dist`や`./www`）をバージョン付き`.zip`にまとめ、SHA-256チェックサムを含む`.json`メタデータを同じ場所に作ります。** 各リリースはビルド、バンドル化、署名、アップロードの順に進みます。

このコマンドはローカルファイルだけを処理し、**ネットワーク通信はしません。** アップロードには、ダッシュボード、S3やDrive、CIパイプラインなど、バックエンドに合った方法を使います。

## 書式

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

## 引数

| 引数 | 必須 | 説明 |
|---|---|---|
| `<webDir>` | はい | ビルド済みWebディレクトリのパス。存在するディレクトリで、`index.html`を含む必要があります。プロジェクトのルートは指定できません（下の安全確認を参照）。 |

## オプション

| オプション | 既定値 | 説明 |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | ZIPとJSONメタデータの出力先ディレクトリ。なければ作成します。 |
| `-v, --version <version>` | 近くの`package.json`の`version`。なければ当日の日付`YYYY.MM.DD` | バンドルのバージョン。可能ならSemVer形式を使ってください。 |
| `-c, --channel <channel>` | `production` | リリースチャネル。一般的な値は`production`、`staging`、`beta`、`canary`です。 |
| `-m, --metadata <json>` | `{}` | JSON文字列の追加メタデータ。`version`、`channel`、`created`、`platform`、`checksum`、`size`、`filename`とともに記録します。 |
| `-h, --help` | — | ヘルプを表示して終了します。 |

## 実行例

### 既定のビルドディレクトリをまとめる

```bash
npx native-update bundle create ./www
```

`./update-bundles/bundle-<version>-<epoch>.zip`と`./update-bundles/bundle-<version>-<epoch>.json`を作ります。

### stagingリリースのバージョンとチャネルを指定する

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### `--metadata`でリリースノートを添える

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

指定したキーはバンドルのメタデータに加わります。ただし予約済みの`version`、`channel`、`created`、`platform`、`checksum`、`size`、`filename`はCLIの値で上書きされます。独自のキーだけを指定してください。

### `package.json`からバージョンを取得してCIで作る

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

`--version`を省略すると、CLIはプロジェクトの`package.json`からバージョンを読みます。見つからない場合は`2026.05.11`のような日付を使います。

## バンドルの内容

ZIPには`<webDir>`内の全ファイルがアーカイブのルートから入ります。たとえば`<webDir>/index.html`はZIP内の`index.html`になります。圧縮レベルはgzipの9で、最も強い圧縮と遅い処理速度です。

隣に作られるJSONメタデータには、`--metadata`で指定したキーも含まれます。

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum`はZIPファイルのSHA-256を16進数で表したものです。SDKはダウンロード中の改ざん検出に使い、同じバンドルがすでにディスク上にあれば重複処理を省きます。

## 安全確認：まとめられないディレクトリ

`bundle create`は、次の項目がディレクトリの直下にある場合、ソースや秘密情報をデバイスへ配信しないよう処理を拒否します。

- `node_modules`
- `.git`
- `.env`、`.env.local`、`.env.production`

このエラーが出たら、ビルド成果物ではなくプロジェクトのルートを指定していないか確認してください。`./dist`、`./www`、または実際のビルド出力先を指定します。この確認は意図的なもので、無効化できません。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `<webDir> is not a directory` | パスがファイルを指すか、存在しない | ビルド出力ディレクトリを指定します。 |
| `No index.html found in <webDir>` | ディレクトリの直下に`index.html`がない | ビルドツールがサブフォルダーではなく出力先のルートへ`index.html`を作るよう確認します。 |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | ビルド出力ではなくプロジェクトのルートを指定した | `.`ではなく`./dist`や`./www`を使います。 |
| `Invalid JSON in --metadata: <reason>` | `--metadata`の文字列が正しいJSONではない | キーと文字列を二重引用符で囲み、シェル内の引用符を適切にエスケープします。JSONバリデーターで値を確認してください。 |
| `Failed to create bundle: EACCES …` | 出力先またはWebディレクトリの権限が厳しい | 権限を修正するか、書き込み可能な`--output`を指定します。 |

これらのエラーでは終了コード`1`、成功時は`0`を返します。

## 成功時の表示

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## 注意点

- **ストリーミングSHA-256。** ZIPをNodeの`crypto.createHash`へ流してチェックサムを計算するため、100MBを超えるバンドルでも全体を一度にメモリへ読み込みません。
- **バンドルIDの形式。** `bundle-<version>-<epoch_ms>`です。ミリ秒単位の時刻により、短時間に同じバージョンを作り直しても区別できます。
- **再現性。** 同じソースツリーから`bundle create`を2回実行しても、`created`の時刻と`archiver`の順序が変わるため、チェックサムは**異なります**。作成後のバンドルは変更しないでください。
- **重複排除なし。** CLIは同じバージョンをすでに配信したか確認しません。バックエンド側で`version`と`channel`の重複を拒否してください。ホスト型サービスはそうしています。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
