---
sidebar_position: 7
title: 更新の問題を調べる
description: 更新が見つからない、ダウンロードに失敗する、インストールが拒否される、起動失敗でロールバックする、ダッシュボードと結果が合わないといったnative-updateの問題を、実際のSDKメソッドで調べます。
keywords: [native-updateトラブルシューティング, Capacitor OTAが動かない, 更新が見つからない, ダウンロード失敗, 更新後のロールバック, native-updateデバッグ]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# 手順：更新の問題を調べる

上から順に確認してください。「更新が動かない」という報告の多くは、不具合ではなくチャネルかアプリIDの不一致です。

## 更新が見つからない

1. **チャネルがアップロード先と一致しているか。** デバイスは一つのチャネルを確認します。ビルドも同じチャネルで有効である必要があります。

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **アプリIDとAPIキーがダッシュボードのアプリに一致しているか。** 別のアプリのキーでは更新が見つからないか、401が返ります。
3. **新しいバンドルのバージョンが、デバイスの現在のバージョンより高いか。** 同じバージョンや低いバージョンは提示されません。
4. **配信率を確認する。** 段階的配信で対象外のデバイスが`UP_TO_DATE`を受け取るのは正常です。対象に含めるにはダッシュボードで配信率を上げます。
5. **実際の通信を調べる。** SDKは`X-API-Key`、`X-Device-ID`、`X-Current-Version`、`X-Platform`を付けて`GET {serverUrl}/v1/updates/check?channel=…`を送ります。

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   ここで`{"available": false}`なら、そのチャネルに新しいバンドルがありません。アプリではなくアップロード内容を確認してください。

## ダウンロードに失敗する

1. **進捗と状態のイベントを確認します。** ダウンロードに関係するイベントは次の二つです。

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **チェックサムの不一致では、意図的にインストールを中止します。** 同じ成果物を再試行するのではなく、バンドルを作り直して再アップロードしてください。
3. **本番環境ではHTTPSが必要です。** 平文HTTPの`downloadUrl`は拒否されます。HTTPSで配信してください。
4. **通信が不安定なら、確認を繰り返すのではなく失敗したダウンロードを間隔を空けて再試行します。**

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## インストールに失敗・拒否される

1. **署名やチェックサムの問題を調べるときは、バンドルを明示的に検証します。**

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **署名検証：** `liveUpdate.publicKey`に設定した公開鍵は、バンドルの署名に使った秘密鍵と対応している必要があります。鍵を変えた場合は[署名鍵のローテーション](/how-to/rotate-signing-keys)を参照してください。
3. **`minNativeVersion`の条件：** デバイスのアプリ本体より新しいネイティブ版が必要なバンドルは、バックエンドが配信を拒否します。先にストア版を公開してください。

## 更新後にアプリがクラッシュする（ロールバック）

1. **正常に起動したら毎回`notifyAppReady()`を呼びます。** 呼ばないと、プラグインは新しいバンドルを壊れているとみなして自動ロールバックします。

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **手動での復旧：** `await NativeUpdate.reset()`はアプリ本体に同梱されたバンドルへ戻します。`NativeUpdate.list()`と`NativeUpdate.set(bundle)`で、ダウンロード済みの特定のバンドルを再び有効にできます。
3. 自動処理、サーバー側の新規配信停止、デバイスごとの復旧は[問題のあるバンドルから復旧する](/how-to/roll-back-bundle)を参照してください。

## ダッシュボードでの確認

- **ビルドが「Processing」のまま：** アップロード後の処理が終わっていません。いつまでも「active」にならなければ再アップロードしてください。
- **ビルドがデバイスに届かない：** チャネル、アプリID、有効状態、配信率の順で確認します。
- **サインインの問題：** ダッシュボードはGoogleログインを使います。ダッシュボードのドメインのCookieを消すか、プライベートウィンドウで試します。

## デバッグログ

開発中に詳しいSDKログを出すには、プラグインの初期化時に設定します。

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

現在の状態は、実際の確認用メソッドで調べられます。

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## プラットフォームごとの注意点

- **iOSの評価依頼**はAppleの表示回数制限を受けます。`requestReview()`は実機で試してください。`result.shown`（互換フィールドの`displayed`も同様）は要求が完了したことを示し、シートが実際に表示された証明にはなりません。
- **AndroidのPlayアプリ内更新**（`getAppUpdateInfo()`、`performImmediateUpdate()`など）は、Play ServicesのあるデバイスにPlay Storeからインストールしたアプリで使います。
- **iOSのバックグラウンド更新**には、Background App Refreshの有効化とXcodeでのバックグラウンド機能の設定が必要です。

## まだ解決しない場合

プラグインのバージョン、プラットフォームとOSのバージョン、`sync()`の結果ステータス、`updateStateChanged`イベントを記録し、[お問い合わせページ](https://nativeupdate.aoneahsan.com/contact)から送ってください。
