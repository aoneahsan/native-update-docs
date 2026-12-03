---
sidebar_position: 2
title: ホワイトラベルライセンスの提供内容
description: ライセンス対象の2つの部分、ダッシュボードと更新サーバー、利用者のアプリ内のnative-updateプラグインとCLI、およびNative Updateチームの運用範囲。
keywords: [ホワイトラベルOTAダッシュボード, ホワイトラベル更新サーバー, native-updateプラグインライセンス, 制作会社向けCapacitor OTA]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# ホワイトラベルライセンスの提供内容

ライセンスには、[料金ページ](https://nativeupdate.aoneahsan.com/white-label/pricing)で選んだ部分が含まれます。現在は2つあります。

## ダッシュボードと更新サーバー

お客様の名前で運用する、Native Updateのホスト型サービスです。

- **お客様のドメイン。** ダッシュボードと更新APIを、`releases.your-company.com`や`updates.your-company.com`など選んだドメインで提供します。どちらもHTTPSを使います。
- **お客様の名前と色。** ダッシュボード、ログインページ、送信メールにロゴ、製品名、色を反映します。
- **お客様の利用者のアカウント。** 利用者はログインし、アプリの作成、署名付きバンドルのアップロード、割合を指定した配信、起動失敗の確認、必要な場合の新規配信停止をNative Updateと同じように行えます。すでにリリースを実行中の端末は、修正版の更新または端末でのリセットまでそのまま使い続けます。アプリとリリースはお客様の環境に保存されます。
- **ホスティングとリリース。** 当社がサーバーをホストし、各Native Updateリリースを適用して監視します。

## プラグインとCLI {#plugin-and-cli}

利用者のアプリに組み込む部分です。

- npmから同じ`native-update`パッケージをインストールし、お客様のサーバーを指定します。

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- CLIから`--server`または`NATIVE_UPDATE_SERVER`を指定し、CIでお客様のサーバーへリリースを配信します。

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- パッケージは引き続き元の名前で公開します。ライセンスによって名前を変えたり、コピーを公開したりはしません。

ライブ更新で配信できるのはウェブ層の変更です。ネイティブの変更には引き続きストアでの公開が必要です。名前を変えても、この範囲は変わりません。

## 含まれないもの

- ソースコード。[買い取り](https://nativeupdate.aoneahsan.com/white-label/buyout)の場合にのみ提供します。
- お客様専用の変更。[個別開発](https://nativeupdate.aoneahsan.com/white-label/custom-work)として別途お見積もりします。
- ドメインや追加した有料サービスなど、お客様自身が選ぶ費用。
