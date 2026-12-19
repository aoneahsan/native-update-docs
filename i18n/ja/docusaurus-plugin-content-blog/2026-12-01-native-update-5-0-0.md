---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Native Update 5.0.0のリリースノート。ピア依存をCapacitor 9に変更し、AndroidはAGP 9.4.1とコンパイルSDK 37、iOSは16以上を対象にしました。公開APIは変わりません。"
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0を2026年12月1日にnpmで公開しました。5.0.4までの修正リリースも以下に載せています。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

## [5.0.4] - 2026-12-08

### 変更

- `native-update jobs status --wait` と `deploy --wait` は、タイマーで問い合わせる代わりにジョブを待ち受けるようになりました。ホスト型サービスが返すジョブ情報には `live` ブロック（Supabase Realtime、アカウント専用のトピック）が含まれます。CLI は Node 組み込みの WebSocket でそこに参加し、参加したときとシグナルを受け取るたびにジョブを読み直し、これまでどおり 10 分の上限で停止します。サーバーがこのブロックを返さない場合や、マシンがソケットに到達できない場合は、2 秒から始めて 30 秒まで倍々に広げた間隔で読み取ります。
- README と AI 連携ガイドからドキュメントへのリンクは、ドキュメントサイトが配信するアドレスどおり末尾がスラッシュになり、リダイレクトを経由しなくなりました。
- `native-update monitor` はセルフホストのバックエンドの `/api/stats` を一度だけ読み取って終了します。5 秒ごとの再読み込みは行いません。このルートがないサーバーには、ダッシュボードを案内するメッセージが表示されます。
- `example-apps/node-express` のリファレンスサーバーは、`HOST` で別の値を指定しない限り `127.0.0.1` で待ち受けます（以前はログにループバックと表示しながら、すべてのインターフェースで待ち受けていました）。キーは一定時間で比較し、キーがない場合は 401 `MISSING_API_KEY`、別のキーの場合は 401 `API_KEY_INVALID`、`X-Device-ID` がない場合は 400 `MISSING_DEVICE_ID` を返します。更新の提示には `payloadType: web_bundle` が含まれます。拒否されたアップロードや形式の誤ったリクエスト本文には、汎用の `Invalid upload` ではなく、それぞれのステータスとメッセージを返します。ディスク上にないバンドルファイルには 404 を返します。

### 修正

- `native-update backend create express` が生成するサーバーは起動し、プラグインの更新確認に応答するようになりました。5.0.3 までは、生成された `server.js` がこのコマンドで書き出されないファイルを読み込んでいたため、`node server.js` は `ERR_MODULE_NOT_FOUND` で停止し、ルートは架空のデータを返していました。現在は `example-apps/node-express` のリファレンスサーバーを、その `package.json`、`.env.example`、`.gitignore`、README とともに書き出します。2 つのコピーが一致しない場合、`yarn test` は失敗します（ISSUE-33）。

### 削除

- `backend create firebase` と `backend create vercel`：どちらのテンプレートもプラグインの更新確認に応答していませんでした。現在はどちらも終了コード 1 で停止し、`backend create express` またはホスト型サービスを案内します。`--with-monitoring` と `--with-admin` は通知を表示するだけで、何も変更しません。これらは架空の数値を返すルートを追加していました。

- `dist/esm/web.js` とその型ファイル：どこからも読み込まれていなかった、Web 実装の未使用のコピーです。登録されている Web 実装は変わりません。

## [5.0.3] - 2026-12-03

### 修正

- Android アプリは `nativeUpdateNotificationsEnabled=false` を設定すると、通知の実装とそのマニフェスト権限を含めずに、フォアグラウンドでの OTA、アプリ内更新、アプリ内レビューをビルドできます。この構成でバックグラウンド更新を呼ぶと、通知を有効にする必要があると報告します。既定の構成ではバックグラウンド通知を引き続き利用できます。

## [5.0.2] - 2026-12-03

### 修正

- CLI のバンドル作成、ディレクトリのデプロイ、Flutter パッチ作成でストリーミング ZIP ライターを使うようにし、脆弱性のある `archiver` の依存関係を取り除きました。空のディレクトリと Unicode のファイル名を保持し、シンボリックリンクは拒否します。

## [5.0.1] - 2026-12-03

### 修正

- Android がアプリに組み込まれた Capacitor 設定の `plugins.NativeUpdate` を読み込むようにしました。後から `initialize()` を呼ぶと、指定したフィールドを上書きします。ネイティブ設定に必要項目が足りない場合は、JavaScript からの呼び出しを待ちます。
- Play のフレキシブル更新では、ダウンロード後に `appUpdateReady` を通知し、利用者が再起動を選んでアプリが `completeFlexibleUpdate()` を呼んだときだけインストールを完了します。完了処理では Play がダウンロード済みの更新を持つことを確認し、失敗を返します。
- リファレンスで、実際に返るエラーコードと互換性のために予約された 6 つの値を区別しました。ライセンス表記、パッケージ履歴、使用例も公開済みのソースに合わせました。

## [5.0.0] - 2026-12-01

### 変更

- Capacitor 9 の peer 依存を必須とし、現行の公式プラグインに合わせてビルドします。公開 JavaScript API、署名付き OTA 形式、CLI プロトコル、サーバー契約は変わりません。
- Android プラグインを AGP 9.4.1、Gradle 9.8.2、compile SDK 37、min SDK 26 に更新しました。Kotlin は AGP が提供し、AndroidX Core は `androidx.core:core` 1.19.1 を使用します。R8 の利用側ルールは引き続き同梱します。
- iOS プラグインの最低対応バージョンを 16 に上げ、CocoaPods の Capacitor 依存をメジャー 9 に限定しました。
- 同じプラグインを `native-update-capacitor` の 5.0.0 として公開しました。ホストアプリ側の手順は `docs/MIGRATION.md` を参照してください。
