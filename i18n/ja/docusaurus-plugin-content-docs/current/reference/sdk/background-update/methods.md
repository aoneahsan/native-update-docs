---
sidebar_position: 2
title: バックグラウンド更新 — メソッド
description: 有効化、無効化、状態確認、予約、即時確認、通知設定と権限に関する八つのメソッド。
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# バックグラウンド更新 — メソッド

バックグラウンド更新インターフェイスの公開メソッドです。シグネチャはプラグインリポジトリの `src/definitions.ts` に従います。

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

すべてのメソッドは `Promise<T>` を返します。エラーの分類は[セキュリティ — エラーコード](../security/error-codes.md)を参照してください。ネイティブブリッジの拒否値は形を確認してから扱います。

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

バックグラウンド更新タスクを OS のスケジューラーに登録します。設定は保存されるため、毎回の起動で再び有効化する必要はありません。同じ設定で繰り返し呼ぶと何も変わらず、異なる設定なら既存の予約を置き換えます。

**引数** — 全フィールドは [`BackgroundUpdateConfig`](./config.md) を参照してください。

無効な設定はネイティブ側で拒否される場合があります。WorkManager の定期処理は正確な時刻では動かず、最短間隔があります。短い間隔を指定しても `SCHEDULE_EXACT_ALARM` は必要ありません。

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip iOS のタスク識別子
現在の iOS プラグインは `com.aoneahsan.nativeupdate.background` を登録します。ホストアプリの `BGTaskSchedulerPermittedIdentifiers` にこの固定識別子を追加してください。`taskIdentifier` 設定では上書きできません。
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

登録済みタスクを取り消します。再開するときは、完全な設定を渡して `enableBackgroundUpdates(config)` を呼びます。

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

設定画面の「バックグラウンド更新を一時停止」や、テスト中の一時的な停止に使えます。

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

登録済みタスクの状態を取得します。前回の実行時刻、次の予約時刻、成功と失敗の回数、直近のエラーなどを、設定画面の診断表示に利用できます。

**戻り値** — [`BackgroundUpdateStatus`](#backgroundupdatestatus)。

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| フィールド | 型 | 説明 |
|---|---|---|
| `enabled` | `boolean` | タスクが現在登録されているか。 |
| `lastCheckTime` | `number?` | 結果を問わず、直近の確認時刻（Unix ミリ秒）。 |
| `nextCheckTime` | `number?` | 次の予約時刻（Unix ミリ秒）。OS が前後にずらす場合があります。 |
| `lastUpdateTime` | `number?` | 更新を見つけた直近の確認時刻。バンドルの適用を意味しません。 |
| `currentTaskId` | `string?` | 実行中だけ存在する OS のタスク ID。 |
| `isRunning` | `boolean` | 確認中なら `true`。 |
| `checkCount` | `number` | 初めて有効化してからの確認回数。 |
| `failureCount` | `number` | 失敗した確認の累計。 |
| `lastError` | `UpdateError?` | 直近の失敗。 |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

設定全体を渡し直さず、バックグラウンドタスクの間隔だけを更新します。同じ設定で `checkInterval` だけ変え、`enableBackgroundUpdates()` を呼ぶのに相当します。

| 引数 | 型 | 説明 |
|---|---|---|
| `interval` | `number` | **ミリ秒**単位の希望間隔。OS が延ばす場合があります。 |

ネイティブ実装はタスクを再予約します。事前の有効化は必須ではありません。

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

すぐに更新の有無を確認するよう要求します。Android では一回限りの WorkManager ジョブをキューに入れ、確認が終わる前に Promise が完了します。結果は後からワーカーのログや通知で調べてください。iOS では確認を待って結果を返します。Android の Promise 完了を確認完了と取り違えないでください。

**戻り値** — [`BackgroundCheckResult`](#backgroundcheckresult)。

**エラー** — `NETWORK_ERROR`、`NOT_CONFIGURED`。

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

両プラットフォームで即時の結果が必要な「今すぐ確認」ボタンには、明示的に `checkForUpdate()` を使います。

### `BackgroundCheckResult` {#backgroundcheckresult}

| フィールド | 型 | 説明 |
|---|---|---|
| `success` | `boolean` | 確認がエラーなく終わった場合は `true`。 |
| `updatesFound` | `boolean` | 設定した `updateTypes` のいずれかで更新が見つかった場合は `true`。 |
| `appUpdate` | `AppUpdateInfo?` | `APP_UPDATE` を含む場合のストア更新情報。 |
| `liveUpdate` | `LatestVersion?` | `LIVE_UPDATE` を含む場合の情報。 |
| `notificationSent` | `boolean` | この確認でシステム通知を出した場合は `true`。 |
| `error` | `UpdateError?` | `success` が `false` の場合の失敗内容。 |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

バックグラウンドタスクを再起動せずに通知設定を変更します。設定画面で利用者が変更したときに使います。各項目は [`NotificationPreferences`](./config.md#notificationpreferences) を参照してください。

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

現在の通知権限を取得します。利用者に許可画面を表示しません。

**戻り値** — [`NotificationPermissionStatus`](#notificationpermissionstatus)。

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| フィールド | 型 | 説明 |
|---|---|---|
| `granted` | `boolean` | 通知権限が許可されている場合は `true`。 |
| `canRequest` | `boolean` | OS が許可画面の再表示を認める場合は `true`。 |
| `shouldShowRationale` | `boolean?` | Android 専用。一度拒否された後に説明が必要な場合は `true`。 |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

通知権限を求めます。Android 13 以降では `POST_NOTIFICATIONS` のシステム画面を表示します。古い Android 版ではインストール時に許可され、画面を出さず `true` を返します。iOS では `UNUserNotificationCenter.requestAuthorization` を呼びます。

**戻り値** — 許可されたら `true`、それ以外は `false`。

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Degrade gracefully — disable notifications in the background config:
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning 再度求める前に理由を示す
拒否された直後の再申請は避けてください。`getNotificationPermissions()` の `shouldShowRationale` を確認し、なぜ必要かを説明してから呼び直します。
:::

---

<div className="nu-author-card">
このメソッドリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-11</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
