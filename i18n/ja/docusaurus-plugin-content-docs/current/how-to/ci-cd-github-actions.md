---
sidebar_position: 3
title: CI で OTA バンドルを準備する
description: CI で OTA バンドルをビルド・署名・検証し、権限を分けたリリース手順で公開する方法。
keywords: [native-update CI, GitHub Actions OTA, Capacitor バンドル署名]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# CI で OTA バンドルを準備する

CI ジョブでは、コミットごとに公開することなく Web バンドルをビルド、署名、検証できます。リリースは明示的な別の段階にしてください。ビルドの成功は端末での動作を証明しません。本番 OTA の前にテストチャンネルで確認します。

このガイドでは GitHub Actions の用語を使いますが、手順はほかの CI でも同じです。署名用秘密鍵、管理トークン、アプリ API キーをリポジトリやビルドログに置かないでください。

## 認証情報と用途

| 認証情報 | 使用する場所 | 用途 |
|---|---|---|
| 署名用秘密鍵 | 信頼された署名ジョブ | バンドル ZIP に署名します。アプリには含めません。 |
| 署名用公開鍵 | アプリのビルドと検証ジョブ | ZIP を検証し、初期化時にアプリへ渡します。 |
| `NATIVE_UPDATE_TOKEN` | リリースジョブ | `native-update deploy` 用の管理アクセストークン。 |
| アプリ API キー | インストール済みアプリ | `/v1/updates/check` を許可します。管理者の配布操作には使えません。 |

秘密鍵と管理トークンは CI の秘密情報ストアに保存し、リリースジョブだけが使えるようにします。`bundle verify` で使う公開鍵は、対象アプリバイナリに組み込んだものと一致させてください。署名鍵を変えるには新しいバイナリが必要です。[署名鍵の更新](./rotate-signing-keys.md)を参照してください。

## ビルドと検証

ローカルでも CI でも同じ CLI コマンドを使います。Web の出力先が `build/` や `www/` の場合は、実際のディレクトリに置き換えてください。

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

署名済み ZIP はアクセスを制限したビルド成果物として保管します。検証で鍵の不一致やアーカイブの変更を検出できますが、アプリの実行時の動作は試せません。

## テストチャンネルに公開する

署名済み成果物がローカルの検証を通ったら、`NATIVE_UPDATE_TOKEN` を持つリリースジョブからアップロードします。

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

署名公開鍵を信頼するテスト用バイナリをインストールします。端末で `checkForUpdate()`、`downloadUpdate()`、`applyUpdate()` を順に呼び、新しいバンドルが描画された後に `notifyAppReady()` を呼びます。インストールされた版とサーバーの記録を確認してください。CI の成功や `sync()` による確認だけではインストールを証明できません。

## 本番に公開する

明示的なリリース承認と、本番用に権限を分けた管理トークンを使います。テストチャンネルで端末確認を通ったバンドルだけをビルドまたは昇格させます。本番 `deploy` の前に、対象のアプリ ID、チャンネル、版、必要なネイティブ版、署名鍵、配信割合を確認してください。不具合が見つかった場合はホスト型バックエンドで新規配信を止めます。すでにインストールした端末には、端末側のロールバックか修正版の配布が必要です。

アプリ API キーを管理者の認証情報として使わないでください。古い実例の `/api/v1/bundles/upload` に ZIP を送る方法も使いません。現在の CLI `deploy` は `NATIVE_UPDATE_TOKEN` と管理 API を使います。

## 関連ページ

- [CLI の deploy](/reference/cli/deploy)
- [開発中のバンドルテスト](./test-bundles-locally.md)
- [問題のあるバンドルを戻す](./roll-back-bundle.md)

## 管理者

[Native Update チーム](/about)がこのガイドを管理しています。
