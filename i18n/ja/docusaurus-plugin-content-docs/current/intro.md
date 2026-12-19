---
sidebar_position: 1
title: はじめに
description: native-updateはCapacitorアプリ向けのプラグインです。アプリを再ビルド・再提出せずに、JavaScriptバンドルのOTA更新、アプリ内のストア更新案内、ネイティブのレビュー案内を届けます。
keywords: [Capacitor, native-update, OTA, ライブ更新, ホットリロード, アプリ更新, アプリ内更新, アプリ内レビュー, CodePushの代替]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# はじめに

**`native-update`は、ウェブバンドルのOTA更新、ストア更新の確認、ネイティブのレビュー案内、バックグラウンド確認を提供するCapacitorプラグインです。** 既存のネイティブアプリと互換性があるウェブアセットなら、バイナリの再ビルドなしで届けられます。ネイティブコードの変更には新しいストア版が必要です。ホスト型サービスにも、公開HTTP契約を実装した独自サーバーにも接続できます。

パッケージはnpmの[`native-update`](https://www.npmjs.com/package/native-update)で公開され、Native Updateチームが開発・保守しています。4.1.2以降には独自のNative Update Licenseが適用され、それ以前のバージョンには公開当時のライセンスが引き続き適用されます。

Capacitor以外を使っていますか？ 同じアカウント、プラン、ダッシュボードで[React Native SDK](/frameworks/react-native)、[Flutter SDK](/frameworks/flutter)、[Android](/frameworks/native-android)と[iOS](/frameworks/native-ios)のネイティブSDKも利用できます。どのプラットフォームで何を更新できるかは、各ガイドに記載しています。

## できること

| 機能 | 置き換えられるもの | 概要 |
|---|---|---|
| **ライブOTA更新** | CodePush／EAS Update／cap-go.com | JavaScriptとアセットのバンドルをインストール済みアプリへ配信。チャネル、署名、ロールバックに対応します。 |
| **アプリ内のストア更新** | `itunes.apple.com`や`play.google.com`を自分で確認する処理 | Google Playのアプリ内更新とiOS App Storeのバージョン確認を、1つのAPIで扱います。 |
| **アプリ内レビューの案内** | 独自実装の`SKStoreReviewController`とPlay Coreラッパー | 適切なタイミングでネイティブのレビュー画面を表示し、初期設定で過度な表示を抑えます。 |
| **バックグラウンド更新** | 独自実装のWorkManager・BGTaskSchedulerスケジュール | 電池とネットワークの状態を考慮して静かに更新を確認し、必要に応じて通知します。 |

公開APIからこれらの機能を利用できます。設定や動作にはAndroid、iOS、Web間で違いがあるため、公開前に対象プラットフォームと[設定リファレンス](/reference/sdk/core/config)を確認してください。

## 対象となる方

- **Capacitorアプリのチーム：** Microsoftの非推奨となったApp Centerに依存せず、Capacitor 9でCodePush型のOTA更新を使いたい場合。
- **React、Vue、Angular、素のJavaScriptを使うCapacitorアプリ：** SDKはフレームワークに依存しません。使用例はフレームワーク別です。
- **独自の更新サーバーを運用したいチーム：** HTTP契約をすべて公開しており、CLIでこの契約に応える小さなExpressサーバーを生成できます。
- **ホスト型サービスを使いたいチーム：** 同じSDKを1つの設定変更で[Native Updateサービス](https://nativeupdate.aoneahsan.com)へ接続できます。

## 対象外のこと

誤解を避けるため、対応しない範囲も明記します。

- **CodePushの完全な互換品ではありません。** HTTP契約が異なります。[移行ガイド](/how-to/migrate-from-codepush)をご覧ください。
- **SDKだけでは動作しません。** SDKは仕組みの半分で、もう半分はホスト型のNative Updateサービス、または公開契約を実装した独自サーバーです。
- **ネイティブバイナリを直接インストールしません。** ここでいう「アプリの更新」は、App StoreやPlay StoreからOSにバイナリを更新してもらう案内です。ユーザーに代わってAPKをダウンロード・インストールするものではありません。
- **App StoreやPlay Storeの審査を置き換えません。** OTAは既存アプリと互換性があるウェブアセット向けです。ネイティブコードの変更にはストア版の提出が必要です。配信する機能と内容について、各ストアの現行ルールを確認してください。

## 60秒でわかる構成

```mermaid
flowchart LR
    A[Capacitorアプリ] -- 更新を確認 --> B[更新サーバー]
    B -- バンドルのURL --> A
    A -- ダウンロードと署名検証 --> A
    A -- WebViewを再読み込み --> A
    C[CLI: バンドル作成・署名・公開] --> B
    D[ダッシュボード] --> B
```

1. CLIはビルド済みのウェブアプリ（`dist/`、`build/`など）からバンドルを作り、開発用ファイルを除き、秘密鍵で署名してアップロードします。
2. アプリは起動時や復帰時に `NativeUpdate.checkForUpdate()` を呼び、利用可能なバンドルを確認します。ネイティブのバックグラウンドワーカーも OS のスケジュールで更新の有無を確認できますが、アプリを閉じている間に JavaScript の更新フローを実行するわけではありません。
3. 利用可能なバンドルをインストールするには、`checkForUpdate()`、`downloadUpdate()`、`applyUpdate()`の順に呼び出します。プラグインはHTTPSでダウンロードし、適用前に端末上でチェックサムと公開鍵による署名を検証します。

## 次に読むページ

- **初めての場合：** [インストール](/getting-started/installation)の後、[クイックスタート](/getting-started/quick-start)（5分）へ。
- **インストール済みの場合：** [ライブ更新](/reference/sdk/live-update/overview)、[アプリ更新](/reference/sdk/app-update/overview)、[アプリ内レビュー](/reference/sdk/app-review/overview)、[バックグラウンド更新](/reference/sdk/background-update/overview)のリファレンスへ。
- **バックエンドを選ぶ場合：** [バックエンドの概要](/backend/overview)へ。

---

## よくある質問

### `native-update`はCodePushの代替ですか？

はい。Microsoft App CenterのCodePushは、JavaScriptバンドルをダウンロード、検証、差し替える仕組みを提供していました。`native-update`はCapacitor 9で同じ流れを提供し、自分で管理できるHTTP契約を公開しています。

### Capacitor 7や6でも動きますか？

現在のメジャーバージョン（`v5.x`）にはCapacitor 9が必要です。`package.json`のプラグインのピア依存は`@capacitor/core ^9.0.0`です。v5はそれ以前のメジャーバージョンに対応しません。アプリのネイティブシェルをアップグレードするまでは、対応する以前のNative Updateメジャーバージョンを使ってください。Capacitor 8 では `native-update@^4.4.7` を使用してください（npm タグは `capacitor8`）。

native-update 4.x（Capacitor 8）に提供されるのは、2027年2月14日までのセキュリティ修正だけです。それ以降のリリースはありません。Capacitor 9 と native-update 5 をご利用ください。

### 料金は？

npmパッケージはNative Update Licenseの下で、自分で作るアプリへ無料でインストール・利用できます。[nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com)のホスト型サービスにはFreeと有料プランがあり、料金ページに掲載されています。公開契約を実装した独自サーバーを指定することもでき、切り替えは設定1つです。

### AppleとGoogleは、これを使うアプリを承認しますか？

承認の可否はAppleとGoogleがアプリやリリースごとに判断します。SDKは既存アプリ内の互換性があるウェブアセットを更新する設計ですが、承認を保証しません。ネイティブの機能を変えるには新しいバイナリ版が必要です。[App Store審査ガイドライン](https://developer.apple.com/app-store/review/guidelines/)と[Google Playポリシー](https://play.google.com/about/developer-content-policy/)で用途を確認してください。

### バンドルに署名できますか？

はい。v5では署名付き更新が初期設定で必須です。CLIには`keys generate`、`bundle sign`、`bundle verify`があります。すべての署名と検証はRSA-SHA256（SHA-256を使うRSASSA-PKCS1-v1_5）で、RSAの2048ビットと4096ビットの鍵に対応します。端末側の検証はバンドルを読み込む前に行われます。

### 不具合のある更新を戻すには？

`NativeUpdate.reset()`はデバイスを、App StoreまたはPlay Storeから入れたアプリ本体に同梱されたバンドルへ戻します。ダッシュボードやAPIでバンドルを無効にすると、新たなダウンロードを防げます。ただし、すでにインストールしたデバイスはリセットされません。それらのデバイスにはローカルの`reset()`か修正版リリースが必要です。起動失敗による自動ロールバックでも、以前の正常なバンドルへ戻る場合があります。

### ソースコードはどこですか？

Native UpdateはSaaS製品で、オープンソースではありません。コンパイル済みコードと型定義を含む公開パッケージは[npm](https://www.npmjs.com/package/native-update)にあります。製品のソースコードは非公開で、このドキュメントサイトが公開リファレンスです。

---

<div className="nu-author-card">
<strong>Native Updateについて</strong>

Native UpdateとこのドキュメントはNative Updateチームが開発・保守しています。質問や足りない情報があれば、<a href="https://nativeupdate.aoneahsan.com/contact">お問い合わせページ</a>からお知らせください。
</div>
