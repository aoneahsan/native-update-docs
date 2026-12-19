---
sidebar_position: 2
title: iOS 向け導入ガイド
description: iOS の Capacitor アプリへ native-update を導入する際の Info.plist、BGTaskScheduler、バックグラウンドモード、ATS、レビュー依頼、プライバシーマニフェストを説明します。
keywords: [native-update iOS, Capacitor iOS OTA, BGTaskScheduler, SKStoreReviewController, App Store 審査]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS 向け導入ガイド

`native-update` の iOS 実装は Swift 製の Capacitor プラグインです。実行時の SDK は Capacitor ブリッジから iOS にアクセスします。バックグラウンドタスクにはホストアプリ側の機能設定が必要です。App Store への案内とレビュー依頼にはプラットフォームの API を使います。このページでは必要な設定と端末での確認方法を説明します。

作業は、対応 OS と Capacitor のバージョン、Info.plist、プライバシーマニフェスト、App Store 審査、TestFlight / Xcode での確認に分かれます。

## 対応 OS と依存関係

プラグインの `NativeUpdate.podspec` は `ios.deployment_target = '16.0'` を要求します。ホストアプリの `ios/App/Podfile` も 16.0 以上にしてください。5.2.0 は iOS シミュレーターで検証済みです。更新したアプリは公開前に実機で確認してください。

プラグインが依存するのは、バンドルを展開する [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9 だけです。SPM と CocoaPods が自動で取得します。Swift Package Manager（Xcode の `File → Add Package Dependencies`）と従来の CocoaPods の両方に対応します。Capacitor 9 では SPM が推奨されます。

```
File → Add Package Dependencies → choose the `native-update` package
```

CocoaPods の場合：

```bash
cd ios/App
pod install
```

`npx cap sync ios` はアプリで採用した方式を実行します。同じプロジェクトで SPM と CocoaPods を混ぜると、`native-update` のヘッダー検索パスが衝突する可能性があるため、どちらか一方を使ってください。

## Info.plist の設定

ホストアプリの `ios/App/App/Info.plist` に以下を設定します。プラグインのフレームワーク側の Info.plist に同じ値があっても、iOS が実行時の権限や機能を判定するのはホストアプリ側です。

### BGTaskSchedulerPermittedIdentifiers

バックグラウンド更新は `BGTaskScheduler` を使います。識別子が許可リストにないと、`BGTaskScheduler.shared.submit()` は `.notPermitted` を返し、タスクは動きません。

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

現在の `BGAppRefreshTask` は更新の有無を確認するだけで、Live Update バンドルのダウンロードや適用はしません。実行時刻は iOS が決めます。

プラグインをフォークして識別子を変更する場合は、このキーと `BackgroundUpdatePlugin.swift` の定数を両方変更してください。値が一致しなければ iOS は登録を拒否します。既存利用者の予約済みタスクにも影響するため、理由なく変更しないでください。

### UIBackgroundModes

現在のバックグラウンド更新には `BGAppRefreshTask` と `fetch` モードが必要です。プラグインは `BGProcessingTask` を登録しません。

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

Xcode の Signing & Capabilities では、ホストアプリの「Background Modes」で「Background fetch」を有効にします。ビルドしたアプリの `UIBackgroundModes` を確認してください。現在の機能は `BGProcessingTask` を登録しません。

この API に「Remote notifications」は不要です。iOS で任意に表示する更新ありの通知は、バックグラウンド確認後に投稿するローカル通知であり、APNs は使いません。通知を利用する前にローカル通知の許可を求めてください。

アプリの起動時にバックグラウンドタスクを登録してください。iOS が画面を表示せずにアプリを開いたときにも、更新を確認できます。

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

バンドルのダウンロードには HTTPS の URLSession を使います。Apple の App Transport Security（ATS）は既定で有効で、平文 HTTP を拒否します。プラグインのフレームワーク側 Info.plist も `NSAllowsArbitraryLoads*` を明示的に `false` にします。

CLI の `server start` はローカルの内容確認用サーバーで、v5 の端末向け更新バックエンドではありません。ATS に例外を追加してもネイティブ SDK と互換にはなりません。端末テストにはホスト型サービス、または [API 契約](/backend/api-contract)を実装した HTTPS バックエンドを使います。

### 更新を案内する文言（任意）

アプリ内レビューには `SKStoreReviewController` を使い、表示文言はシステムが管理します。iOS には Android の Play In-App Updates と同等のアプリ更新ダイアログ API はありません。App Store へ移動する前に独自の説明を表示したい場合は、アプリ側の React / Vue などの UI で表示し、利用者が選んだら `NativeUpdate.openAppStore()` を呼びます。

## プライバシーマニフェスト（iOS 17.4 以降）

Apple は特定の Required Reason API の使用をプライバシーマニフェストで宣言するよう求めます。5.2.0 以降、プラグインは下の 2 項目を記載した独自の `PrivacyInfo.xcprivacy` を同梱し、Xcode がアプリのプライバシーレポートに含めます。それより前のバージョンを使うアプリは、自身のマニフェストで宣言してください。[Apple の資料](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files)も参照してください。

プラグインが使用する二つの API は次のとおりです。

`NSPrivacyAccessedAPICategoryUserDefaults`（`UserDefaults`）— 前回の同期時刻など、機密性の低い状態を保存します。理由コードは `CA92.1` です。

`NSPrivacyAccessedAPICategoryFileTimestamp`（ファイルのタイムスタンプ）— インストール中にバンドルファイルの更新時刻を確認します。理由コードは `C617.1` です。

ホストアプリの `ios/App/App/PrivacyInfo.xcprivacy` の例です。

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

プラグインの更新時には SDK のソースとビルドのプライバシーレポートを確認し、新しいカテゴリがあればホストアプリの宣言に反映してください。App Store Connect の「Privacy Manifest Issues」でも不足を確認できます。

## SKStoreReviewController の表示制限

`requestReview()` は `AppStore.requestReview(in:)` を呼びます。Apple が定める上限は、アプリごと・利用者ごとに 365 日間で 3 回です。上限を超える呼び出しは iOS が表示せずに処理します。

プラグイン側にも `AppReviewConfig` で設定できる条件があります。

`minimumLaunchCount`（既定 3）— 指定回数の起動前には依頼しません。

`minimumDaysSinceInstall`（既定 7）— 初回起動から指定日数が経つまで依頼しません。

`minimumDaysSinceLastPrompt`（既定 90）— 指定期間内に再度依頼しません。ただし、システムが画面を表示する保証はありません。

iOS は実際にレビュー画面を表示したかをプログラムから通知しません。ネイティブ呼び出しが成功すると `shown: true` と互換性のための `displayed: true` が返る場合がありますが、どちらも画面が見えた証拠ではありません。最善努力の呼び出しとして扱ってください。[アプリレビューの概要](/reference/sdk/app-review/overview)も参照してください。

## App Store 審査ガイドライン

App Store Review Guideline 2.5.2 は、機能を追加・変更するダウンロードコードを制限します。`WKWebView` を使っているだけで、あらゆる OTA 配信が認められるわけではありません。提出したバイナリを更新なしでも使える状態に保ち、配信前に[現行ガイドライン](https://developer.apple.com/app-store/review/guidelines/)を確認してください。

守るべき境界は二つあります。

プラグインが置き換えるのは HTML、CSS、JS、フォント、画像などの Web アセットだけです。Swift のネイティブバイナリは置き換えられません。ZIP に `.dylib` やコンパイル済みコードを含めても、iOS の実行時には読み込めません。

新しいネイティブコードに依存する JS を配布する際は `min_native_version` を使います。先に新しいストア版を公開し、十分に利用されてから、その版を最低条件にした OTA バンドルを公開してください。古いバイナリには提供されません。

審査で問題になる例です。

**「App downloads code that changes functionality」** — 審査対象のバイナリにない大きな新機能を TestFlight の OTA で加えた場合。機能をまず提出するバイナリに含め、その後の修正に OTA を使ってください。

**「App Store Review Guideline 4.2.2」** — 起動時にできることが少なく、OTA 後に初めて機能が揃う場合。最初から完成したアプリを提出してください。

## 署名用公開鍵

署名用の**公開鍵**はアプリの初期化設定に渡します。`setSigningKey()` メソッドはなく、SDK は更新サーバーから代替の信頼鍵を取得しません。アプリを入れ替えた端末には、新しいバイナリに設定された公開鍵が入ります。署名用の**秘密鍵**はアプリの外で管理してください。信頼する公開鍵の変更には新しいバイナリのリリースが必要です。[署名鍵の更新](/how-to/rotate-signing-keys)を参照してください。

## TestFlight と Xcode での確認

アプリ内レビューとバンドル署名検証は、TestFlight での確認が役立つ機能です。

レビュー依頼は開発ビルドで試してください。[Apple の StoreKit 資料](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29)によると、開発モードでは画面を表示できますが、TestFlight 配布版では要求しても表示されません。本番環境では iOS が表示を判断し、`shown` は画面が見えた証拠ではありません。

署名検証には、ホストアプリが初期化時に SDK へ渡す公開鍵を使い、`npx native-update bundle verify` を実行してください。この鍵は ZIP の署名に使った秘密鍵に対応する必要があります。SDK は `native-update.config.js` というファイル名から鍵を自動取得しません。

Console.app では次の語で絞り込めます。

`native-update` — プラグインのログ。

`BGTaskScheduler` — タスク登録の OS ログ。識別子不足の `notPermitted`、予約済みタスクの `tooManyPendingTaskRequests`、シミュレーターや低電力モードでの `unavailable` などを確認できます。

`SKStoreReviewController` — レビュー画面の表示が抑えられた場合の OS ログ。

## iOS では提供しないもの

**プッシュ通知を起点とする更新。** Android と iOS の両方で、バックグラウンド確認後にローカルの更新あり通知を出せます。ただし APNs のプッシュは受信せず、プッシュから OTA ダウンロードも始めません。APNs を起点にしたい場合は、ホストアプリ側で実装してください。

**ストア更新の強制インストール。** iOS に Android の Play Core と同等のインストール機能はありません。`getAppUpdateInfo()` はインストール済みバイナリと App Store 版を比較し、iOS の `performImmediateUpdate()` は App Store を開きます。古いバイナリでアプリへのアクセスを止めるかどうかはホストアプリが決めます。

**watchOS / tvOS / visionOS。** プラグインの対象は iOS です。ほかの OS ではテストされていません。必要な場合は issue を報告してください。

## iOS での動作確認

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

シミュレーターまたは端末で確認します。

起動時の `NativeUpdate.sync()` が `SyncResult.status` を返すか確認します。例えば `UP_TO_DATE` や `UPDATE_AVAILABLE` です。Xcode のコンソールには `[native-update]` のログが表示されます。

同じ起動経路での `NativeUpdate.notifyAppReady()` がエラーなく完了するか確認します。省くと、SDK はバンドルが起動したと確認できません。

バックグラウンドタスクは実機で試してください。シミュレーターでは安定して実行されません。`enableBackgroundUpdates()` で予約し、端末をロックして充電しながら待ちます。iOS の実行時刻は数分後から数時間後まで変わります。Xcode のデバッガーから `Debug → Simulate Background Fetch`、または LLDB で次を使えます。

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

この非公開の `_simulate*` セレクターは Xcode が接続されたデバッグビルドだけで動きます。リリースビルドでは使えません。

## 次に読むもの

- [Android 向け導入ガイド](./android.md)。
- [バックグラウンド更新の概要](/reference/sdk/background-update/overview) — プラットフォームごとのスケジュール。
- [アプリレビューの概要](/reference/sdk/app-review/overview) — Apple の表示制限を考慮した呼び出し方。

## 管理者

[Native Update チーム](/about)が `native-update` とこのページを管理しています。
