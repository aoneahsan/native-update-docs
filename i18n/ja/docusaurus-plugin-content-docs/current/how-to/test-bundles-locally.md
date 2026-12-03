---
sidebar_position: 6
title: リリース前に OTA バンドルをテストする
description: 署名済みバンドルをローカルで検証し、メタデータを確認して、テストチャンネルで確認・ダウンロード・適用を試す手順。
keywords: [native-update ローカルテスト, bundle verify, OTA テストチャンネル, Capacitor バンドルテスト]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# リリース前に OTA バンドルをテストする

まず CLI で署名をローカル検証し、次にホスト型サービスのテストチャンネルとインストール済みアプリで端末の更新フローを試します。`native-update server start` は内容確認用のサーバーです。その `/api/latest` 応答は SDK の `/v1/updates/check` 契約とは**異なる**ため、`serverUrl` をこのサーバーに向けても OTA インストールはテストできません。

## 1. 署名済み ZIP を検証する

Web ビルドからバンドルを作成して署名し、アプリバイナリに設定した公開鍵で検証します。

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

検証が成功すれば、アーカイブの署名がその公開鍵と一致したことが分かります。JavaScript が動くこと、サーバーが正しいバンドルを選ぶこと、端末がインストールできることまでは証明しません。

## 2. ローカルのバンドルディレクトリを確認する

CLI のディレクトリ一覧とメタデータのルートを確認する場合は、次を実行します。

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

ローカルの HTTP クライアントで `GET /health`、`GET /api/bundles`、`GET /api/latest?channel=test`、`GET /bundles/<filename>` を確認します。このサーバーには、認証付きの v5 更新確認と端末に紐付いた署名付きダウンロードの仕組みがありません。localhost だけで使い、端末向け更新サーバーにはしないでください。

## 3. 実際の端末フローを試す

署名済みバンドルを、ホスト型サービスまたは現在の [API 契約](/backend/api-contract)を実装したバックエンドの**テストチャンネル**に公開します。そのチャンネル、サーバー URL、アプリ ID、API キー、署名公開鍵を設定したテストビルドをインストールします。更新サーバーには HTTPS を使ってください。

端末では、次の順にフォアグラウンドメソッドを呼びます。

1. `checkForUpdate()` でテスト用バンドルが利用可能か確認する。
2. 利用可能なバンドルを `downloadUpdate()` で取得し、その結果を確認する。
3. ダウンロード済みバンドルの ID を指定して `applyUpdate()` を呼ぶ。
4. 新しいバンドルでアプリが描画された後、通常の準備完了地点で `notifyAppReady()` を呼ぶ。

ネイティブの `sync()` は更新の有無を確認するだけです。ダウンロード、ステージング、適用、起動確認は行いません。成功する更新と、署名が間違っていて拒否されるバンドルの両方を試してください。拒否を試すバンドルは本番チャンネルへ出さないでください。

Android では `adb logcat` とアプリの画面、iOS では Xcode の端末ログを確認します。適用・再起動後にアプリ内で実行中のバンドル版を調べ、可能ならサーバーのインストール記録も確認してください。ネイティブの適用とロールバックは端末でのテストが必要です。CLI の署名検証や Web プレビューだけでは確認できません。

## 関連ページ

- [CLI の `server start`](/reference/cli/server-start)
- [最初の OTA 更新](/tutorials/first-ota-update)
- [Live Update メソッド](/reference/sdk/live-update/methods)

## 管理者

[Native Update チーム](/about)がこのガイドを管理しています。
