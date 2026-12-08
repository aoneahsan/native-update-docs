---
sidebar_position: 4
title: アーキテクチャ
description: native-updateのCLI、バックエンド、SDK、プラットフォーム固有のモジュール、ストレージの層を図で説明します。ビルド時、配信時、実行時のデータの流れをMermaid図で示します。
keywords: [native-updateアーキテクチャ, OTAシステム構成, Capacitor Live Update図, native-updateデータフロー, OTAの信頼境界]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# アーキテクチャ

`native-update`の構成はCLI、SDK、バックエンド、オブジェクトストアと比較的小規模です。ただしデータはいくつかの信頼境界を越え、どの時点で何と通信するかが障害の理解に重要です。このページではビルド時、配信時、実行時の流れと、それらに共通する信頼境界を四つの図で説明します。

図は[Mermaid](https://mermaid.js.org/)を使用しています。ドキュメントサイトでプラグインが有効ならページ内に表示されます（Docusaurusでは`@docusaurus/theme-mermaid`を使用）。

## 構成要素

五つの要素がそれぞれ一つの役割を持ちます。要素間の境界は意図的です。

**CLI**は開発マシンとCIで動き、バンドル化、署名、検証を行います。デバイスでは動かず、アプリの実行時にバックエンドと通信することもありません。仕事はビルド時に行う準備です。

**バックエンド**はホスト型Native Updateサービス、または同じ契約を実装する独自サーバーです。リリースのメタデータ（チャネルごとの現行バンドル）、認証（デバイス用APIキーとダッシュボード用のサインインセッション）、分析記録を管理します。

**オブジェクトストア**にはバンドルZIPのバイト列を置きます。ホスト型サービスはFilesHubを使います。独自サーバーならS3、R2などのオブジェクトストアやローカルディスクを使えます。通常のデバイスへの配信は短命な署名付きバックエンド経路を通ります。ホスト型FilesHubのオブジェクトは公開されているため、直接のオブジェクトURLが知られると、この経路の外からも読み取れます。

**デバイス側SDK**はCapacitorアプリ内で動くJavaScriptとネイティブコードです。バックエンドへの問い合わせ、オブジェクトストアからのダウンロード、検証、準備、適用を行います。TypeScript層の`src/web.ts`はWebView内で動き、AndroidのKotlin層は`android/src/main/java/com/aoneahsan/nativeupdate/*.kt`、iOSのSwift層は`ios/Plugin/*.swift`にあります。

**ダッシュボード**は運用担当者がバンドルをアップロードし、配信率を管理して分析を見る`website/`のWeb画面です。SDKと同じバックエンドですが、別のエンドポイント（`/api/dashboard/*`と`/api/v1/*`）と別の認証方式（APIキーではなくFirebase IDトークン）を使います。

## ビルド時の流れ — デバイスへ届く前

```mermaid
flowchart LR
    DEV[開発者のコード]
    CI[CIランナー]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(CIの秘密情報:<br/>秘密鍵)]
    OUT[署名済みバンドル<br/>+ .sigファイル<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|有効なら終了コード0| OUT
```

CIは開発者のソースから静的Webバンドルをビルドし（`yarn build`）、三つのCLI手順を実行します。`bundle create`はZIP、メタデータ、SHA-256チェックサムを作ります。`bundle sign`はCIのシークレット管理領域から秘密鍵を読み、`.sig`を作ります。秘密鍵はリポジトリに入りません。`bundle verify`は公開前の確認です。リポジトリの公開鍵とCIの秘密鍵が対応していなければ失敗し、壊れたバンドルの公開を防ぎます。

出力される成果物は署名済みZIP、`.sig`、JSONメタデータの三つです。デプロイに必要なファイルはこれだけです。

## 配信時の流れ — CIがバンドルを公開するとき

```mermaid
sequenceDiagram
    autonumber
    participant CI as リリース CLI
    participant BE as バックエンドAPI
    participant DB as データベース<br/>（buildsテーブル）
    participant OS as オブジェクトストア<br/>（FilesHub/S3/Drive）
    participant DASH as ダッシュボード

    CI->>BE: 管理 API にアップロード<br/>{署名済みバンドル、メタデータ、nu_pat トークン}
    BE->>BE: アップロードしたバイト列をハッシュ化し、メタデータを検証
    BE->>OS: バンドルを送信<br/>visibility=public
    OS-->>BE: 保存URLとID
    BE->>DB: ビルド行を追加<br/>(version, channel, storage_path,<br/>checksum, signature, is_active)
    DB-->>BE: build_id
    BE-->>CI: アップロードジョブを受理<br/>CLI が結果を待つ
    Note over DASH: 担当者がダッシュボードを開く
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: ビルドの行
    BE-->>DASH: ビルド一覧を表示
```

管理 API へのアップロードでは成果物をハッシュ化し、メタデータを検証し、設定したオブジェクトストアにバイト列を保存してビルド記録を作ります。CLI は管理アクセストークンを使います。端末のアプリ API キーではビルドを公開できません。呼び出し元が署名を指定した場合、ホスト型バックエンドはその公開鍵を持たないため署名を検証せず記録します。インストール済みアプリが有効化前に検証します。

二つの点に注意してください。第一に、現在の更新成果物はFilesHubの公開オブジェクトです。通常のダウンロードは認証と記録を行う短命の署名付きバックエンド経路を通りますが、FilesHubの直接URLが漏れれば、その経路を通らずに読み取れます。バンドルの署名が守るのは整合性であり、バイト列へのアクセスではありません。第二に、インストール済みアプリは有効化前に署名を検証します。呼び出し元から署名が送られなかった場合は、バックエンドが設定済みの鍵で署名できますが、呼び出し元の公開鍵を持たないため、その署名はバックエンドでは検証できません。

## 実行時の流れ — デバイスが起動するとき

起動から新しいバンドルの表示まで、SDKは次の順に処理します。

```mermaid
sequenceDiagram
    autonumber
    participant APP as アプリのコード
    participant SDK as native-update SDK
    participant BE as バックエンドAPI
    participant OS as オブジェクトストア
    participant FS as ローカルファイルシステム

    Note over APP,FS: アプリ本体からの初回起動
    APP->>SDK: NativeUpdate.configure({...})
    SDK->>FS: 準備済みバンドルを確認
    FS-->>SDK: なし（初回）
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET /api/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: 更新のメタデータ
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>OS: GET <signed downloadUrl>
    OS-->>SDK: バンドルZIPを送信
    SDK->>SDK: SHA-256照合（不一致なら拒否）
    SDK->>SDK: アプリ内の公開鍵で<br/>RSA-SHA256署名を検証
    SDK->>FS: 検証済みバンドルをREADYとして保存
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: 検証済みバンドル
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: 次回コールドスタート向けに印を付ける
    Note over APP,FS: アプリのプロセスが終了し、利用者がコールドスタートする
    APP->>SDK: NativeUpdate.configure({...})
    SDK->>FS: 保留中のバンドルのパスを読む
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: /bundles/1.4.0/から<br/>WebViewのルートを読み込む
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: 1.4.0をpendingからverifiedに変更
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

この例では、バンドルを次回コールドスタート向けに準備します。最初の起動で確認、ダウンロード、検証を行い、二度目の起動で適用します。`notifyAppReady()`が新しいバンドルの正常な描画を確認します。確認がないコールドスタートが2回続くとロールバックします。すぐに適用するには、ダウンロード後に`applyUpdate(bundle.bundleId)`を呼びます。現在の利用セッションで再読み込みされます。

## 信頼境界

各要素の境界を知ると、どの侵害が何に影響するかを判断できます。

```mermaid
flowchart TB
    subgraph TRUSTED[あなたが管理する領域]
        DEV[開発マシン]
        CI[CIランナー<br/>+ シークレット管理]
        BE[バックエンドサーバー]
        DB[データベース]
    end

    subgraph SEMI[あなたが運用し、外部から接続される領域]
        OS[オブジェクトストア]
    end

    subgraph DEVICE[利用者のデバイス]
        APP[アプリのWebView]
        NATIVE[Capacitorのネイティブ層]
    end

    subgraph HOSTILE[信頼できない環境]
        NET[ネットワーク<br/>ISP、Wi-Fi、キャプティブポータル]
    end

    DEV -->|コードをpush| CI
    CI -->|署名済みバンドルと.sig| BE
    BE -->|メタデータを書き込む| DB
    BE -->|バイト列を保存| OS
    BE -->|API契約| NET
    OS -->|署名付きURLでバイト列を配信| NET
    NET -->|HTTPSで保護したデータ| APP
    APP -->|ブリッジ呼び出し| NATIVE
```

「管理する領域」と「外部から接続される領域」の境界はストレージにあります。公開FilesHubオブジェクトのURLが知られれば、直接読み取れます。短命の署名付きバックエンド経路は通常のダウンロードを守り、バンドル署名はデバイスが改ざんされたデータを拒否するために使います。どちらも、漏れた公開オブジェクトURLを非公開にはできません。

ネットワークとデバイスの境界はHTTPSと任意の証明書ピンニングです。ピンニングがなければ、ドメインに対する有効なTLS証明書を持つネットワーク運用者は通信を途中で変更できます。[SDKリファレンス → セキュリティ → 証明書のピンニング](/reference/sdk/security/certificate-pinning)を使うと、固定したハッシュに一致しない証明書のサーバーをSDKが拒否します。別のCAから発行された有効な証明書でも通りません。

デバイス内のWebViewコードとCapacitorのネイティブ層の境界はCapacitorブリッジです。ネイティブ層はファイルシステム、通信、BGTaskSchedulerやWorkManagerなどのOS APIを呼び、JS層はプラグインメソッドでネイティブ層と通信します。JSからネイティブへのアクセスはプラグインが公開する範囲に限られます。これは`native-update`固有ではなく、Capacitorの性質です。

## 各部分のバージョン関係

独立して更新されるものが二つあります。

**デバイス側SDKのバージョン**は、最後のアプリストア版のビルドに使った`native-update` npmパッケージで決まります。npmパッケージを更新して`yarn build`を実行しても、バンドルは変わりますがSDKは変わりません。SDKを利用者へ届けるにはアプリストア版の公開が必要です。そのためAPIの互換性が重要です。SDKの小さな修正でも、デバイスに届くにはストアの更新手順を通ります。

**バックエンドのバージョン**は、独自サーバーを再デプロイしたとき、またはホスト型サービスが更新されたときに変わります。通信契約は、利用中の各SDKバージョンが期待する内容をすべて含む必要があります。古いSDKが読まない新しいフィールドは問題になりませんが、期待するフィールドが欠けると動かなくなります。

つまり、バックエンドは利用者のデバイスでまだ使われている最古のSDKバージョンにも対応する必要があります。通常のアプリでは過去6～12か月のストア版が対象になります。更新頻度が低い企業向けアプリでは、数年前の版が残る場合もあります。通信契約を変える前に計画してください。[API契約](/backend/api-contract)を参照してください。

## 次に読むページ

- [OTA更新の仕組み](./how-ota-updates-work.md) — 図に示した流れを順に説明します。
- [セキュリティモデル](./security-model.md) — この構成が防ぐ脅威。
- [バックエンド → API契約](/backend/api-contract) — SDKとバックエンドの正確な通信形式。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
