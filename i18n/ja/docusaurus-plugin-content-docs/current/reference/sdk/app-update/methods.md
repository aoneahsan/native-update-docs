---
sidebar_position: 2
title: アプリ更新 — メソッド
description: getAppUpdateInfo、performImmediateUpdate、startFlexibleUpdate、completeFlexibleUpdate、openAppStore のシグネチャ、引数、エラー、使用例。
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update メソッド]
last_update:
  date: 2026-12-03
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

**戻り値** — [`AppUpdateInfo`](./types.md#appupdateinfo)。`updateAvailable`、`currentVersion` と、プラットフォームに応じた任意のフィールドを含みます。Android の `availableVersion` は Play のバージョン**コード**、iOS では Apple のカタログに載るバージョン文字列です。

**エラー** — Play または App Store への照会に失敗した場合は `UPDATE_CHECK_FAILED`。Android で Play に更新がなければ、`updateAvailable: false` を返します。

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

アプリがバージョンの判定を必要とするときに、起動時または復帰時に呼んでください。タイマーによる定期的な照会は避けてください。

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

Google Play の**バックグラウンドダウンロード**を開始します。利用者が Play の小さなダイアログで承認すると、アプリを使い続けながら取得できます。完了時に SDK が [`appUpdateReady`](./events.md#appupdateready) を発行します。その後、[`completeFlexibleUpdate()`](#completeflexibleupdate) を呼びます。

進捗表示には [`appUpdateProgress`](./events.md#appupdateprogress) を購読します。

**エラー** — iOS / Web では `PLATFORM_NOT_SUPPORTED`。ほかに `UPDATE_NOT_AVAILABLE`、`UPDATE_IN_PROGRESS`。

**用途** — 緊急性の低い改善や不具合修正（優先度 1～4）。

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

取得済み APK を適用して、アプリを再起動します。[`appUpdateReady`](./events.md#appupdateready) が発生してから呼んでください。

**エラー** — iOS / Web では `PLATFORM_NOT_SUPPORTED`、ダウンロード済みのフレキシブル更新がなければ `UPDATE_NOT_AVAILABLE`、Play がインストールを完了できなければ `UPDATE_FAILED`。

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

アプリのストアページを開く共通の代替方法です。既定では[設定](./config.md)の `appStoreId`（iOS）または `packageName`（Android）を使います。`options.appId` で上書きできます。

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
| `UPDATE_CHECK_FAILED` | Play または App Store で更新を確認できなかった。 | 次にアプリが前面へ戻ったとき再試行します。現在のアプリは引き続き使えるようにします。 |
| `UPDATE_NOT_ALLOWED` | Play が指定した即時更新またはフレキシブル更新を許可していない。 | 開始前に `getAppUpdateInfo()` の該当フラグを確認します。 |
| `UPDATE_NOT_AVAILABLE` | Play のダウンロード完了前に `completeFlexibleUpdate()` を呼んだ。 | `appUpdateReady` を待ちます。 |
| `UPDATE_FAILED` | Play が更新を開始または完了できなかった。 | エラーを記録し、`openAppStore()` を案内します。 |
| `PLATFORM_NOT_SUPPORTED` | iOS で `startFlexibleUpdate()` または `completeFlexibleUpdate()` を呼んだ。 | iOS でのインストールには `openAppStore()` を使います。 |
| `APP_ID_REQUIRED` | アプリ ID の指定なしで iOS の App Store を開いた。 | [設定](./config.md)に `appStoreId` を指定します。 |
| `OPEN_STORE_FAILED` | 端末でストアページを開けなかった。 | ストアの URL を代替手段として表示します。 |

[エラーコードのリファレンス](../security/error-codes.md)には公開 SDK の列挙値を載せています。ネイティブブリッジの拒否には、この表のコードも使われます。

---

<div className="nu-author-card">
このメソッドリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-12-03</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
