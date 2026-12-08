---
sidebar_position: 1
title: App Review — 概要
description: native-updateのApp Review APIは、Google Play In-App ReviewとApple SKStoreReviewControllerを共通のインターフェースで使い、既定の間隔制限で評価依頼の機会を守ります。
keywords: [native-update App Review, Capacitorアプリ内評価, SKStoreReviewController, Play In-App Review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — 概要

**`native-update`のApp Review APIは、AndroidではGoogle PlayのIn-App Review、iOSでは`SKStoreReviewController`のネイティブ評価画面を適切な時点で要求します。OS側の回数制限に加え、プラグインも既定で間隔を制御します。** 四分野のうち最も小さく、メソッドは二つだけです。しかし依頼のタイミングは重要です。両ストアとも依頼できる回数を制限するため、適切でない時点で呼ぶと機会を失います。

このページでは全体像を説明します。詳細は次を参照してください。

- [メソッド](./methods.md) — `requestReview()`と`canRequestReview()`
- [設定](./config.md) — `AppReviewConfig`の各フィールド

## App Reviewを使う場面

| やりたいこと | 適しているか | 備考 |
|---|---|---|
| アプリ内で利用者に評価を依頼する | ✅ はい | ネイティブの評価画面を使い、ブラウザーへ移りません。 |
| ストアページでレビューを書いてもらう | ⚠️ 場合による | アプリ内の評価画面が使えない場合に備え、[設定](./config.md)で`webReviewUrl`を指定します。 |
| 起動直後に5つ星評価を依頼する | ❌ いいえ | 両ストアとも早すぎる依頼は避けるべきです。既定の「インストールから7日、起動3回」という条件には理由があります。 |
| 毎回の更新後に依頼する | ❌ いいえ | Appleは**365日あたり3回**までに制限します。機会を浪費しないでください。 |
| 満足している利用者にだけ依頼する | ✅ はい | `customTriggers`を使い、NPSが9以上、オンボーディング完了など、アプリ固有の良好な体験の後に`requestReview()`を呼びます。 |

## プラットフォームごとの動作

| 項目 | Android（Play In-App Review） | iOS（`SKStoreReviewController`） |
|---|---|---|
| ネイティブの評価画面 | アプリ上のシート | アプリ内のモーダルシート |
| OSによる回数制限 | 数日単位の制限。Googleは正確な回数を公開していません | 利用者ごとに**直近365日で3回** |
| 実際に画面が表示されたか | **判定不可**。Play APIは利用者に見えたかを返しません | 同様。AppleのAPIも表示結果を返しません |
| 開発時の確認 | Play経由で配信されたテストビルドを実機で使う | 開発用ビルドを実機で使う。表示するかはOSが決めます |
| Webでの代替 | `webReviewUrl`を新しいタブで開く | `webReviewUrl`を新しいタブで開く |

「表示されたか分からない」点は誤解しやすいところです。両プラットフォームとも実際の表示を知らせません。ネイティブ結果の`shown`（互換性のための別名は`displayed`）はプラットフォームへの要求が完了したことを示し、シートが画面に出た証明にはなりません。

## Appleの365日あたり3回の制限

iOS自身が`SKStoreReviewController.requestReview`を制限し、利用者が一つのアプリで見られる評価依頼は**直近365日で最大3回**です。3回に達すると、古い依頼が期間外になるまで、その後の呼び出しは通知なく無視されます。表示されたのか、iOSに無視されたのかを判定するAPIはありません。

そのため、**反射的に`requestReview()`を呼ばないでください。** 購入完了、ステージ達成、良好なNPS回答、オンボーディング完了など、利用者が満足している可能性の高い出来事を基準にします。

## プラグインによる既定の間隔制限

OS側の制限に加え、プラグインも既定で間隔を制御します。[設定](./config.md)から変更できます。

| 制限 | 既定値 | 理由 |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | Appleはインストールから最初の週に依頼しないことを推奨しています。 |
| `minimumDaysSinceLastPrompt` | `90` | Appleの四半期程度の間隔に合わせ、直近の呼び出しがiOSに無視された場合でも依頼を控えます。 |
| `minimumLaunchCount` | `3` | インストール直後に離脱した利用者を除きます。 |

いずれかを満たさなければ[`canRequestReview()`](./methods.md#canrequestreview)は`allowed: false`と`canRequest: false`を含むオブジェクトを返します。`requestReview()`の前にその結果を確認してください。

## 動作の流れ

```mermaid
sequenceDiagram
    participant App as Capacitorアプリ
    participant SDK as native-update SDK
    participant Plat as Play / iOS
    Note over App: 利用者が良好な体験を完了
    App->>SDK: canRequestReview()
    alt すべての条件を満たす
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: ネイティブの評価画面を要求
        Plat-->>SDK: 不透明なOK（表示結果は分からない）
        SDK-->>App: { shown: true, displayed: true }
    else 間隔制限中
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## 導入時に必要なこと

1. **利用者が満足した場面を選ぶこと。** 起動時、画面遷移時、無作為なタイマーでは呼ばないでください。支払いの成功、レベル達成、同期の完了、NPSで9以上の回答など、良好な体験の後に呼びます。
2. **先に`canRequestReview()`を呼ぶこと。** 結果の`allowed`（互換フィールドの`canRequest`でも可）を確認し、`false`ならネイティブへの要求を省きます。
3. **Web向けの代替先（`webReviewUrl`）。** Web、キオスク端末、Play Servicesがないデバイスなど、アプリ内評価画面を使えない場合に備えます。

## よくある質問

### 開発中はどうテストしますか？

**Android：** Play経由で配信されたテストビルドを実機で使います。**iOS：** 開発用ビルドを実機で使います。要求が成功してもシートが表示されたとは限りません。[設定](./config.md)の`debugMode: true`は、開発中にプラグイン自身の間隔制限を解除するだけで、OSの規則は変えません。

### デバイスに評価画面が出ない理由は？

よくある原因は次のとおりです。

1. インストールから7日以内に呼んでいる（既定の`minimumDaysSinceInstall`）。
2. そのデバイスでAppleの365日あたり3回の上限に達している。
3. Play Servicesがない（GMSなしのAndroidエミュレーター、Huawei、F-Droidなど）。
4. 利用者がデバイス設定でアプリ内評価を無効にしている。

ネイティブ呼び出しが成功すると`shown: true`が返る場合がありますが、実際にシートが出たかは検出できません。

### ネイティブ評価画面の前に独自の評価UIを表示できますか？

できます。高評価・低評価のボタンやNPSの画面を用意し、好意的な回答の後だけ`requestReview()`を呼ぶ方法があります。満足していない利用者への依頼を避け、ストア側の回数枠を守れます。

### ストア掲載のレビュー数に影響しますか？

ネイティブの評価画面は、ストア掲載にレビューを投稿する画面と同じです。表示された画面から利用者が評価を送れば、掲載側に反映されます。

### App Update APIとの関係は？

独立した機能です。App Reviewは現在のアプリ本体の**評価**を依頼し、App Updateは新しいアプリ本体への**更新**を促します。必要なら同じ利用セッションで両方を使えますが、状態は共有しません。

### 評価画面を翻訳できますか？

ネイティブの画面はデバイスの主な言語に合わせてOSが表示します。アプリ側で翻訳を用意する必要はありません。

---

<div className="nu-author-card">
Native Updateチームによるリファレンスです。根拠となる型定義はプラグインリポジトリの<code>src/definitions.ts</code>です。
</div>
