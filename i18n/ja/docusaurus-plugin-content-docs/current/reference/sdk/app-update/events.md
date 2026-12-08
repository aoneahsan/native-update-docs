---
sidebar_position: 4
title: アプリ更新 — イベント
description: appUpdateStateChanged、appUpdateProgress、appUpdateAvailable、appUpdateReady、appUpdateFailed など、アプリ更新 API のイベントと InstallStatus を説明します。
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update イベント]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# アプリ更新 — イベント

アプリ更新のライフサイクルでは、Android の Play Core 更新フローに関する七つのイベントが発生します。iOS と Web では通常、`getAppUpdateInfo()` を呼んでから `openAppStore()` を開くため、これらのイベントは発生しません。

`addListener()` で購読します。返されたハンドルには `remove()` メソッドがあります。

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `appUpdateStateChanged`

フレキシブル更新のインストール状態が変わるたびに発生します。

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | 新しいインストール状態。 |
| `installErrorCode` | `number` | `status === FAILED` のときの Play Core の生のエラーコード。[Google の資料](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode)を参照。 |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| メンバー | 送信値 | 意味 |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | 初期状態。更新フローは動いていません。 |
| `PENDING` | `'PENDING'` | 利用者が承認し、ダウンロード待ちです。 |
| `DOWNLOADING` | `'DOWNLOADING'` | Play から取得しています。 |
| `DOWNLOADED` | `'DOWNLOADED'` | ダウンロード済みで、インストール前です。 |
| `INSTALLING` | `'INSTALLING'` | Play が APK を適用しています。 |
| `INSTALLED` | `'INSTALLED'` | 完了。アプリが再起動します。 |
| `FAILED` | `'FAILED'` | ダウンロードまたはインストールに失敗しました。 |
| `CANCELED` | `'CANCELED'` | 利用者が途中で取り消しました。 |

---

## `appUpdateProgress`

フレキシブル更新のダウンロード中に繰り返し発生します。

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `percent` | `number` | 0～100 の進捗率。 |
| `bytesDownloaded` | `number` | 受信済みのバイト数。 |
| `totalBytes` | `number` | APK 全体のバイト数。 |

Play はダウンロードごとに約 10～20 件のイベントを出します。進捗表示に利用できます。

---

## `appUpdateAvailable`

`getAppUpdateInfo()` が更新を見つけたときに発生します。ポーリングせず、一つの購読先で更新の通知を受ける場合に使えます。

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `currentVersion` | `string` | インストール済みの版。 |
| `availableVersion` | `string` | 利用可能な新しい版。 |
| `updatePriority` | `number` | Play の優先度（0～5）。 |
| `updateSize` | `number` | Play が提供する場合の更新サイズ（バイト）。 |
| `releaseNotes` | `string[]` | Play 掲載ページのローカライズ済みリリースノート。 |
| `storeUrl` | `string` | ストアページへの直接リンク。 |

---

## `appUpdateReady`

フレキシブル更新のダウンロードが終わり、`completeFlexibleUpdate()` を呼べるようになったときに発生します。

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `message` | `string` | スナックバーなどに表示できる説明文。SDK がローカライズします。 |

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed`

即時更新またはフレキシブル更新が失敗したときに発生します。

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `error` | `string` | 人が読めるエラーの概要。 |
| `code` | `string` | `UpdateErrorCode` の安定したエラーコード。 |

---

## `appUpdateNotificationClicked`

SDK が表示したシステム通知を利用者がタップしたときに発生します。[バックグラウンド更新](../background-update/overview.md)と更新通知を有効にした場合に関係します。ペイロードは空で、イベント自体が通知です。

---

## `appUpdateInstallClicked`

`appUpdateReady` を知らせる通知の「Install」または「Restart」を利用者がタップしたときに発生します。ペイロードは空です。通常、リスナーから `NativeUpdate.completeFlexibleUpdate()` を呼びます。

---

## リスナーの解除

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
このイベントリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-10</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
