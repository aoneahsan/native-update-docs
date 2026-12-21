---
sidebar_position: 2
title: クイックスタート
description: native-updateで最初のOTA更新を5分で届ける手順。インストール、設定、同期、ダウンロード進捗イベントを説明します。
keywords: [Native Updateクイックスタート, Capacitor OTA入門, 最初のOTA更新, Capacitorライブ更新チュートリアル]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# クイックスタート

この手順では、ローカルの開発サーバーまたはホスト型サービスにSDKを接続します。終えると、Capacitorアプリが更新を確認し、バンドルをダウンロードし、署名を検証して適用できるようになります。所要時間は約5分で、大半は`pod install`とGradleの処理です。

:::info 事前要件
[インストール](./installation.md)を終え、少なくとも1つの端末またはシミュレーターで動くCapacitor 9プロジェクトが必要です。
:::

## 作るもの

```mermaid
sequenceDiagram
    participant App as Capacitorアプリ
    participant SDK as native-update SDK
    participant Server as 更新サーバー
    Note over App,SDK: アプリの起動
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: チェックサムと署名を検証
    SDK->>App: 'updateStateChanged'を通知
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: 新しいバンドルの起動後にnotifyAppReady()
```

## 手順1 — プラグインを設定（約30秒）

アプリのエントリーファイル（`src/main.ts`、`src/main.tsx`、`App.vue`など）に追加します。

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // バックエンドが発行した app_id
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

起動時に`initialize()`を一度呼び出します。その後は設定が固定されます。異なる値で初期化し直すには、先に`reset()`を呼び出してください。

:::tip サーバーがまだない場合
ホスト型の[Native Updateサービス](https://nativeupdate.aoneahsan.com)では、`serverUrl`を`https://nativeupdatebe.aoneahsan.com/api`に設定します。SDKが`/v1/updates/check`を追加します。自分で運用するバックエンドには、そのHTTPS API URLを使います。`setUpdateUrl()`は非推奨の何もしない関数です。初期化時にサーバーを選んでください。
:::

## 手順2 — SDKに起動成功を伝える（約30秒）

アプリで最初の実用的な画面が表示された後（ルーターの解決、スプラッシュ画面の終了など）、現在のバンドルが正常であるとSDKに伝えます。確認されないままコールドスタートが繰り返し失敗すると、自動ロールバックが起きる場合があります。

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## 手順3 — 確認し、ダウンロードしてイベントを受け取る（約1分）

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## 手順4 — 更新を適用する（約30秒）

アプリの使い方に合わせ、ダウンロード済みのバンドルを適用する時点を選びます。

| 方法 | 新しいバンドルが有効になるとき | 向いている場面 |
|---|---|---|
| **すぐ適用**（`NativeUpdate.applyUpdate(bundle.bundleId)`） | 検証済みのバンドルへ今切り替わります。 | 利用者に未保存の作業がない、安全なタイミング。 |
| **次の起動に備える**（`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`） | 次のコールドスタート時に検証済みバンドルを読み込みます。 | 再読み込みせずに終わらせる必要がある作業。 |

手順3の例はすぐに適用します。次回起動に備える場合は、`applyUpdate()`を`set({ ...bundle, applyOn: 'next-start' })`に置き換えてください。新しいバンドルの起動後に`notifyAppReady()`を呼び出します。

## 手順5 — バンドルを作って公開（約3分）

ビルド済みのウェブアプリ（`dist/`、`build/`、`www/`など）があることを前提とします。

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

コマンドの全一覧は[CLIリファレンス](/reference/cli/overview)にあります。

## 動作を確認する

1. 上の手順5でバンドルの`version`を上げます（例：`1.0.0`から`1.0.1`）。
2. アプリを再起動します。
3. `installAvailableUpdate()`を実行し、手順3のダウンロード進捗ログを確認します。
4. 新しいバンドルで`notifyAppReady()`が呼ばれると、そのバージョンが維持されます。

動作しない場合は、問題を報告する前に以下の[よくあるエラー](#common-errors)をご覧ください。

---

## よくあるエラー {#common-errors}

| エラーコード | 意味 | 対処 |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl`に接続できない。 | 端末やシミュレーターから`serverUrl`に到達できるか確認します。iOSのApp Transport Securityは通常のHTTPを遮断します。 |
| `VERIFICATION_ERROR` | チェックサムが一致しない。 | 署名後にバンドルが変更されています。署名してアップロードし直してください。 |
| `SIGNATURE_ERROR` | 公開鍵で署名を検証できない。 | `initialize()`で指定した公開鍵が、`bundle sign`の秘密鍵と対になっているか確認します。 |
| `QUOTA_EXCEEDED` | ローカルのキャッシュがいっぱい。 | `NativeUpdate.delete()`で古いバンドルを削除してください。 |
| `PERMISSION_DENIED` | アプリのファイルシステムに書き込めない。 | 実行時にCapacitorの`@capacitor/filesystem`プラグインが必要です。Capacitorのコア依存として配布されます。 |

各エラーコードと対応する例外クラスは[エラーコードリファレンス](/reference/sdk/security/error-codes)をご覧ください。

---

## ここまででできること

この手順を終えると、アプリは次のように動きます。

- `installAvailableUpdate()`の実行時に更新を確認します。
- UIを止めずにバックグラウンドでダウンロードします。
- 適用前に暗号学的にバンドルを検証します。
- `notifyAppReady()`の前にバンドルがクラッシュした場合、自動で元に戻します。
- 「今すぐ再起動して更新を適用」のUIに使えるイベントを発行します。

このクイックスタートで扱わない内容は、ほかのページで説明しています。

- **チャネル管理：** `production`、`staging`、`beta`、独自のチャネル（[操作ガイド](/how-to/manage-channels)）。
- **バックグラウンド更新：** アプリを閉じている間の静かな更新（[リファレンス](/reference/sdk/background-update/overview)）。
- **アプリ内のストア更新案内：** App StoreやPlay Storeへ利用者を案内（[リファレンス](/reference/sdk/app-update/overview)）。
- **アプリ内レビュー案内：** 適切なタイミングでネイティブの評価画面を表示（[リファレンス](/reference/sdk/app-review/overview)）。
- **本番バックエンド：** ホスト型サービスまたは独自サーバー（[バックエンドの概要](/backend/overview)）。

全体の動きを確かめるには、[サンプルプロジェクト](https://github.com/aoneahsan/native-update-examples)を実行してください。Capacitor アプリと、そのアップデートを配信する Express サーバーが入っています。

---

<div className="nu-author-card">
Native Updateチームが開発・保守しています。質問があれば<a href="https://nativeupdate.aoneahsan.com/contact">お問い合わせください</a>。
</div>
