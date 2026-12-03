---
sidebar_position: 2
title: アプリ更新 — メソッド
description: getAppUpdateInfo、performImmediateUpdate、startFlexibleUpdate、completeFlexibleUpdate、openAppStore のシグネチャ、引数、エラー、使用例。
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update メソッド]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# アプリ更新 — メソッド

アプリ更新インターフェイスの公開メソッドをまとめます。シグネチャはプラグインリポジトリの `src/definitions.ts` に従います。

```typescript
import { NativeUpdate } from 'native-update';
```

各メソッドは `Promise<T>` を返し、失敗時には型付きの `UpdateError` を返します。主なコードは末尾の[よくあるエラー](#common-errors)を参照してください。

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

読み取り専用のメソッドです。更新の有無、使用できる更新方法、フレキシブル更新中であればストア側のダウンロード進捗を返します。

**戻り値** — [`AppUpdateInfo`](./types#appupdateinfo)。`updateAvailable`、`currentVersion`、`availableVersion`、`updatePriority`、`immediateUpdateAllowed`、`flexibleUpdateAllowed`、`clientVersionStalenessDays`、`installStatus`、`bytesDownloaded`、`totalBytesToDownload` を含みます。

**エラー** — 検索先への接続がない場合は `NETWORK_ERROR`、Play Services のない Android 端末などでは `PLATFORM_NOT_SUPPORTED`。

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

起動時や復帰時に呼べます。同じ結果に対して繰り返し呼んでも問題ありません。

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Google Play の**全画面で操作を止める**更新フローを開始します。利用者には Play の「Update」/「Cancel」のダイアログが表示されます。更新後は新しいバイナリでアプリが再起動します。

**エラー** — iOS / Web では `PLATFORM_NOT_SUPPORTED`、更新がなければ `UPDATE_NOT_AVAILABLE`、フレキシブル更新が進行中なら `UPDATE_IN_PROGRESS`。

**用途** — セキュリティ修正、サーバーとの互換性を壊す変更、データ整合性の修正（優先度 5）。

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning 取り消した場合
利用者が「Cancel」を選ぶと、Play はアプリのプロセスを終了します。この呼び出しを開始する前に必要な状態を保存してください。
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Google Play の**バックグラウンドダウンロード**を開始します。利用者が Play の小さなダイアログで承認すると、アプリを使い続けながら取得できます。完了時に SDK が [`appUpdateReady`](./events#appupdateready) を発行します。その後、[`completeFlexibleUpdate()`](#completeflexibleupdate) を呼びます。

進捗表示には [`appUpdateProgress`](./events#appupdateprogress) を購読します。

**エラー** — iOS / Web では `PLATFORM_NOT_SUPPORTED`。ほかに `UPDATE_NOT_AVAILABLE`、`UPDATE_IN_PROGRESS`。

**用途** — 緊急性の低い改善や不具合修正（優先度 1～4）。

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

取得済み APK を適用して、アプリを再起動します。[`appUpdateReady`](./events#appupdateready) が発生してから呼んでください。

**エラー** — iOS / Web では `PLATFORM_NOT_SUPPORTED`、準備済みのフレキシブル更新がなければ `UPDATE_NOT_AVAILABLE`、プラットフォーム側のインストール失敗時には `INSTALL_ERROR`。

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

アプリのストアページを開く共通の代替方法です。既定では[設定](./config)の `appStoreId`（iOS）または `packageName`（Android）を使います。`options.appId` で上書きできます。

| 引数 | 型 | 必須 | 説明 |
|---|---|---|---|
| `options.appId` | `string` | いいえ | 設定済みアプリ ID の上書き。iOS は数字の App Store ID、Android は Java のパッケージ名です。 |

**エラー** — `appStoreId` / `packageName` と上書き値のどちらもない場合は `INVALID_CONFIG`。

```typescript
// Use configured IDs:
await NativeUpdate.openAppStore();

// Override (e.g. opening a sister app's store page):
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS では `itms-apps://itunes.apple.com/app/id<appId>`、Android では `market://details?id=<packageName>` を開きます。Play Store アプリがなければ Web の Play URL を使います。Web では `Capacitor.getPlatform()` による判定で `https://apps.apple.com/...` または `https://play.google.com/...` を開きます。通常、Web アプリではストアへの外部リンクとして扱ってください。

---

## よくあるエラー {#common-errors}

| コード | 発生する場面 | 対処 |
|---|---|---|
| `NETWORK_ERROR` | 検索時に接続できない。 | 前回の `AppUpdateInfo` を保存し、次にフォアグラウンドへ戻ったとき再試行します。 |
| `PLATFORM_NOT_SUPPORTED` | iOS / Web で即時・フレキシブル更新を呼んだ。 | `Capacitor.getPlatform()` で分岐し、`openAppStore()` を使います。 |
| `UPDATE_NOT_AVAILABLE` | 更新がない状態で完了処理や即時更新を呼んだ。 | `getAppUpdateInfo()` と `appUpdateReady` で事前に確認します。 |
| `UPDATE_IN_PROGRESS` | 前のフローの完了前に別のフローを開始した。 | `info.installStatus` を確認して待ちます。 |
| `UPDATE_CANCELLED` | 利用者が Play の確認を断った。 | そのセッションでは選択を尊重し、必要なら控えめな案内を表示します。 |
| `INSTALL_ERROR` | Play のインストールに失敗した。 | 監視システムに記録し、後で再試行するか `openAppStore()` を使います。 |
| `INVALID_CONFIG` | ID のない状態で `openAppStore()` を呼んだ。 | [設定](./config)に `appStoreId` と `packageName` を指定します。 |

すべてのコードは[エラーコードのリファレンス](../security/error-codes)を参照してください。

---

<div className="nu-author-card">
このメソッドリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-10</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
