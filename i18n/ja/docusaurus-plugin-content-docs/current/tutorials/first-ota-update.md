---
sidebar_position: 1
title: 最初の OTA 更新
description: 署名済み Web バンドルをテストチャンネルに公開し、Capacitor 9 の端末で確認、ダウンロード、適用、起動確認を行う手順。
keywords: [native-update チュートリアル, Capacitor 9 OTA, 最初の Live Update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 最初の OTA 更新

このチュートリアルでは、Web アプリの変更を一つ、テストビルドへ OTA で届けます。動作する Capacitor 9 アプリ、Android または iOS のテスト端末、[Native Update のホスト型サービス](https://nativeupdate.aoneahsan.com)のアカウントが必要です。更新サーバーには HTTPS を使います。利用者への公開前に一連の流れを確認できるよう、最初はテストチャンネルを使ってください。

## 1. アプリと署名鍵を準備する

プラグインを追加してネイティブプロジェクトを同期します。

```bash
yarn add native-update
npx cap sync
```

リポジトリの外に RSA 鍵ペアを作成します。秘密鍵でバンドルに署名し、アプリには公開鍵だけを渡します。

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

ホスト型ダッシュボードでアプリを作成し、サーバーが発行した`app_id`のUUIDと端末での確認に使う**アプリAPIキー**をコピーしてください。UUIDは`capacitor.config.ts`のネイティブパッケージ識別子とは異なります。CLIでの配布用には別の**管理アクセストークン**を作り、シェルまたは秘密情報の保存先から`NATIVE_UPDATE_TOKEN`として渡します。トークンをドキュメントの実例に貼ったり、秘密鍵をコミットしたりしないでください。

## 2. アプリ起動時に一度初期化する

フラットな `PluginInitConfig` フィールドを渡します。ホスト型サーバーの URL には `/api` を含め、SDK が `/v1/updates/check` を追加します。

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

ビルド環境の `VITE_NATIVE_UPDATE_PUBLIC_KEY` に PEM テキストを設定します。アプリ API キーは対象アプリに紐付きます。ダッシュボードで許可するオリジンやアプリ識別子を制限してください。[API キーの制限](/how-to/restrict-api-keys)を参照してください。

アプリが正常に描画されたら `notifyAppReady()` を呼びます。新しく適用したバンドルは正常起動の確認が必要です。確認されないコールドスタートが繰り返されると、ロールバックが起きる場合があります。

## 3. ビルド、署名、検証、配布

Web アプリをビルドし、アプリのプロジェクトから CLI を実行します。

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

管理トークンは `deploy` を許可し、アプリ API キーは端末の更新確認を許可します。ローカルの署名検証は鍵とアーカイブの一致を示しますが、端末での確認も必要です。

## 4. 端末で一連の処理を試す

`test` チャンネルを設定したテストバイナリをインストールします。アプリの UI 上で安全なタイミングに、次の明示的なフォアグラウンド処理を実行します。

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

新しいバンドルで初めて正常に描画されたら `NativeUpdate.notifyAppReady()` を呼びます。画面に表示されるアプリの版と、ホスト型ダッシュボードのインストール記録を確認してください。Android では `adb logcat`、iOS では Xcode の端末ログを見ます。ネイティブの `sync()` は更新の有無だけを確認するため、上記のダウンロードと適用の代わりにはなりません。

更新が提示されない場合は、アプリ ID、チャンネル、API キーの制限、ネイティブ版の条件、バンドルがインストール済みの版より新しいかを確認します。署名検証に失敗する場合は、バイナリの公開鍵が `bundle sign` に使った秘密鍵と対応するか確認してください。問題を解消するまではテストチャンネルを本番と分けておきます。

## 次に読むもの

- [クイックスタート](/getting-started/quick-start) — イベントリスナーと適用のタイミング。
- [リリース前のバンドルテスト](/how-to/test-bundles-locally) — 失敗時とロールバックの確認。
- [Live Update メソッド](/reference/sdk/live-update/methods) — メソッドのシグネチャ。

## 管理者

[Native Update チーム](/about)がこのチュートリアルを管理しています。
