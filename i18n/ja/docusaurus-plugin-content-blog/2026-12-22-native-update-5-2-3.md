---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Native Update 5.2.3のリリースノート。5.2.0から5.2.2の内容も含みます。作り直したiOSのライブアップデート、Swift Package Manager、プラットフォーム別のバンドル、サンプルプロジェクト。"
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0を2026年12月18日に、続いて5.2.3を12月22日にnpmで公開しました。以前の5.2をお使いの場合は、5.2.3をインストールしてください。以下の修正がすべて含まれています。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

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

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy)。** 1 つの Native Update アプリに、プラットフォームごとのバンドルを置けるようになりました。React Native の Hermes バンドルに必要な機能です。既定値は `all` のままです。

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
- **[Swift Package Manager](/platforms/ios)。** パッケージに `Package.swift` が含まれ、Capacitor 9 の `npx cap add ios` はこれを使用します。CocoaPods（`NativeUpdate.podspec`）も引き続き利用できます。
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
