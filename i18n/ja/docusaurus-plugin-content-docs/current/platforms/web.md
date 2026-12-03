---
sidebar_position: 3
title: Webプラットフォームガイド
description: Native Updateのブラウザーでの動作と、公開済みWebアプリが新しいビルドを受け取る仕組み。
keywords: [native-update Web, Capacitor Web, サービスワーカー更新, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Webプラットフォームガイド

ブラウザーではAndroidやiOSのブリッジではなく、プラグインのWeb実装を使います。Webでの開発・公開中も共通のアプリコードからメソッドを呼べますが、更新の経路はネイティブOTAと異なります。

## 更新の確認

Webの`getLatest()`は、現在のサービスワーカー登録に待機中のワーカーがあるか調べます。`checkForUpdate()`は通常の更新有無の形式でその結果を返します。`sync()`は登録に更新を要求し、待機中のワーカーがあれば`SKIP_WAITING`を送り、`UPDATE_AVAILABLE`を返します。ネイティブバンドルのZIPを取得・展開することはありません。

ブラウザーの新しいアセットはWebのデプロイによって届きます。キャッシュしないPWAワーカーは、新しいビルドが準備できたとき、開いているタブの制御を引き継げます。アプリはページを強制的に再読み込みせず、必要なデータを再取得してください。ワーカーの登録はWebアプリ自身の起動処理で行います。`setInterval`で更新を定期確認したり、ブラウザーの`sync()`がネイティブバンドルをインストールすると考えたりしないでください。

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // The app's service worker handles takeover; refresh data as needed.
}
```

## そのほかのブラウザーメソッド

`current()`、`list()`、`set()`、`delete()`はSDKとの互換性のため、ブラウザー側にバンドル一覧を保ちます。ローカルに保存されますが、デプロイ済みのWebファイルを置き換えるものではありません。`notifyAppReady()`は現在の模擬バンドルを正常と記録します。`reload()`はホストアプリが明示的に呼んだ場合にページを再読み込みします。

Webの`getAppUpdateInfo()`はアプリストア版の更新なしを返します。`performImmediateUpdate()`、`startFlexibleUpdate()`、`completeFlexibleUpdate()`は使えません。`requestReview()`はネイティブのストア評価画面を表示できず、結果の`shown`と`displayed`は`false`です。Webから評価ページを開く必要があれば、アプリ固有のストアリンクを用意してください。

`configure({ config })`はプラグインの設定形式を受け取ります。更新サーバーURLを使う場合はHTTPSが必要です。機密性のあるキーはブラウザーのセッション間で保存されないため、初期化するたびに渡してください。`getSecurityInfo()`はセキュリティ設定を返し、鍵のフィンガープリントは返しません。

## 適切な経路をテストする

Webでは、実際のビルド成果物を配信し、新しいデプロイに対するサービスワーカーとネットワーク応答を確認してください。AndroidとiOSのバンドルのダウンロード、署名検証、有効化、起動失敗時のロールバックはネイティブビルドでテストします。CLIの`server start`は確認用のメタデータを配信するだけで、v5デバイス向けの更新バックエンドではありません。

プラットフォーム間の契約は[Live Updateメソッド](/reference/sdk/live-update/methods)と[Background Updateの概要](/reference/sdk/background-update/overview)を参照してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
