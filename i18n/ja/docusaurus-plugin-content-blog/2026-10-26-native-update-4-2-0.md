---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Native Update 4.2.0のリリースノート。更新の確認で請求による停止状態がわかるようになり、アプリに表示できるメッセージも返します。"
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0を2026年10月26日にnpmで公開しました。4.2.4までの修正リリースも以下に載せています。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

## [4.2.4] - 2026-11-19

実機で見つけて検証した Android ネイティブコードの修正です。利用側にはストアまたはサイドロード経由の新しいアプリビルドが必要で、OTA バンドルでは届けられません。

### 修正

- **`maxBundleSize` を省略したフラットな `configure({ config })` では Android OTA が始まらない問題。** 任意フィールドの読み取りに、キーがないと例外を投げる org.json の getter を使っていたため、設定に失敗して OTA が無効になっていました。すべての任意フィールドを null 安全に読みます（ISSUE-14）。
- **更新確認の失敗が「更新なし」と解釈される問題。** ネイティブ側で失敗理由を記録し、Web と同様に `checkForUpdate()` が `NETWORK_ERROR` で拒否するようにしました。
- **Android の `applyUpdate()` がダウンロード済みバンドルを見つけられない問題。** `list()` がバンドル一覧を文字列として返していました。再び配列を返すことで、バンドルを適用でき、二重ダウンロードもしません（ISSUE-15）。
- **適用済みバンドル内の `configure()` がロックとして拒否される問題。** 同じ設定の再実行は成功し、変更した設定だけが `reset()` まで拒否されます（ISSUE-16）。
- **コールドスタートのたびに適用済みバンドルが失われる問題。** Capacitor が復元する場所にバンドルのパスを保存します。古いネイティブバイナリに紐付いたバンドルは、ストア更新後に使用対象から外れます（ISSUE-17）。
- **古いバンドルが端末に残り続ける問題。** 正常起動後は有効なバンドル、ロールバック先、より新しい準備済みダウンロードだけを残します。`delete({ keepVersions })` は有効なバンドルとロールバック先を削除しません（ISSUE-18）。
- **アプリ内レビューの結果に型付きの名前** `displayed` と `canRequest` を Android/iOS で追加しました。`shown` と `allowed` は次のマイナーリリース一回分だけ残します（ISSUE-11）。

## [4.2.3] - 2026-11-16

### 変更

- リリース CLI は `commander` 15 を使用します。コマンドとオプションは変わりません。
- Node 26.13.1 LTS 上の Rollup 4.68 でバンドルを再構築し、依存パッケージを最新の安定版に更新しました。API の変更はありません。パッケージと CLI は引き続き Node 24.16 以降が必要です。

## [4.2.2] - 2026-11-04

### 修正

- **すべてのアプリで「Capacitor plugin "App" already registered」と出る問題。** バンドルに `@capacitor/app` と `@capacitor/device` が組み込まれ、アプリ側のコピーと重複登録されていました。すべての `@capacitor/*` を外部依存とし、`@capacitor/app` と `@capacitor/device` を任意の peer 依存として宣言しました。API は変わりません。

### 変更

- CLI を `ora` 10 に更新しました（最低 Node 22 で、このパッケージ自体の要件より低い値です）。依存パッケージは最新の安定版です。

## [4.2.1] - 2026-10-30

### 修正

- **R8 を使う Android リリースビルド。** プラグインが R8 ルールを `consumerProguardFiles` で利用側アプリに提供するため、`minifyEnabled true` のリリースビルドに独自ルールは不要になりました。従来は Google Play services をクラスパスに含まないアプリで、Play Core のレビューライブラリが参照する `com.google.android.gms.common.annotation.NoNullnessRewrite` の `Missing class` エラーが出ていました。アプリ側に追加した `-dontwarn` は削除してください。API は変わりません。

## [4.2.0] - 2026-10-26

### 追加

- **更新確認における請求保留。** ホスト型サービスにアプリの新しいリリースがあっても、開発者アカウントが猶予期間を超えてプラン上限を超過し、配信が停止されている場合、`checkForUpdate()` と `getLatest()` は `held: true`、保留中の `version`/`latestVersion`、`heldMessage` を返します。`available` は `false` のままで、ダウンロードは行われません。アプリは `heldMessage` をユーザーへ表示できます。Web、Android、iOS に対応し、このフィールドを送らないサーバーには影響しません。
