---
title: 変更履歴
description: native-update プラグインのリリース履歴。
sidebar_position: 10
mdx:
  format: md
---


このファイルには、プロジェクトの主な変更を記録しています。

形式は [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) に基づき、バージョンは [セマンティックバージョニング](https://semver.org/spec/v2.0.0.html)に従います。

「開発時の草案」と記した項目は npm に公開されていません。公開済みリリースの日付は npm レジストリに従い、1.0.6、1.0.7、1.4.0 の日付も修正しました。

## [未公開]

- デスクトップアプリとブラウザー拡張機能に専用のパッケージ [`native-update-client`](https://www.npmjs.com/package/native-update-client) ができました（最初のリリースは 1.0.0、2026-12-31）。`native-update/update-floor` はそのままです。

## [5.3.0] - 2026-12-31

### 追加

- **最低バージョンの状態に `opensLeft` を追加**。ブロックされるまでにアプリをあと何回開けるかを示し、そのまま表示できます。ブロックしない observe モードと拡張機能では `null` です。`startsLeft` は変わりません。最後の 1 回がブロックされる起動なので、そのまま表示していたアプリは 1 回多く案内していました。
- **`extensionUpdateNow` と `tauriUpdateNow` の 3 番目の引数に、自分のストアページやダウンロードページを渡せます**。サーバーにストアのリンクがないときに開きます。
- **`native-update floor check-policy [folder]`** は、ビルド済みアプリの Content-Security-Policy タグが、最低バージョンの確認でサーバーに接続することを許可しているかを調べます。

### 修正

- サーバーにストアのリンクがないと、拡張機能の Update Now は何も起こらず、block モードでは利用者が先に進めなくなるおそれがありました。拡張機能のページを 3 番目の引数に渡してください。

## [5.2.5] - 2026-12-25

### 変更

- **Native Update が独自ドメインになりました**。ダッシュボードは `nativeupdate.com`、ドキュメントは `docs.nativeupdate.com`、API は `https://api.nativeupdate.com/api` です。CLI は既定で新しい API アドレスを使います。
- すでに配布済みのアプリは何もする必要がありません。以前の API アドレス `nativeupdatebe.aoneahsan.com` は、今もすべての呼び出しに応答します。次のリリースで `serverUrl` を新しいアドレスにしてください。
- CLI に以前のアドレスを指定すると、新しいアドレスを示す 1 行を stderr に出力します。stdout の出力は同じです。

## [5.2.4] - 2026-12-22

### 変更

- 内部の変更のみです。大きなソースファイルを小さなファイルに分割しました。公開 API、イベント、エラーコード、ネイティブの動作は変わりません。
- Android：AndroidX Core 1.20.0、WorkManager 2.12.0、OkHttp 5.5.1、Gson 2.15.0 に更新しました。アプリ側で SDK や Gradle のバージョンを上げる必要はありません。

## [5.2.3] - 2026-12-22

### 追加

- **すぐに動かせるサンプルプロジェクト。** Capacitor アプリと、そのアップデートを配信する Express サーバーを [native-update-examples](https://github.com/aoneahsan/native-update-examples) で公開しました。npm のリポジトリリンクもここを開きます。
- README のライセンスの項に、無料プランの内容を記載しました。すべての機能、30 個のアプリ、月間アクティブユーザー 5,000 人です。

### 変更

- ビルドを Rollup 5 に移行しました。パッケージのエントリーポイントと API は 5.2.2 と同じです。

## [5.2.2] - 2026-12-22

### 修正

- **Web：初回アクセス時に `checkForUpdate()` が例外を投げなくなりました。** まだ何もインストールされていないブラウザーにも、エラーではなく結果が返ります。
- **プラグインが拒否したダウンロード URL は、拒否として報告されます。** ネットワーク障害ではなく、専用のエラーコードが付きます。
- **Swift Package Manager で再びインストールできます。** 5.2.0 と 5.2.1 の `Package.swift` はサンプルアプリのフォルダーを指していましたが、プラグインを指すように戻しました。

### 追加

- **`native-update deploy --platform android|ios|all`。** 1 つの Native Update アプリに、プラットフォームごとのバンドルを置けるようになりました。React Native の Hermes バンドルに必要な機能です。既定値は `all` のままです。

### セキュリティ

- プラグインを支えるサービスに、2026-12-20 に一連の修正を入れました。トンネル化された IPv6 の Webhook アドレスは拒否され、アカウントの削除とキーストアのダウンロードには直近のログインが必要になり、ほかのアカウントからどのアプリ ID が存在するかを知ることはできなくなりました。アプリ側の変更は不要です。

## [5.2.1] - 2026-12-19

### 修正

- **iOS：システムがアプリを再起動した後も、バックグラウンド確認が動作します。** 設定、サーバー URL、キーを端末に保存するため、先に Web コードを実行しなくても確認できます。AppDelegate に `NativeUpdateBackgroundTask.register()` を追加してください。
- **iOS と Android：ロールバックしたリリースは、その端末に再び提供されません。** 修正したビルドは通常どおり提供されます。
- **iOS：バックグラウンドモードは `fetch` です。** 以前のガイドには、Apple に存在しないモードが記載されていました。`Info.plist` を確認してください。

## [5.2.0] - 2026-12-18

### 追加

- **iOS のライブアップデートを作り直し、動作を確認しました。** 確認には iPhone 17 シミュレーター（iOS 26）を使用しました。Android と同じルールに従います。署名付きバンドルは適用後、コールドスタートをまたいで維持されます。有効なバンドルは最初のページの読み込み前に配信されるため、内蔵ファイルが一瞬表示されることはありません。確認されないコールドスタートが 2 回続くとロールバックし、整合性の検証に失敗した場合はただちにロールバックします。App Store の新しいビルドは古いバンドルを無効にし、`notifyAppReady()` は有効なバンドルとそのロールバック先以外をすべて削除します。バンドルの保存先は Application Support に移り、バックアップの対象外になりました。5.1.0 以前のバンドルは初回起動時に移行されます。
- **Swift Package Manager。** パッケージに `Package.swift` が含まれ、Capacitor 9 の `npx cap add ios` はこれを使用します。CocoaPods（`NativeUpdate.podspec`）も引き続き利用できます。
- **プライバシーマニフェスト。** iOS プラグインは、App Store Connect の要件に従い、UserDefaults とファイルのタイムスタンプの使用を宣言します（`PrivacyInfo.xcprivacy`）。
- **ネイティブ iOS SDK。** `NativeUpdateSDK` 1.4.0 は、専用の公開リポジトリ（[aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)）から公開される Swift パッケージです。署名付きのアセット更新、差分パッチ、最低バージョンをネイティブの Swift アプリで利用できます（`sdk/ios/README.md`）。React Native（`native-update-react-native` 1.4.0）も、同じ Swift コアで iOS に対応しました。

### 変更

- iOS で更新の適用後に同じ設定で `configure()` を呼び出すと、Android と同様に、拒否されずに成功します。そのため、新しいバンドルの起動コードが実行されます。異なる設定は、`reset()` を呼び出すまで引き続き拒否されます。
- iOS の `requestReview()` は `AppStore.requestReview(in:)` を使用し、Android と同じキーの `shown`/`displayed` と `allowed`/`canRequest` を返します。
- iOS の `getAppUpdateInfo()` は、端末の地域のストアにアプリが掲載されていない場合、失敗せずに `updateAvailable: false` を返します。`openAppStore()` は数字の App Store ID だけを受け付け、`apps.apple.com` を直接開きます。
- iOS のバックグラウンド確認は、アプリの `Info.plist` でタスク ID が許可されている場合にだけ登録されます。項目がなくても、起動時にアプリがクラッシュすることはなくなりました。

### 修正

- iOS のエラーが、正しい `code` と `message` で JavaScript に届くようになりました。以前は、App Store の更新に関する呼び出しで両者が入れ替わっていました。
- iOS の `getLatest()` は、サーバーに接続できない場合、Android と同様に `NETWORK_ERROR` で拒否されます（ISSUE-14）。

## [5.1.0] - 2026-12-14

### 追加

- 最低バージョン（更新フローの第 3 層）：アプリの各プラットフォームが受け入れる最も古いバージョンです。サーバー上で、アプリとプラットフォーム（Android、iOS、デスクトップ、拡張機能）ごとに設定します。`checkUpdateFloor({ trigger })` は、コールドスタートのたびに最初の描画の後と、アプリに戻ったときにこれを読み取ります。読み取るのはオンラインのときだけで、タイマーは使いません。最低バージョンを下回ると、プラグインは Play の即時アプリ内更新（Android）と、通常の検証済みの経路による OTA の確認と適用を実行します。初回は最大 10 分待ち、その後、残りの起動回数とともに `notice` を報告します。更新が必須になると、`observe` モードではお知らせを表示し続け、`block` モードでは `block` を報告します。アプリはこれを、「今すぐ更新」だけを操作できる全画面で表示します。Web アプリには常に `allow` が返ります。
- `getUpdateFloorStatus()`、`dismissUpdateFloorNotice()`、`updateFloorNow()`、`resetUpdateFloor()` と、`updateFloorChanged` イベント。`updateFloorNow()` はアプリのストアページを開きます（リンクが Play または App Store のものであれば、そのストアアプリで開きます）。
- 更新が必須になると、端末はレポートを 1 回送信します。内容は、直近 50 回の自己更新の試行とその結果コードおよび所要時間、プラグイン、OS、端末のモデル、ネットワークの種類、インストール済みのバージョンと最低バージョン、ランダムなインストール ID です。更新後は、復帰の通知を 1 回送信します。どちらにも個人データは含まれません。
- `native-update/update-floor`：Capacitor を使わない同じクライアントです。Tauri のウィンドウやブラウザー拡張機能で使用でき、`extensionUpdateNow`、`extensionUpdateStep`、`tauriUpdateNow`、`tauriUpdateStep` が付属します（拡張機能では起動回数の代わりに日数を数え、既定は 7 日です）。純粋関数 `decideFloor()` も、ほかの実行環境向けにエクスポートされます。
- `native-update floor get <app>` と `native-update floor set <app> --platform <platform>` は、管理 API を通じてアプリの最低バージョンを読み取り、変更します。省略した設定は元の値のままです。新しい最低バージョンには、推奨のバージョンコードが設定されます。
- 最低バージョンには、`/v1/update-floor` を提供するバックエンドのリリースが必要です。古いサーバーでは、どの確認にも `allow` が返るため、最低バージョンを設定するまでアプリの動作は変わりません。

### 非推奨

- native-update 4.x（Capacitor 8）に提供されるのは、2027年2月14日までのセキュリティ修正だけです。それ以降のリリースはありません。Capacitor 9 と native-update 5 をご利用ください。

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

## [4.4.7] - 2026-12-04

### 修正

- Capacitor 8 プラグインのピア依存関係が 8.x 系に固定されました。4.4.x の CLI を npm で新規インストールしても、Capacitor 9 のプラグインが選ばれてコマンドの起動前に失敗することはなくなりました（ISSUE-31）。

## [4.4.6] - 2026-11-21

### 変更

- README に「Available on」表を追加し、Native Update の公開先（npm、Web サイトとダッシュボード、ドキュメント）と入手ページへのリンクを示しました。AI 統合ガイドのリンクも揃えています。コードの変更はありません。`SDK_VERSION` はパッケージとともに 4.4.6 へ更新しました。

## [4.4.5] - 2026-11-20

### 追加
- `set()` で `applyOn: 'next-start'` を指定できるようになりました。バンドルは準備され、次回のコールドスタートで読み込まれるため、作業中の画面が再読み込みで中断されません。同じプロセスの `notifyAppReady()` は、まだ実行されていない準備済みバンドルを確認しません。そのバンドルの初回起動で確認し、未確認の起動が二回続けば引き続きロールバックします。既定値は `'now'` のままです。Android の Growthify で実証しました（2026-11-20: 一回目の起動で再読み込みせず準備し、二回目の起動で実行・確認）。
- iOS では `next-start` により実行中の WebView はそのままです。コールドスタート時に適用済みバンドルを復元する動作は未解決で、Mac で検証予定です。

## [4.4.4] - 2026-11-20

### 修正

- **`deploy --ota-tag` と `ota-tag` が正しい `versionName` を読むよう修正**しました（ISSUE-20）。従来の CLI は `android/app/build.gradle` 内で最初に見つかった `versionName "…"` を採用していたため、コメント（ClearHire の履歴メモにある `versionName "1.12.0"` など）やエラーメッセージ中の文字列によって、誤った `--min-native` とタグバージョンが設定されました。現在はコメント外の行頭にある `versionName` 文だけを読み、`versionName appVersionName` から `appVersionName = "3.30.0"` を追跡し、単純な `x.y.z` 形式だけを受け付けます。

## [4.4.3] - 2026-11-20

### 変更

- **Android のデルタ再構築をログに記録**します。完全ダウンロードではなく `NUDELTA/1` パッチを受け取った場合、`NativeUpdate: Built <bundle> from a <n>-byte patch` と出力します。稼働中のサーバーと実機で、326 KB のバンドルに対する 33 KB と 77 KB のパッチを確認しました。この行がなければ完全ダウンロードを使っています。
- React Capacitor の例が `configure()` の後で `notifyAppReady()` を呼ぶようになりました。これがなければすべてのバンドルが二回の起動後にロールバックしていました。

## [4.4.2] - 2026-11-20

### 変更

- **`deploy --ota-tag` と `ota-tag` がタグのバージョンを自動で選択**します。`package.json` のバージョンがネイティブの `versionName`（`android/app/build.gradle` または `--native-version`）を超えていない場合、その `versionName` の次のパッチにタグを付けます。たとえば Web 版が 1.1.11、バイナリが 1.3.0 のアプリは、次のストア版にも必要な `1.3.1-nu1` を公開します。4.4.1 では拒否していました。明示的な `--version` がネイティブ版を超えていない場合は引き続き拒否します。

### サーバー（マーカー `2026.11.20.3`）

- アップロードで OTA タグ（`1.16.1-nu2`、最大 50 文字）を受け付けます。このマーカー以前は 4.4.1 の `--ota-tag` アップロードに 422 を返していました。チャネルの最新バージョンは `version_compare` で選ぶため、ストア版は自身のタグより上に位置します。ダッシュボードのアップロードフォームもタグに対応しました。

## [4.4.1] - 2026-11-20

OTA バージョンタグを追加しました。Web の修正を `<version>-nu<N>`（例: `1.16.1-nu2`）として配信でき、実行中のビルドが OTA 由来で、ストア版への反映がまだ必要なことをアプリで示せます。

### 追加

- **CLI `deploy --ota-tag nu`** は `<package.json version>-nu<N>` として公開します。N は同じバージョンでそのチャネルに既にある OTA ビルド数から決まり、バージョンが変わると 1 に戻ります。`--min-native` の既定値は `android/app/build.gradle` の `versionName` になり、Web コードが使うプラグインを持たない古いバイナリへバンドルを配信しません。指定バージョンが `versionName` より上でなければ、パッチ版を上げるよう案内して拒否します。`1.16.0` の端末に `1.16.0-nu1` を配信しないのは、タグが元のバージョンより低く並ぶためです。
- **CLI `deploy --dry-run`** はバージョン、チャネル、最小ネイティブバージョンを表示し、アップロードしません。
- **CLI `ota-tag`** は次のタグだけを表示します。ローカル署名したバンドルの `bundle create` に同じバージョンを記録するスクリプト向けです。
- **`compareVersions`** を公開しました。アプリ側でバージョンを比較する際にプラグインと同じ順序を使えます。

### 修正

- **すべての環境でバージョンの順序を統一**しました（`src/core/version-order.ts`、Android の `VersionOrder.kt`）。JavaScript はプレリリースタグを文字列として比較していたため、`1.16.1-nu10` が `1.16.1-nu9` より低く並び、十番目の OTA ビルドを `checkForUpdate()` が「更新なし」と判断することがありました。一部のヘルパーは `1.16.1-nu1` をドットで分割して `1-nu1` を 0 と解釈していました。Android はタグを無視し、コールドスタート後に切り替えを待つ `-nu2` が実行中の `-nu1` より「新しくない」として削除されることがありました。サーバーの PHP `version_compare` は既に正しい順序だったため変更ありません。

## [4.4.0] - 2026-11-20

Flutter アプリ向けの Dart コード更新です。Capacitor プラグイン自体は変わりません。このリリースには Flutter SDK 1.1.0（pub.dev の `native_update`）向けの CLI とプロトコルが含まれます。

### 追加

- **CLI `bundle flutter-patch <release.apk>`** はリリース APK を Dart コードパッチ（`lib/<abi>/libapp.so`）に変換し、対応するエンジン情報を隣の `.runtime-keys` に書きます。値は APK 内の `libflutter.so` の SHA-256 です。
- **CLI `deploy --payload-type dart_aot`** でそのパッチをアップロードします。`--runtime-keys` はエンジン一覧を上書きし、既定では隣の `.runtime-keys` を読みます。

### サーバー（マーカー `2026.11.20.1`）

- ビルドの種類に `dart_aot` が加わりました。コード更新を要求し、ビルドが対応するエンジンを実行している Flutter アプリにだけ提供します。エンジンが異なれば `RUNTIME_MISMATCH` を返し、他の SDK には提供しません。

### 実機と稼働中サーバーでの確認

- パッチは次のコールドスタートで読み込まれます。起動確認のないパッチは二回の起動後にロールバックし、再び提供されません（`ROLLED_BACK`）。誤ったエンジンキーと偽造署名はどちらも拒否されます。バージョン情報を変えない新しい APK のインストールでも、パッチは使用対象から外れます。

## [4.3.0] - 2026-11-19

更新プロトコルが要求元の SDK を識別します。同じライセンスとバックエンドを共有するネイティブ Android、Flutter、React Native SDK の基盤です（`docs/protocol/CLIENT-PROTOCOL.md`）。

### 追加

- **すべての更新確認で `X-Client-Sdk: capacitor` と `X-Sdk-Version` を送信**します（Web、Android、iOS）。サーバーはこの情報を使い、プラグインが実行できるビルドだけを提供します。
- 更新確認レスポンスに **`payloadType`** を追加しました。Capacitor アプリには `web_bundle` のみが提供されます。
- **CLI `deploy --payload-type <web_bundle|assets>`**（既定は `web_bundle`）と、管理 API アップロードの対応する `payload_type` フィールドを追加しました（OpenAPI 1.2.0）。

### サーバー

- ビルドに `payload_type` を記録します。`assets` ビルドは Capacitor や React Native クライアントには提供せず、Web バンドルはネイティブ Android、Flutter、iOS SDK に提供しません（`PAYLOAD_NOT_SUPPORTED`）。ヘッダー導入前のクライアントは Capacitor として扱うため、既存アプリは引き続き Web バンドルを受け取れます。
- 端末の記録に、報告された SDK とそのバージョンを保存します。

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

## [4.1.2] - 2026-10-26

### 変更

- **ライセンス。** このバージョンから Native Update License（`LICENSE` を参照）で公開します。Native Update アカウント、または記載された更新契約を実装した独自サーバーとともに、作成したアプリへ無料でインストール・使用できますが、パッケージ単体の再配布はできません。4.1.2 より前のバージョンは公開時の MIT ライセンスのままです。Native Update はホスト型サービスであり、オープンソースプロジェクトではありません。
- README と AI 統合ガイドから、セルフホスト可能な Laravel バックエンドの説明を削除しました。サポートするバックエンドはホスト型サービスか、契約を実装した独自サーバーの二つです。コードや API は変わりません。

## [4.1.1] - 2026-10-21

### 変更

- 公開プラグイン API を変えずに、対応する Capacitor 8、CLI、ビルド、lint、テストの依存パッケージを更新しました。TypeScript は全製品で使用する安全な 6.0 系を維持します。
- 同梱 CLI の Chalk と Express を更新し、候補 tarball から ESM と CommonJS の入口、およびインストール済み CLI のヘルプ表示を確認しました。

## [4.1.0] - 2026-09-05

### 修正

- **ローカルで署名したバンドルを実際にアップロード可能にしました（ISSUE-08）。** `builds.signature` は存在し、モデルと `/v1/updates/check` も値を扱っていましたが、アップロード時には署名を受け付けず、どちらの保存経路も入力から設定していませんでした。そのため `native-update bundle sign` が分離 `.sig` を作ってもサーバーへ渡せず、すべてのビルドが `signature: null` になり、`requireSignature: true` のアプリは端末上でダウンロードを拒否していました。現在はダッシュボードと公開 API の両方の `POST /apps/{app}/builds` が任意の `signature` を受け取り、保存して更新確認で返します。

### 追加

- `native-update deploy --signature <file>` と、`bundle sign` が作る隣接 `.sig` の**自動検出**を追加しました。記載されたローカル署名の流れが新しいフラグを覚えなくても最後まで動きます。
- `bundle sign` は `.sig` に `bundleSha256` を記録します。`deploy` は、送信するバンドルと署名のチェックサムが一致しなければアップロードを**拒否**します。サーバーには検証用の公開鍵がなく不一致を検知できないため、この保護がなければ古い `.sig` によって全端末が拒否するリリースが公開されます。

### 補足

- 呼び出し元が指定した署名は**サーバー側の署名より優先**し、黙って置き換えられることはありません。利用側のバンドルをサーバー鍵で署名すると、サーバーでは正常に見えても端末で失敗するリリースになるためです。
- サーバーは呼び出し元の公開鍵を持たないため、指定された署名を意図的に**検証しません**。端末がバイナリに組み込まれた鍵で検証し、不正なら拒否します。

## [4.0.2] - 2026-08-06

### 修正

- 更新確認で、端末の現行バンドルと同じか古いセマンティックバージョンの有効バンドルを提供しないようにしました。公開 TypeScript ヘルパーも多層防御として同じ規則を適用します。
- Android の既定 Web アセットが動作中は、`current()` がバイナリの `versionName` を返します。新しくストアからインストールしたビルドを `1.0.0` と誤認してダウングレードするのを防ぎます。

### バックエンドのデプロイが必要

- 更新確認のダウングレード防止処理をデプロイし、`/api/version` が `2026.08.06.2` を返すことを確認してください。

## [4.0.1] - 2026-08-05

### 修正

- ネストした Yarn のインストール状態を公開 tarball から除外し、正規化した `bin` とリポジトリのメタデータを明示しました。実行時コードは 4.0.0 から変わりません。

## [4.0.0] - 2026-08-05

### 追加

- **実際のデルタ配信。** 正式なバックエンドは、互換性のある直近三つの有効ビルドから決定的な `NUDELTA/1` のコピー・リテラルパッチを生成し、完全な対象アーカイブの 85% 未満のパッチだけを保存して更新確認で案内します。Web、Android、iOS はパッチと元データのチェックサム、操作範囲、対象サイズ、完成後のチェックサムを検証し、失敗時は署名付きの完全バンドルに切り替えます。
- プラグイン、Web サイト、Laravel バックエンド、Android、iOS、CLI、例、依存監査、公開成果物の確認、ソースマップ禁止の GitHub Actions ゲートを追加しました。
- TypeScript のデルタテスト、Laravel の再構築・署名付きダウンロードテストを追加しました。バックエンドは 426 件のテスト（1,253 アサーション）、Android プラグインは 83 件が通過しています。

### 変更

- Capacitor 8、Node.js 24.16 以降、Java 21、Android API 26 以降、Android compile/target SDK 36、Gradle 8.14.5 を必須とし、モノレポ各単位の依存パッケージを対応版へ更新しました。
- 通信形式とすべての検証処理を、バックエンドの署名処理と同じ `RSA-SHA256`（SHA-256 を使う RSASSA-PKCS1-v1_5）に統一しました。誤った RSA-PSS/ECDSA へのフォールバック説明を削除しました。
- 初期化後の設定は変更できません。`setUpdateUrl()` は非推奨の無処理メソッドのままです。ロックされた設定の変更には `reset()` の後に `initialize()` または `configure()` を再実行する必要があります。
- Android の機密設定には、廃止された EncryptedSharedPreferences に代えて、エクスポートできない Android Keystore の AES-256-GCM 鍵を使用します。iOS Keychain の項目は端末内に限定します。
- API キーやアクセストークンの再表示エンドポイントは POST のみとし、レート制限、監査、no-store ヘッダーを適用します。キーストアの置換時は ZIP 構造を検証し、古い非公開オブジェクトを削除する前に新しいものをアップロードします。

### 修正

- ネイティブブリッジの戻り値・引数の形式ずれ、欠落していた iOS ブリッジメソッド、初期化呼び出しの二重解決、動作しないバックグラウンドヘルパー、偽のワーカーレスポンス、ダウンロード中断の追跡、起動時の署名付き ZIP 削除、HTTPS・ホスト・パス検査の不整合を修正しました。
- PayPal のサブスクリプションプラン変更に、提供元がサポートする revise 操作を使います。
- 公開している例とマーケティング文面を、実際のパッケージ名、v4 の設定形式、署名付きマニフェストのフィールド、デルタ対応ダウンロードヘルパー、Capacitor 8 API に合わせました。

### バックエンドのデプロイが必要

- `2026_08_05_000001_create_delta_patches_table.php` を適用し、Laravel のキャッシュを再構築します。OPcache のために必要なら PHP-FPM を再起動し、`/api/version` が `2026.08.05.1` を返すことを確認してください。

## [3.4.2] - 2026-07-25

### 修正

- 🔴 **すべての利用側アプリで Android リリースビルドに失敗する問題。** `android/build.gradle` が `getDefaultProguardFile('proguard-android.txt')` を呼んでいましたが、現在の Android Gradle Plugin は、このファイルに `-dontoptimize` が含まれるため拒否します。呼び出しは**設定時**に評価され、利用側の `./gradlew :app:processReleaseManifest` と `bundleRelease` は `:native-update` の評価中に、**`minifyEnabled false` でも**失敗していました。他の Capacitor プラグインと同じ `proguard-android-optimize.txt` を使用します。この問題用にローカルの Yarn `patch:` を適用している場合は削除できます。

### 変更

- **README を標準のパッケージ形式に書き直し**、`Readme.md` を `README.md` に改名しました。旧版は 24 節に見出しアンカーがなく、目次もなく、内部監査用の `## Current State` があり、npm 上でリポジトリ外に表示されると無効になる相対リンク（`./LICENSE`、`./CONTRIBUTING.md`、`./docs/deployment/…`）を含んでいました。制限事項、変更履歴、キーワードの節を追加し、リンクをすべて絶対 URL にして確認しました。
- `funding` を追加し、`description` を README の一行の説明に合わせて短くしました。
- **`.npmignore` を削除**しました。優先される `files` 許可リストと共存し、`files` が明示的に含める `CHANGELOG.md` を除外対象にしていました。削除前に、どちらの状態でも同じ 136 ファイルがパックされることを確認しました。

## [3.4.1] - 2026-07-25

### 修正

- 🔴 **`require('native-update')` が空のオブジェクトを返す問題。** CommonJS の利用側はエラーもなく `{}` を受け取りましたが、ESM では 28 個の export が得られました。`package.json` の `"type": "module"` により Node は**すべての `.js` を ESM** と扱い、CommonJS 成果物が `dist/plugin.cjs.js` だったため、実際には CommonJS の出力（`exports.X = …`）が ESM として読み込まれていました。成果物を `dist/plugin.cjs` とし、`type` に関係なく CommonJS と認識されるようにしました。`main` と `exports["."].require` も更新しました。同じバイト列を同じディレクトリで異なる拡張子にした検証では、`.cjs` が 28 export、`.cjs.js` が 0 でした。`dist/plugin.esm.js` は ESM のままです。
- **`repository` が Git リモートではなくドキュメントサイトを指していた問題。** `npm repo` とレジストリの Repository リンクがソースに到達しませんでした。明示的な `"type": "git"` と `git+https://github.com/aoneahsan/native-update.git` に変更しました。
- **`cli/CLAUDE.md` と `cli/AGENTS.md` が tarball に含まれる問題。** 内部向けのエージェント指示ファイルが `files` の `"cli/"` によって公開物へ入っていました。`!**/CLAUDE.md` と `!**/AGENTS.md` で除外し、実際の成果物を残したまま 138 ファイルから 136 ファイルになりました。

ESM の利用側で実行時の動作に変更はありません。

## [3.4.0] - 2026-07-23

### 追加
- **公開管理 API でアプリのライフサイクル全体を操作可能にしました。** `/api/public/v1` でビルドに加え、**アプリ**の作成・編集・削除、**API キー**の一覧・作成・更新・再表示・制限・失効・廃止・削除（シークレットの表示は作成・更新・再表示時のみ）、**署名鍵**の公開鍵とフィンガープリントの表示・作成・更新（秘密鍵はサーバーから出ません）、非公開の**キーストアバックアップ**の保存を扱います。バックアップは 10 MB 以下の `.zip` をアップロード・ダウンロードでき、API 経由のストリーミングだけで返され、公開 URL はありません。CI やエージェントはダッシュボードなしでアプリを一から運用できます。機械可読仕様は <https://docs.nativeupdate.com/openapi/public-api.json>（v1.1.0）、フロントマターを除いた Markdown は `/raw/manifest.json` で索引化した `/raw/*.md` にあります。
- **`all_apps` トークンの範囲。** アクセストークンは固定の選択リストだけでなく、現在および将来作成する**所有アプリすべて**を対象にできます。特定アプリに限定されたトークンでアプリを作ると、その新しいアプリが自動で対象に加わります。`GET /token` は `all_apps` を返します。
- **任意で付ける削除権限を二つ追加。** `builds.delete` に加えて `apps.delete` と `keys.delete` を付与できます。後者二つは既定では無効です。必要な権限なしでアプリやキーを削除すると `403 TOKEN_PERMISSION_DENIED` を返します。アクセストークン自体の管理は**ダッシュボード専用**で、API から作成・更新・削除できません。
- **ビルド制御:** アップロードと編集時の `mandatory` フラグ、アップロードジョブの完了前に `active` を強制できない `BUILD_NOT_READY` ガード、割合（`0` で新規配信停止）に加えて `enabled` によるロールアウトの一時停止・再開を追加しました。
- **CLI コマンド** `apps create|show|update|delete`、`apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`、`apps signing show|create|rotate`、`apps keystore upload|info|download|delete` を追加しました。認証は `deploy` と同様に `NATIVE_UPDATE_TOKEN` を使用します。

### バックエンド
- デプロイが必要です。アプリの作成・更新・削除、API キー管理、署名鍵、キーストアバックアップの新しい公開 API コントローラーとルート、キーストアバックアップと `all_apps` トークンフラグのマイグレーション、`apps.delete` と `keys.delete` の権限シーダー再実行が含まれます。PHPUnit 423 件が通過しました。

## [3.3.1] - 2026-07-16

### 変更
- README に、3.3.0 で追加した公開管理 API と `deploy`・リリース制御の CLI コマンドを記載しました。CI やエージェントの利用者は npm のページから入るため、パッケージの表紙にも機能を示す必要がありました。

### 修正
- ダッシュボードのアクセストークンフォームで、ブロック要素の `<Badge>` を `<p>` の中に描画していたため、ブラウザーが段落を自動で閉じ、不正な DOM を作っていました。型チェック、lint、ビルドでは見つからず、ページを実行して発見しました。

## [3.3.0] - 2026-07-16

### 追加
- **公開管理 API — HTTP でアプリとリリースを管理。** ダッシュボードのアプリ一覧、バンドルのアップロード、公開、チャネル間の昇格、ロールアウト調整、削除を `https://api.nativeupdate.com/api/public/v1` から利用できます。CI、スクリプト、エージェント向けです。機械可読仕様: <https://docs.nativeupdate.com/openapi/public-api.json>。
- **アクセストークン** — ダッシュボードの **Access Tokens** で作る新しいユーザー単位の認証情報（`nu_pat_…`）です。
  - **アプリ単位の範囲。** トークンが管理できるアプリを選びます。対象外は 403 ではなく 404 を返し、他人のアプリの存在を API から探れません。
  - **権限の分離。** 全トークンには読み取り、アップロード、公開、昇格、ロールアウトの `manage` が暗黙にあります。**`builds.delete` は任意で、既定では無効**です。漏えいした CI トークンでリリースを配信できても、履歴は消せません。
  - **再取得可能。** ダッシュボードからいつでもコピーし、ローテーションできます。古いシークレットは直ちに無効になります。アプリ API キーと同じ扱いです。
  - アプリ内プラグインの認証に使う `nu_app_…` キーとは別で、交換できません。公開管理 API は意図的に CORS ヘッダーを送りません。アクセストークンにはオリジン制限がなく、ブラウザーではなく CI のシークレットに置きます。
- **状態確認可能なキュー式アップロード。** `POST /apps/{app}/builds` は `{job_id, status_url}` と **202** を返します。202 は受け付けたことを示し、公開済みではありません。端末には `active` のビルドだけが届くため、`GET /jobs/{jobId}` が `completed` を返すまで見えません。失敗時はジョブが `error` を返し、ビルドは公開されず、所有者へメールが送られます。
- **新しい CLI コマンド**（依存パッケージの追加なし）:
  - `native-update deploy <webDirOrZip> --app <app> [--wait]` は必要ならディレクトリを ZIP 化してアップロードします。`--wait` では公開まで待ち、失敗時はゼロ以外の終了コードを返すため、パイプラインで失敗を検知できます。
  - `native-update token info` · `apps list` · `builds list|promote|rollout|status|delete` · `jobs status`。
  - 認証には `NATIVE_UPDATE_TOKEN` を推奨します。`--token` はシェル履歴や CI ログに漏れる可能性があります。独自バックエンドには `NATIVE_UPDATE_SERVER` を使います。

### 変更
- バンドルアップロードの処理（重複バージョンと単調増加の検査、同期とキューの保存経路、コピー不要の昇格）を共通の `BuildUploadService` に移し、ダッシュボードと公開 API の動作がずれないようにしました。ダッシュボードの動作は変わりません。

### バックエンド
- デプロイが必要です。`access_tokens` と `access_token_app`、`api_jobs` の二つのマイグレーションを適用し、新しい `access-tokens.manage` 権限のために `RolesPermissionsSeeder` を再実行します。

## [3.2.0] - 2026-07-14

### 追加
- **API キーのクライアント制限 — `nu_app_…` をアプリに直接含めて配布でき、独自プロキシは不要。** ダッシュボードの Apps → API Keys → Restrictions で、各キーを使えるクライアントを制限できます。
  - **Web:** 完全一致の `https://app.example.com` または `https://*.example.com` のワイルドカード。ブラウザーの `Origin` ヘッダーで判定します。公開更新 API（`/v1/updates/check`、分析、署名付きダウンロード）はブラウザーから直接呼べます。この API の CORS は緩やかで、実際の制限はキーごとの検査です。
  - **Android:** パッケージ名と署名証明書の SHA-256/SHA-1 でアプリを指定します。
  - **iOS:** バンドル識別子でアプリを指定します。

  **制限のない**キーは従来どおりどこからでも使えます。制限を満たさないクライアントには `403 API_KEY_RESTRICTED` を返し、許可リストは応答に含めません。
- **`LiveUpdate.getAppIdentity()`** はアプリのクライアント識別情報を返します（Android は applicationId と署名証明書の SHA-256/SHA-1、iOS はバンドル ID、Web は `{ platform: 'web' }`）。独自の更新確認 fetch を行う際は、この値から `X-Android-*` / `X-Ios-*` ヘッダーを付けます。プラグインのネイティブ更新確認では自動で付きます。

### 補足
- Android/iOS の制限は **native-update 3.2.0 以降**でビルドしたアプリに必要です。古いビルドは識別ヘッダーを送らず、制限があると拒否されます。Web の制限はどのバージョンでも動作します。
- ネイティブの識別ヘッダーは**クライアントによる申告値**で、Google API キーのアプリ制限と同様です。別サイトでの気軽な再利用やクォータの悪用は抑えますが、ヘッダーを手で再送する攻撃者は防げません。ブラウザーが強制するのは Web の `Origin` 検査だけです。

## [3.1.5] - 2026-07-14

### 変更
- **npm の `repository` リンクを公開ドキュメントサイト** `https://docs.nativeupdate.com` に変更しました。従来の非公開ソースリポジトリは npm の一般利用者には 404 を返していました。メタデータだけのリリースで、プラグインコード、API、実行時の動作は変わりません。

## [3.1.4] - 2026-07-14

### 修正
- **CLI の `bundle create --version <v>` が動作するようにしました。** 長い形式の `--version` がルートの `-V, --version` に奪われ（commander の既定の解析では行内のどこでもプログラムのオプションと一致します）、`native-update bundle create ./dist --version 1.2.0` はバンドルを作らず CLI 版を表示して終了していました。プログラムとすべての親コマンドで `enablePositionalOptions()` を使い、サブコマンド後のフラグを末端のコマンドに渡します。短い `-v` とルートの `native-update --version` は変わりません。
- **CLI の `bundle create` が `archiver` の import でクラッシュする問題。** `archiver` v8 は ESM で名前付き export のみを持ち、既定 export がないため、従来の `import archiver from 'archiver'` は読み込み時に失敗しました。v8 API（`import { ZipArchive }` と `new ZipArchive({ zlib: { level: 9 } })`）へ移行しました。`.pipe()`、`.directory()`、`.finalize()` の流れは同じです。

## [3.1.3] - 2026-07-14

### 修正
- **[重大] ネイティブ Android/iOS の更新確認を実際の通信契約に合わせました。** 従来の両ネイティブ層は認証ヘッダーなしで存在しない `{serverUrl}/check` を呼んでいたため、ホスト型バックエンドに対する端末上の `sync()`、`getLatest()`、バックグラウンド確認は、更新があっても常に「最新」と報告していました。現在は `GET {serverUrl}/v1/updates/check?channel=…` に `X-API-Key`、`X-Device-ID`（インストールごとに安定した新規生成・永続化 UUID）、`X-Current-Version`（有効バンドルのバージョン。Android では以前 `1.0.0` に固定）、`X-Platform`、`X-App-Version`（バイナリ版）を付け、v3 レスポンスの `version`、`downloadUrl`、`checksum`、`signature`、`size`、`mandatory`、`releaseNotes` を解析します。
- **フラットな `initialize(PluginInitConfig)` がネイティブ層も設定**します。以前のネイティブ `configure`/`initialize` は `{ config: {...} }` だけを受け付け、フラット形式を拒否したため、serverUrl/apiKey が Android/iOS に届きませんでした。両形式と入れ子の `UpdateConfig` を受け付けて正規化します。
- **`configure({ liveUpdate })` に API キーを渡せる**ようにしました。新しい `LiveUpdateConfig.apiKey` が設定マネージャーとネイティブ層に渡されます。
- **Web の `getLatest()` を実装**しました。固定の `{available:false}` を返すスタブから、共通の `/v1/updates/check` 実装へ委譲します。
- **`@capacitor/filesystem` と `@capacitor/preferences` を peerDependencies に宣言**しました。Web の経路が静的 import しているのに devDependencies のみだったため、利用側ではインストール時の警告なしに実行時のモジュール解決が失敗していました。
- **古いキー形式のエラーを対処可能にしました。** `INVALID_API_KEY_FORMAT` はダッシュボードで `nu_app_…` キーを発行するよう案内します。

### 追加
- **ダッシュボードでの API キー管理**（バックエンドとアプリ詳細ページ）: 作成（アプリごとに有効なキーは最大 3 個）、更新（シークレットをその場で置換し、旧値は直ちに無効化）、削除、いつでもコピーできる再表示に対応しました。キーは検索用ハッシュとともに保存時に暗号化します。このリリース以前のキーは再表示できず、更新のみ可能です。ライフサイクル操作は DB に記録する監査履歴に基づきアプリ単位で制限され、作成は毎時 1 回、更新はキーごとに毎時 1 回、各操作は 30 日で 10 回・180 日で 20 回の上限があります。429 応答には再試行時刻を示します。ConfigPage にはアプリの**実際の**バンドル ID、API キー、正式なバックエンド URL を含むコピー可能な例を表示します。

### 変更
- **正式な `serverUrl` の規則を各所に記載**しました。`https://api.nativeupdate.com/api` にプラグインが `/v1/updates/check` を追加します。Web サイトの AI 文書にあった誤った `…/api/updates` の例と、MIGRATION.md の古い `api.nativeupdate.com` ホストを修正しました。
- **node-express の例を実際の契約に合わせました。** X-API-Key 認証、契約上のフィールド名、アップロード時の SHA-256 チェックサム、semver 比較を実装しました。以前は架空の旧形式を返していました。
- **正式なドキュメントを [docs.nativeupdate.com](https://docs.nativeupdate.com) へ移動**しました。GitHub Pages 上の Docusaurus で、push ごとに CI からデプロイしていました。README とパッケージのリンクも更新し、旧 `nativeupdate.com/docs/*` は対応するページへ 301 リダイレクトするため、既存のリンクも動きます。
- **npm tarball を小さくしました。** `files[]` は `docs/` 全体ではなく、`docs/CHANGELOG.md`、`docs/MIGRATION.md`、`docs/server-requirements.md`、`docs/KNOWN_LIMITATIONS.md` を選んで含めます。321 ファイルから 134 ファイルになり、内部計画資料は npm に公開されません。
- **ドキュメントを統合・修正**しました。重複していたリポジトリ内の利用側ガイド（クイックスタート、機能、api/、getting-started/、guides/、例）は削除してドキュメントサイトへ集めました。残した文書は実際の API、入れ子の `configure` 設定、`SyncResult.status`、`canRequestReview().canRequest`、イベント名、`/v1/updates/check` 契約、正しいバックエンドホストに合わせました。

- **react-capacitor の例**の `capacitor.config.ts` から、効果のない設定キーと古い `analytics: { provider: 'firebase' }` を削除しました。Firebase は v3.0.0 で SDK から削除済みです。

## [3.1.2] - 2026-07-14

### 修正
- **npm README を全面更新し、矛盾を解消**しました。誤った「yarn workspace / workspace:*」「Firebase バックエンドを含む三つの例」という説明を削除しました。実際には例のアプリは二つで、Yarn の `portal:` プロトコルを使います。旧「What You Need to Build」を正確な「What Ships in This Package」に置き換え、`startImmediateUpdate` を `performImmediateUpdate` に修正し、ライブ更新例を実際の `SyncResult.status` と `getLatest()` の流れに、要件を Capacitor 8.x に、バックエンドホストを `api.nativeupdate.com` に合わせました。
- **AI-INTEGRATION-GUIDE.md を実際の API に合わせました。** `configure()` の入れ子の `UpdateConfig`、`SyncResult.status` 列挙値、`download({url, version, checksum})`、`canRequestReview().canRequest`、実際のイベント名、架空の `GET /api/check` ではなく `/v1/updates/check` の通信契約を反映しました。存在しない `bundle upload` コマンドと古い `play:core` Gradle 指示も削除しました。プラグインには Play App Update と Play Review が既に含まれます。
- **Web サイトの文書ビューアが SPA のシェルを Markdown として描画しないようにしました。** ホスティングの rewrite はファイルがなくても `200 text/html` を返します。ビューアは HTML 応答を拒否して実ファイルへ切り替えるため、`/docs/AI-INTEGRATION-GUIDE` が正しく表示され、「View Raw Markdown」は存在する `.md` URL を指します。

### 変更
- **バージョンの唯一の情報源をルートの `package.json` にしました。** CLI は既に読み取っており、Web サイトはビルド時に `{{PKG_VERSION}}` から `__APP_VERSION__`、JSON-LD の `softwareVersion`、`humans.txt`、`llms-full.txt` に反映します。`cli/package.json` は独自のバージョンを持たず、ファイルに版を固定で書きません。
- **Web サイトの `package-docs` コピーをビルドごとにリポジトリのルートから同期**します（`yarn sync:package-docs` は既存公開文書の更新のみで、内部文書を新たに公開しません）。公開コピーが v2.0.0 時代で止まっていたずれを解消しました。

## [3.1.1] - 2026-07-13

### 修正
- **更新確認が一つの通信契約実装を共有**します。新しい `src/core/update-check.ts` が `/v1/updates/check` を実装し、`plugin.ts`、バージョンマネージャー、バックグラウンドスケジューラーのライブ更新フォールバックが使います。後者二つは以前、バックエンドに存在しない `/check` と `/updates/latest` を呼んでいたため、ホスト型バックエンドでは確認できませんでした。

### 変更
- **ネイティブのストア更新用バージョン経路を拡張ポイントとして記載**しました。ストア更新モジュールが使う `/app-version` は、ホスト型バックエンドのルートではなく独自バックエンドの拡張ポイントであることを JSDoc と文書で明示しました。公開 API は変わりません。

## [3.1.0] - 2026-07-02

### 追加
- **`package.json` の `exports` マップ。** `types`/`import`/`require` の条件付き export と `./dist/*`、`./cli/*` のワイルドカードを設け、従来の深い import を維持しました。旧 `main`/`module`/`types`/`unpkg` フィールドも残します。
- **`website/.env.production`。** 本番ビルドには必ず本番バックエンド URL が埋め込まれ、開発用 `.env` は localhost を安全に指せます。
- **複合インデックス `builds(app_id, channel, status, created_at)`。** 更新確認の検索と並び替えを覆い、最も頻繁なクエリの filesort を除きます。

### 変更
- **バックエンドの更新確認経路。** リクエストごとの DB 書き込み二件（端末の活動と分析イベント）を応答送信後に実行します（`dispatch(...)->afterResponse()`）。最新ビルドの検索はモデルイベントで無効化する 45 秒のキャッシュを使い、ロールアウトの割り当ては端末ごとにキャッシュせず判定します。
- **`analytics:cleanup` が `analytics_events` も 5,000 行ずつ削除**します。以前は端末活動の行だけを整理し、イベント表は無制限に増えていました。
- **Web の `validateUpdate()` がダウンロード済みのバイト列を再利用**します。`download()` 直後の検証でハッシュ計算のために再ダウンロードしません。
- **ランディングページのアニメーションエンジンを遅延読み込み**にしました（LazyMotion）。約 44 KB の framer-motion を初回描画の重要経路から外しました。
- **Firebase Hosting 設定をリポジトリのルートに統合**し、ハッシュ付きアセットには長期の変更不能キャッシュ、HTML には再検証を設定しました。
- CORS の `supports_credentials` を無効にしました。Bearer トークン認証に資格情報付き CORS は不要です。

### 削除
- `website/.env` に残っていた Firebase 時代の使われない環境変数 9 件、`src/web.ts` のコメントアウトされたデバッグ行 10 行、フレームワークのひな形テストファイル 2 件を削除しました。

### 修正
- 文書のずれを修正しました。バックエンドは Laravel 11 ではなく 13、テストは Pest ではなく PHPUnit、正式なバックエンドホストは `api.nativeupdate.com` です。

## [3.0.1] - 2026-05-11

### 追加
- **ドキュメントサイト。** マーケティングサイトと並んで、公開の Docusaurus サイトを追加しました。当時は全 58 ページで、SDK リファレンス 23、CLI リファレンス 9、バックエンド設定 5、プラットフォームガイド 3、チュートリアル 2、手順ガイド 6、概念 6、入門 2、About と導入ページで構成され、Diátaxis の全分類を扱いました。隣接する `native-update-docs/` リポジトリに置き、当時は Firebase Hosting の `docs.nativeupdate.com` にデプロイしていました。発見用ファイルは AI ボット 30 種以上を許可する `robots.txt`、`llms.txt`、`llms-full.txt`、`humans.txt`、`.well-known/security.txt`、`sitemap-index.json`、`sitemap.xml` です。各ページには AI 検索で引用しやすい WebSite、SoftwareApplication、Organization の JSON-LD を三つ置きました。
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`。** 依存の衛生、認証、認可、CORS/CSRF、バンドルの整合性、ファイルの安全性、データ処理、運用上の安全性、モバイル連携、具体的な攻撃経路 9 件、最終確認を含む 10 節の自己点検表です。
- **`docs/PERFORMANCE.md` と `tools/bench/`。** SHA-256 チェックサムと RSA-SHA256 署名の頻繁な処理向けに、測定基準と性能低下の調査手順を備えた Vitest マイクロベンチのひな形を追加しました。
- **CI の例示バンドルワークフロー。** `.github/workflows/example-bundle.yml` は `example-apps/react-capacitor` から OTA バンドルを作成・署名し、各 GitHub Release に添付します。ずれの検出のため毎週も動きました。
- **サンプルアプリの機能カード。** `example-apps/react-capacitor/src/App.tsx` が、既存の Live Update に加え、App Update（`getAppUpdateInfo` と `openAppStore`）、App Review（`canRequestReview` と `requestReview`）、Background Update（`allowMeteredConnection` と `nextCheckTime` を使う切り替え）を、機能ごとに示します。

### 修正
- **`website/src/pages/ExamplesPage.tsx`。** v3.0.0 で削除した `example-apps/firebase-backend` を案内していた古い三つ目のカードを削除しました。GitHub のソースリンクは 404 となり、「Firestore manifests」という説明は Web サイト自身の v3 アーキテクチャ方針と矛盾していました。

### ドキュメント
- **`docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`** を本番準備監査の第 9 バッチで作成しました。後続の課題 3 件（古い MDX 文書ミラー、HomePage に Screenshots/Demo 節がないこと、DocsPage のサイズ違反）と、正常と確認した 7 面を記録しました。
- **`docs/MARKETING_WEBSITE_TRACKER.md`** に SUPERSEDED と記し、新しい調査結果文書への案内を追加しました。
- **`example-apps/react-capacitor/README.md`** に React 18 と 19 の選択理由を記載しました。プラグインは React のバージョンに依存しませんが、例では読み手を広く取るため React 18 に固定しました。

### 完了
- **本番準備監査（10 バッチ）** は 2026-05-08 に始まり、2026-05-11 に完了しました。正式な記録は `docs/tracking/production-readiness-audit-tracker.json` です。7 日間の間隔を置き、次の再実行可能日は 2026-05-18 でした。

## 3.0.0 開発時の草案（未公開） — 2026-05-04

### 削除（破壊的変更）
- **Firestore バックエンド。** `backendType: 'firestore'` と設定の `firestore: { … }` を削除しました。プラグインは単一バックエンド（ホスト型 Native Update SaaS、または `backend/` の Laravel 参照実装）と HTTP で通信します。Firestore 経路を使うアプリは `serverUrl` と `apiKey` に移行する必要があります。[MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md) を参照してください。
- **`src/firestore/` モジュール。** `FirestoreClient`、`ManifestReader`、`firestore.rules`、`firestore.indexes.json`、スキーマ型、公開 `FirestoreConfig` を削除しました。
- **`example-apps/firebase-backend/`。** 単独の Firebase Cloud Functions の例を削除しました。`example-apps/node-express/` が `/v1/updates/check` 契約の HTTP 参照実装になりました。

### 変更
- ロールアウト、端末情報、更新確認の型を `src/types/rollout.ts` に移し、パッケージのルートから再公開しました。`FirestoreTimestamp` を `RolloutTimestamp`（`number | string | Date`）と `toEpochMs()` ヘルパーに置き換えました。
- Web サイトの認証サービスから Firestore のユーザープロフィールのミラーを削除しました。Laravel の `ValidateFirebaseToken` ミドルウェアが認証済みリクエストごとに検証済みトークンの claim からユーザーを upsert していたため、クライアント側のミラーは不要でした。

## [2.0.0] - 2026-04-18

### ネイティブ（Android と iOS）
- **起動時のバンドル再検証。** コールドスタートのたびに有効な OTA バンドルをハッシュ化し、インストール時のチェックサムと照合します。ホストアプリに公開鍵が設定され、バンドルに署名があれば署名も再検証します。不一致なら直前の正常なバンドルへ直ちに戻し、`status: 'ROLLBACK'` の `updateStateChanged` を発行します。root 化または脱獄された端末でのディスク改ざんの隙を塞ぎます。
- **クラッシュループ時の自動ロールバック。** バンドルの有効化時に検証待ちと記録し、`notifyAppReady()` 前のコールドスタートごとに回数を増やします。起動失敗が二回続くと前のバンドルへ自動で戻します。正常起動の通知前にアプリをクラッシュさせるバンドルを検出できます。
- バンドルのメタデータにチェックサムと署名を保存し、マニフェストや再ダウンロードなしで起動時に再検証できるようにしました。
- **iOS の zip-slip・zip-bomb 対策。** 解凍前にすべてのエントリーを検査し、シンボリックリンク、絶対パス、出力先の外へ解決されるパスを拒否します。展開後の合計サイズは 500 MB に制限します。悪意のあるバンドルがサンドボックス外のファイルを書き換えたり、端末ストレージを使い尽くしたりできなくなります。Android は当時プラグイン内で解凍しておらず、追加する際は同じ検証が必要です。
- **安全な保存を常時有効化。** Android のシークレットは Keystore に裏付けられた `EncryptedSharedPreferences`、iOS では Keychain のみに保存します。`secureStorage: false` は削除され、渡しても無視します。Web では `initialize()` 設定を `localStorage` への書き込み前に整理し、`apiKey`、トップレベルと `liveUpdate.publicKey`、`security.publicKey` を取り除きます。侵害されたスクリプトや古いキャッシュから認証情報が表に出ないようにします。ホストアプリは `initialize()` ごとに apiKey/publicKey を渡す必要があります。
- **Android バックグラウンド再試行の回数制限とバックオフ。** 定期、一回限り、通知操作の三つの投入経路すべてで `setBackoffCriteria(EXPONENTIAL, 30s)` を指定します。ワーカーは実行ごとに最大 5 回再試行し、失敗が続くサーバーに短い間隔でアクセスして電池を消耗しません。失敗する実行の総時間は約 15 分で、その後は次の予約時刻を待ちます。
- **iOS バックグラウンドタスクの診断。** `BGTaskScheduler.submit` のエラーを `.notPermitted`、`.tooManyPendingTaskRequests`、`.unavailable` に分類し、対処方法をログに記します。`.notPermitted` は多くの場合ホストアプリの `Info.plist` に識別子がないことを示し、以前は無言で失敗していました。一部の iOS 版で見られる「すでに予約済み」の事象を避けるため、再投入前に待機中のリクエストを取り消します。ホストアプリ自身の Info.plist に、`com.aoneahsan.nativeupdate.background` を含む `BGTaskSchedulerPermittedIdentifiers` が必要です。フレームワーク側の plist はアプリへ伝播しません。

### セキュリティ（破壊的変更）
- **署名検証は失敗時に拒否します。** ホストアプリが `publicKey`、`requireSignature`、`enableSignatureValidation` を設定した場合、署名が欠けていれば通過させず例外を投げます。以前はマニフェストから署名フィールドを削ると整合性検査をすり抜けられました。
- **チェックサム検証も失敗時に拒否します。** `verifyChecksum(data, '')` は例外を投げます。すべての OTA バンドルのマニフェストに SHA-256 チェックサムが必要で、欠落は改ざんとして扱います。
- **再インストール後もバージョンの単調増加を守ります。** チャネルごとに適用した最高バージョンを Preferences に記録し、有効バンドルの状態が消えても古いバンドルは適用しません。ダウングレード攻撃を防ぎます。
- **`setUpdateUrl()` を非推奨とし、実行時は無視します。** 更新サーバー URL は `initialize()` 時に固定されます。実行中の変更は、侵害された WebView が悪意のあるホストへ更新先を変えられる XSS 経路でした。サーバー切り替えには `initialize()` を再実行します。
- **`UpdateOptions` から `allowDowngrade` を削除**しました。ダウングレードはデバッグ・復旧操作で、本番の通常オプションには適しません。
- **公開 API から `enableEncryption`、`encryptionKey`、`encryptionSalt` を削除**しました。バンドル暗号化は Web 経路だけに配線され、Android/iOS には実装されていなかったため、誤った保証になっていました。当時の案内では RSA-PSS/ECDSA の署名と HTTPS 配信を求めていました。整合性にはプラグインの検証を使います。

### バックエンド（native-update/backend）
- API キーのチェックサム比較に時間差に強い `hash_equals` を使い、短い接尾辞の総当たりで応答時間からバイト単位の情報が漏れるのを防ぎます。
- バンドルダウンロード時に署名付き URL に加えて `build->app_id === authenticated app->id` を確認し、多層防御とします。
- 端末 ID は `analytics_events` と `device_activities` に保存する前に、Eloquent mutator で `APP_KEY` を鍵とする HMAC-SHA256 に変換します。通常の DB アクセスから行と特定端末を結び付けられません。
- 明示的なロールバック手順を除き、ビルドのアップロードではチャネルの現行版以下を拒否します。稼働中チャネルの偶発的・悪意あるダウングレードを防ぎます。
- Hostinger の稼働確認用に認証不要の `GET /api/health` を追加しました。
- `/api/v1/*` にルート単位の `throttle:600,15` を付け、ミドルウェアのキー別レート制限に重ねました。
- `.env.example` の本番既定値を `APP_ENV=production`、`APP_DEBUG=false`、`LOG_LEVEL=warning`、`LOG_CHANNEL=daily`、`DB_CONNECTION=mysql` に厳しくしました。
- **署名付きバンドル URL のペイロードに checksum と app_id を含め**、`BundleController::download` がストリーミング前に `Build` 行と再照合します。ビルドが archived に変わった後に URL を再利用しても、古いバンドルを送らず 403 を返します。
- **署名付き URL の有効期間を 5 分から 30 分へ延ばし**、`NATIVE_UPDATE_DOWNLOAD_TTL_MIN` で設定可能にしました。低速なモバイル回線では 5 分でダウンロード途中に期限切れになることがありました。
- **バンドルのダウンロードは Laravel を通じてストリーミング**し、保存先 URL へリダイレクトしません。認証、レート制限、監査を一つの経路に保つため、コメントでもこの条件を明示します。
- `SigningKey::getPrivateKey()` の**署名鍵の復号結果をリクエスト単位で再利用**します。`rotate()` と `revoke()` はキャッシュを消し、長く動くワーカーに古い鍵が残らないようにします。

### 最適化
- **ダウンロード再開の正確性。** `resumeDownload()` はサーバーが実際に HTTP 206（部分コンテンツ）を返したか記録し、途中までのデータを連結するか破棄するかを判断します。以前は Range を守らず HTTP 200 の完全な応答へ切り替える CDN で、先頭部分を二重に書いて破損したバンドルを無言で生成していました。
- **ダウンロード再試行の指数バックオフに揺らぎを追加。** `downloadWithRetry` は各間隔に ±25% のランダムな差を付けます。CDN の一時障害やサーバー再起動の後で、多数のクライアントが同時に再試行し、復旧中のサーバーへ集中するのを防ぎます。
- **自動整理を既定にしました。** バンドルの適用に成功した後、有効なものと直近二つの計三つを残し、その他を削除します。従来どおりすべて残したいホストアプリは `cleanupOldBundles: false` を明示します。

### 決済（破壊的変更）
- **Stripe と Cashier を削除し、PayPal（`srmklive/paypal`）に移行。** 新しい `SubscriptionController` は PayPal の承認 URL の流れで `subscribe → activate → cancel / resume / changePlan` を提供します。Webhook を `/api/webhooks/stripe` から `/api/webhooks/paypal` に移し、PayPal 自身の `verifyWebHook` API で送信を検証する `PayPalWebhookController` を追加しました。
- マイグレーション `2026_04_18_000001_add_paypal_provider_to_subscriptions` により、`subscriptions`、`subscription_items`、`users` に提供元に依存しない `provider`、`provider_subscription_id`、`provider_status`、`provider_plan_id` 列を追加します。旧 `stripe_*` 列はロールバックを容易にするため一リリース分だけ null 許容で残します。
- `.env.example` では `STRIPE_*` を `PAYPAL_MODE`、`PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`、`PAYPAL_PLAN_PRO`、`PAYPAL_PLAN_ENTERPRISE`、`PAYPAL_WEBHOOK_ID` に置き換えます。
- `User` モデルから Cashier の `Billable` trait を外し、新スキーマ用の `activeSubscription()` ヘルパーを追加しました。

### 移行
- `UpdateOptions` の `allowDowngrade: true` に頼るアプリでは、古いバンドルの適用に失敗します。このフラグを削除し、ロールバックを別の手順として扱ってください。
- `initialize()` または `configure()` に `enableEncryption`、`encryptionKey`、`encryptionSalt` を渡しても、無言で破棄されます。整合性には署名とチェックサムの検証を使ってください。
- 実行中の `setUpdateUrl()` は非推奨警告を出し、何もしません。`serverUrl` は `initialize()` に渡してください。

## [1.4.9] - 2026-03-11

### 追加
- `backendType: 'firestore'` による Firestore 上のマニフェスト読み取り。
- `apiKeys/{apiKey}/manifests/{channel}` による安全なマニフェスト検索。
- `website + Firestore + Google Drive` を使った費用不要のバックエンド実装ガイド。

### 変更
- Web サイトのダッシュボードによる公開手順を、Google Drive へのアセットアップロードと Firestore でのマニフェスト公開に合わせました。
- Web サイトのダッシュボード設定と文書では、古い `/api/updates` 経路ではなく Firestore を推奨しました。
- パッケージの設定型で、本番アプリへの組み込み用に Firestore 設定を公開しました。

### 修正
- マニフェスト公開時に、安全な経路と互換用の Firestore 経路の両方へ完全な形式を書き込みます。
- Google Drive へのアセットアップロードで、ZIP バンドルと生成マニフェストの正しいファイル名を保持します。

## [1.4.5] - 2026-02-25

### 変更
- すべての依存パッケージを当時の最新版に更新しました。
- 全検証スイートが通過しました（テスト 81 件、lint 警告 0 件）。
- Android Gradle の `assembleDebug` ビルドを確認しました。
- Web サイトと Firebase Functions のビルドを確認しました。
- リリース可能な状態を確認しました。

### 保守
- パッケージ更新: Capacitor 8.x、TypeScript 5.9.3、Vitest 4.0.18、ESLint 9.39.2。
- 必要な Node.js バージョン: 24.13.0 以降。

## [1.0.7] - 2025-08-15

### 修正
- **重大な Android ビルド問題:**
  - Google Play アプリ更新ライブラリの依存関係を、変数ではなく明示的な 2.1.0 にして修正しました。
  - Gradle プラグイン内にバージョンを固定し、kotlinVersion の解決問題を修正しました。
  - Google Play Services の依存関係すべてに明示的なバージョンを指定し、解決エラーを防ぎました。
  - 変数管理のために `variables.gradle` を追加しました。
  - 利用者による手動介入が不要なことを確認しました。

### 変更
- パッケージのバージョンを 1.0.7 に更新しました。
- 解決問題を防ぐため、Android の `build.gradle` に重要な依存関係のバージョンを固定しました。

## [1.0.6] - 2025-08-15

### 修正
- **Android ビルドの問題:**
  - Google Play アプリ更新ライブラリの存在しない 18.2.0 を、正しい 2.1.0 に変更しました。
  - buildscript の ext ブロックに `kotlinVersion` を正しく定義し、MissingPropertyException を修正しました。
  - 欠けていた Kotlin stdlib 依存を追加しました。
  - 変数のスコープが適切になるよう `build.gradle` の構成を整理しました。

### ドキュメントの修正
- API メソッドへの参照を TypeScript 定義に合わせました。
- ドキュメント全体のメソッドシグネチャと引数を修正しました。
- イベント名を定義済みの四つ（downloadProgress、updateStateChanged、backgroundUpdateProgress、backgroundUpdateNotification）に合わせました。
- 存在しないメソッドへの参照を削除しました。
- 壊れたドキュメントリンクを修正しました。

### Android の設定
- kotlinVersion: 1.9.22（安定版）。
- playAppUpdateVersion: 2.1.0（正しい Google Play 版）。
- playReviewVersion: 2.0.1。
- すべての依存パッケージで適切なバージョン変数を使います。

## [1.4.0] - 2026-01-19

### 追加

- 厳密な型付けを備えた TypeScript 実装。
- モジュール化された中核プラグイン構成。
- 包括的なエラー処理。
- セキュリティ検証の仕組み。
- バンドル管理。
- 再試行機能付きダウンロードマネージャー。
- バージョン管理機能。
- 設定マネージャー。
- 複数のログレベルを持つ記録機能。
- キャッシュ管理。
- バックグラウンド更新への対応。
- プラグイン初期化の仕組み。

### 変更

- クラスベースから関数型の構成に移行しました。
- 型定義とインターフェイスを改善しました。
- 入力検証でセキュリティを強化しました。
- エラーメッセージとエラーコードを改善しました。

### 修正

- 循環依存を取り除きました。
- TypeScript のコンパイル問題を修正しました。
- tsconfig でテストファイルを適切に除外しました。
- `console.log` を削除し、Logger を使うようにしました。

## 0.0.2 開発時の草案（未公開）

### 追加

- 全機能の包括的なドキュメント。
- バンドル署名とセキュリティのユーティリティ。
- GitHub Actions を使う CI/CD パイプライン。
- 更新サーバーの実装例。
- TypeScript の strict モード。
- ESLint v9 のフラット設定への対応。

### 修正

- 更新処理のセキュリティ上の脆弱性を修正しました。
- TypeScript のコンパイルエラーを修正しました。
- パスの越境を防ぐ処理を修正しました。

### セキュリティ

- すべての更新ダウンロードで HTTPS を強制しました。
- RSA 署名の検証を追加しました。
- チェックサムの検証を実装しました。
- 証明書ピンニングに対応しました。

## 0.0.1 開発時の草案（未公開）

### 追加

- Capacitor Native Update プラグインの初回リリース。
- ライブ更新・OTA 機能。
  - バンドルのダウンロードと管理。
  - 即時、バックグラウンド、手動の複数の更新方針。
  - デルタ更新への対応。
  - 更新失敗時の自動ロールバック。
  - production、staging、development の更新チャネル。
  - エンドツーエンド暗号化と署名検証。
  - SHA-256/512 チェックサムによるバンドルの整合性検査。
- ネイティブアプリの更新機能。
  - ストアのバージョン確認。
  - Android の即時更新と柔軟な更新の流れ。
  - ストアのアプリページへの直接移動。
  - バージョン比較と更新の優先度。
- アプリレビュー機能。
  - ネイティブ API を使うアプリ内レビュー依頼。
  - 設定可能な条件での依頼タイミングの判定。
  - プラットフォームの上限を守るレート制限。
- セキュリティ機能。
  - 既定で HTTPS を強制。
  - 証明書ピンニングへの対応。
  - 公開鍵による署名検証。
  - 入力の検証と無害化。
  - プラットフォームのキーストアを使う安全な保存。
- プラットフォーム対応。
  - Swift による iOS 実装。
  - Kotlin による Android 実装。
  - Web のフォールバック実装。
- 包括的な TypeScript 定義。
- 全機能を示すサンプルアプリ。
- 詳細なドキュメント。
  - API リファレンス。
  - セキュリティガイドライン。
  - 移行ガイド。
  - 機能の概要。

### セキュリティ

- すべての更新操作で既定で HTTPS を強制しました。
- すべてのバンドルダウンロードでチェックサム検証を必須にしました。
- パスの越境を防ぐ処理を実装しました。
- 機密設定のための安全な保存を追加しました。

### 既知の問題

- ESLint 設定を v9 対応に更新する必要があります。
- 証明書ピンニングには手動での証明書設定が必要です。
- デルタ更新にはサーバー側の実装が必要です。
