---
sidebar_position: 10
title: CLI — deploy とリモート操作
description: アクセストークンを使って端末や CI からバンドルを配布する deploy、apps、builds、jobs、token コマンドを説明します。
keywords: [native-update deploy, OTA CI 配布, CLI アクセストークン, ビルド昇格, 段階的配信]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` とリモート操作

これらのコマンドは、アクセストークンを使って[公開管理 API](/public-api/overview)に接続します。CI や端末からリリースを配布できます。

ローカルファイルだけを扱い、トークンを必要としない `bundle create` / `bundle sign` とは別の操作です。

## 認証

ダッシュボードの **Access Tokens** でトークンを作成し、環境変数に設定します。

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

`--token` より環境変数を推奨します。フラグに指定するとシェル履歴やプロセス一覧に残り、CI ログに記録されるおそれがあります。

| 設定 | 環境変数 | フラグ | 既定値 |
|---|---|---|---|
| トークン | `NATIVE_UPDATE_TOKEN` | `-t, --token` | —（必須） |
| バックエンド | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

`NATIVE_UPDATE_SERVER` は自前のサーバーを使う場合だけ指定します。

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

**ディレクトリ**を渡すと自動で ZIP にまとめます。事前に作成した `.zip` も渡せます。

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| オプション | 既定値 | 説明 |
|---|---|---|
| `-a, --app <app>` | 必須 | 数値 ID または `app_id`（`550e8400-e29b-41d4-a716-446655440000`）。 |
| `-v, --version <v>` | `./package.json` のバージョン | 厳密なセマンティックバージョン。チャンネルの現在の版より新しい必要があります。 |
| `-c, --channel <c>` | `production` | `production`、`staging`、`development`。 |
| `-n, --notes <text>` | — | リリースノート。 |
| `-r, --rollout <n>` | 100 | 最初の配信割合。 |
| `--min-native <v>` | —（`--ota-tag` 使用時は `android/app/build.gradle` の `versionName`） | 必要なネイティブアプリの最低バージョン。 |
| `--payload-type <type>` | `web_bundle` | `web_bundle`（Capacitor、React Native）、`assets`（ネイティブ Android や Flutter アプリが読むファイル）、`dart_aot`（[`bundle flutter-patch`](./bundle-flutter-patch.md) で作る Flutter のコードパッチ）。 |
| `--runtime-keys <keys>` | 隣接する `.runtime-keys` | `dart_aot` 専用。パッチを実行できるエンジンのハッシュをカンマ区切りで指定します。 |
| `--signature <file>` | 隣接する `.sig` | [`bundle sign`](./bundle-sign.md) で作成した分離署名。指定しなければサーバーに保存されたアプリの鍵で署名します。 |
| `-w, --wait` | 無効 | リリースが公開されるまで待ちます。 |
| `--ota-tag <prefix>` | — | `<version>-<prefix><N>` として公開します。[OTA バージョンタグ](#ota-version-tags)を参照。 |
| `--native-version <v>` | `android/app/build.gradle` の `versionName` | `--ota-tag` で端末が実行中のバイナリの版を指定します。 |
| `--dry-run` | 無効 | バージョン、チャンネル、必要なネイティブ版を表示し、アップロードしません。 |

### OTA バージョンタグ {#ota-version-tags}

`--ota-tag nu` は `package.json` の版に連番を付けます。たとえば `1.16.1-nu1`、同じ版への次の修正では `1.16.1-nu2`、版が進めば `1.16.2-nu1` です。アプリが `NativeUpdate.current()` を表示すれば、実行中のコードが OTA で届いたこと、対応するストアリリースがまだ必要なことを利用者と開発者が確認できます。

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

タグ付きの版は元の版より**低く**並びます（`1.16.1-nu3` < `1.16.1`）。そのためストア版 `1.16.1` が、同じ版に付いた OTA を置き換えます。また、OTA の版は端末の `versionName` より高くなければなりません。`1.16.0` の端末に `1.16.0-nu1` は提供されません。`--version` を省略し、`package.json` の版が端末の版より高くない場合は、その `versionName` の次のパッチ版を使います（ネイティブ `1.3.0` → `1.3.1-nu1`）。明示した `--version` が条件を満たさない場合は拒否されます。必要なネイティブ版は既定でその `versionName` になり、必要なプラグインのない古いバイナリには配布されません。タグ付きアップロードにはサーバーマーカー `2026.11.20.3` 以降が必要です。自分で署名するときは `ota-tag` を使い、`bundle create --version` と `deploy --version` に同じタグを指定してください。

### CI では `--wait` を使う

アップロードはキューに入るため、`--wait` を省くとバンドルが**受理**された時点でコマンドが終了します。その後に処理が失敗しても CI が成功と見なすおそれがあります。`--wait` を指定するとジョブを待ち受け、処理が失敗した場合は終了コード **1** を返します。

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

トークンの権限と操作できるアプリを確認します。404 が返る場合はまず実行してください。

```bash
npx native-update token info
```

```
E2E CLI token
  Server:      https://nativeupdatebe.aoneahsan.com
  Permissions: manage
  Expires:     never

Apps this token can manage:
  ID  APP ID            NAME
  12  550e8400-e29b-41d4-a716-446655440000   Example
```

## `apps list`

```bash
npx native-update apps list
```

トークンの対象に指定されたアプリだけを一覧表示します。

## `builds`

```bash
# List (filterable)
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promote between channels (zero-copy)
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Ramp a rollout
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Stop a bad release, or bring it back
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Delete — needs a token with builds.delete, and --yes
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

`delete` は永久的な削除なので、`--yes` がなければ拒否されます。

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

アップロードジョブを表示します。`--wait` を指定すると完了まで待ち、失敗時には終了コード 1 を返します。`--wait` なしで `deploy` したジョブの確認にも使えます。

## 終了コード

| コード | 意味 |
|---|---|
| 0 | 成功。 |
| 1 | API がエラーを返した、ジョブが失敗した、または入力が拒否された。 |

エラーには API の `code` と `message` が表示されます。

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

`404 APP_NOT_FOUND` は、アプリが存在しない場合だけでなく、トークンの対象にそのアプリが含まれない場合にも返ります。`token info` で確認してください。
