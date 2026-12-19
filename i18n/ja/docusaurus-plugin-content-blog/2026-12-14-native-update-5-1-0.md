---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Native Update 5.1.0のリリースノート。最低バージョンを追加しました。アプリの各プラットフォームが受け入れる最も古いバージョンを決め、お知らせ、レポート、ブロックモードを備えています。"
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0を2026年12月14日にnpmで公開しました。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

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
