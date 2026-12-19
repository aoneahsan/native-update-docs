---
sidebar_position: 1.5
title: iOSネイティブ（Swift）
description: SwiftとSwiftUIのネイティブiOSアプリ向け。Swiftパッケージ NativeUpdateSDK で、署名付きアセットのOTA更新、ロールバック、最低バージョンに対応します。
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# iOSネイティブ（Swift）

`NativeUpdateSDK`は、SwiftまたはSwiftUIで書かれたiOSアプリにNative Updateを導入します。Capacitorプラグインと同じアカウント、ライセンス、ダッシュボードを使います。

**更新できるもの：** アプリが読み込む画像、JSON設定、文言などをZIPにまとめた*アセットバンドル*です。コードは含まれません。App Store審査ガイドライン2.5.2はネイティブアプリによるコードのダウンロードを認めておらず、サーバーもiOSアプリへコードバンドルを提示しません。コードの変更はApp Storeのリリースとして公開し、最低バージョンで利用者をそこへ案内してください。

| パッケージ | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| バージョン | 1.4.0 |
| iOS | 16.0, Swift 5.9 |
| 依存パッケージ | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9。CryptoKit、Security、URLSessionはシステムに含まれます。 |

## インストール

Xcodeで**File → Add Package Dependencies**を選び、`https://github.com/aoneahsan/native-update-ios`を入力して、`NativeUpdateSDK`ライブラリをアプリのターゲットに追加します。`Package.swift`の場合：

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update-ios", from: "1.4.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update-ios")]),
]
```

パッケージは独自のプライバシーマニフェスト（`UserDefaults`、理由`CA92.1`）を含むため、アプリのプライバシーレポートにも反映されます。

## 起動する

起動時に一度だけ、どの画面も更新ファイルを読む前に初期化します。ここでコールドスタート時の検査（整合性、ロールバック、新しいバイナリ）を行います。

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

最初の画面が表示されて正常に動いたら、起動のたびに：

```swift
NativeUpdate.notifyAppReady()
```

## 更新されたファイルを読む

`file()`は有効なバンドルにある更新版を返し、バンドルに含まれない場合は`nil`を返します。そのときはアプリに組み込まれた版を使います：

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## 確認とダウンロード

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)`ならすぐに切り替わります。既定の`.nextStart`は、表示中の画面の下でファイルを変えることはありません。

## バンドルを公開する

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets`はZIPをファイルとして扱う指定です。CapacitorやReact Nativeのアプリに提示されることはなく、このパッケージにWebバンドルが提示されることもありません。

## 保証される動作

- **整合性：** SHA-256が一致し、公開鍵でRSA-SHA256署名を検証できたバンドルだけを使います。どちらもコールドスタートのたびに再確認します。署名を無効にできるのはデバッグビルドだけです。
- **安全性：** 展開時、フォルダの外へ出るエントリやサイズ上限（既定でダウンロード100 MB、展開後300 MB）を超えるものは拒否します。
- **ロールバック：** 新しいバンドルが2回のコールドスタート以内に`notifyAppReady()`へ到達しなければ元に戻され、その端末にそのバンドルが再び提示されることはありません。
- **新しいバイナリ：** App Storeからの更新で、以前のビルド向けのバンドルは廃止されます。
- **ディスク：** バンドルはバックアップ対象外のApplication Supportに置かれます。正常に起動した後は、有効なバンドル、そのロールバック先、準備済みのダウンロードだけが残ります。
- **差分ダウンロード：** 端末の現在のバージョンがサーバーに残っていれば、小さな`NUDELTA/1`パッチから現在のバンドルをもとに新しいものを再構築し、完全なダウンロードと同じ検証を行います。問題があれば完全なダウンロードに切り替わります。

## 最低バージョン {#update-floor}

起動時の`UpdateFloor.check(.coldStart)`と、アプリに戻ったときの`UpdateFloor.check(.resume)`が、iOSで許可する最低バージョンを読み取ります。それを下回ると、アプリはまず自身のアセット更新を試し、数回の起動のあいだ通知を表示してから端末を報告します。ブロックモードでは利用をブロックします。通知とブロック画面はアプリが描画し、`UpdateFloor.updateNow()`がApp Storeのページを開きます。

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

最低バージョンはダッシュボード、または`npx native-update floor set <app> --platform ios --min-version 2.0.0`で設定します。

## サンプルアプリ

リポジトリの`Example`は、このパッケージを使ったSwiftUIアプリです。有効なバンドル、確認、次回起動時または即時のダウンロード、最低バージョンの通知とブロックを試せます。

## エラーコード

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`（`NativeUpdateError.code`）。メッセージにファイルパスや鍵が含まれることはありません。
