---
sidebar_position: 3
title: バックグラウンド更新 — 設定
description: BackgroundUpdateConfig と NotificationPreferences の各フィールド。スケジュールされた更新確認と通知を設定する方法。
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# バックグラウンド更新 — 設定

`BackgroundUpdateConfig` は [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates) に渡します。`NotificationPreferences` はバックグラウンド確認で更新が見つかった場合の通知を設定します。

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### 型の全体

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### フィールド

#### `enabled`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | **はい** | — |

全体のスイッチです。`false` なら設定を登録してもタスクは無効です。機能フラグで一部の利用者だけに段階的に導入する場合に使えます。

#### `checkInterval`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | **はい** | — |

更新確認の希望間隔です。実際の実行時刻は OS が決めます。

| 用途 | 間隔 |
|---|---|
| 頻繁に確認 | `3_600_000`（1 時間） |
| 一般的なアプリ | `21_600_000`（6 時間） |
| 少なめに確認 | `86_400_000`（24 時間） |

Android では 15 分未満の値は WorkManager の下限まで自動で引き上げられます。iOS はどの値でも間隔を長くする場合があります。

#### `updateTypes`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`BackgroundUpdateType[]`](#backgroundupdatetype) | **はい** | — |

バックグラウンドタスクで確認する機能です。少なくとも一つ指定します。

#### `autoInstall`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

設定型にはありますが、現在の Android と iOS のワーカーは更新の有無を確認するだけです。`true` にしても Live Update バンドルをダウンロード・ステージングしません。結果を受けたアプリがフォアグラウンドでダウンロードと適用を行ってください。Android のストア更新も、Play がフォアグラウンド UI での確認を要求するため自動インストールされません。

#### `notificationPreferences`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`NotificationPreferences`](#notificationpreferences) | いいえ | `undefined`（通知なし） |

設定すると、更新が見つかった場合にシステム通知を出せます。バックグラウンド確認は更新をダウンロード・インストールしません。以下の[フィールド一覧](#notificationpreferences)を参照してください。

#### `respectBatteryOptimization`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

Android 専用です。`true` の場合、プラグインは WorkManager の `requiresBatteryNotLow` 条件を設定し、`false` の場合はその条件を外します。タスクの実行時刻は引き続き WorkManager が管理します。この API はバッテリー最適化の除外を要求しません。

#### `allowMeteredConnection`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

型にはありますが、現在の Android ワーカーはネットワーク条件を `requireWifi` から選び、この値では上書きしません。従量制でない接続だけで確認するには `requireWifi: true`、モバイル通信でも確認するには `false` にします。ワーカーはバンドルをダウンロードしません。

#### `minimumBatteryLevel`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（0～100） | いいえ | ネイティブ設定では `20` |

設定値は受け付けますが、現在の Android と iOS のワーカーは電池残量の割合をこの値と比較しません。Android は `respectBatteryOptimization` が有効な場合に WorkManager の `requiresBatteryNotLow` 条件を使います。

#### `requireWifi`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

Android での確認に従量制でない接続を要求します。`true` は `NetworkType.UNMETERED`、`false` は `NetworkType.CONNECTED` に対応します。現在の iOS スケジューラーはこの値を強制しません。これは更新の有無の確認に対する条件であり、バンドルのダウンロード条件ではありません。

#### `maxRetries`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number` | いいえ | `3` |

型では受け付けますが、現在のネイティブスケジューラーは使いません。Android は WorkManager 固有の指数的な再試行、iOS は BGTaskScheduler による再予約を行います。

#### `retryDelay`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | いいえ | ネイティブ設定では `5_000`（5 秒） |

型では受け付けますが、現在のネイティブスケジューラーは使いません。変更しても Android や iOS の再試行のタイミングは変わりません。

#### `taskIdentifier`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | いいえ | iOS は `com.aoneahsan.nativeupdate.background`、Android は固定のワーク名 |

受け付けますが、現在の SDK ではネイティブタスク名の選択に使いません。iOS では、プラグインの固定識別子 `com.aoneahsan.nativeupdate.background` をホストアプリの `Info.plist` の `BGTaskSchedulerPermittedIdentifiers` に追加してください。

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| メンバー | 送信値 | 動作 |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | バックグラウンドタスクが `getAppUpdateInfo()` だけを呼びます。 |
| `LIVE_UPDATE` | `'live_update'` | Live Update の有無を確認します。 |
| `BOTH` | `'both'` | アプリ更新、次に Live Update の両方を確認します。 |

配列で渡します。`[BackgroundUpdateType.BOTH]` は `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]` の短い書き方です。

---

## `NotificationPreferences` {#notificationpreferences}

バックグラウンド確認後のシステム通知を設定します。`BackgroundUpdateConfig.notificationPreferences` に渡すか、後から [`setNotificationPreferences()`](./methods.md#setnotificationpreferences) で変更します。

### 型の全体

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### フィールド

| フィールド | 型 | 既定値 | 説明 |
|---|---|---|---|
| `title` | `string` | `'Update available'` | 通知の見出し。アプリの翻訳機構でローカライズしてください。 |
| `description` | `string` | `'A new version is ready.'` | 通知本文。 |
| `iconName` | `string` | プラットフォームの既定値 | Android の drawable リソース名。iOS はアプリアイコンを使います。 |
| `soundEnabled` | `boolean` | `false` | 通知音の有無。メディア再生を妨げないよう、既定では無音です。 |
| `vibrationEnabled` | `boolean` | `false` | Android での振動の有無。 |
| `showActions` | `boolean` | `true` | 「今すぐ更新」「後で」「閉じる」の操作ボタンの有無。 |
| `actionLabels` | `object` | 英語の既定値 | 各操作のラベル。完全にローカライズするなら三つとも指定してください。 |
| `channelId` | `string` | `'native-update'` | Android の通知チャンネル ID。SDK が最初の通知時に作成します。 |
| `channelName` | `string` | `'App updates'` | Android のシステム設定に表示されるチャンネル名。 |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Android の通知の重要度。iOS はシステムの設定を使います。 |

---

## `NotificationPriority` {#notificationpriority}

| メンバー | 送信値 | Android の重要度 | 動作 |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | 無音、バッジなし、ロック画面には非表示。 |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | 無音。通知領域には表示し、画面上部には出しません。 |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | 通常の通知音と短い画面上部の表示。 |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | 画面上部の表示、音、振動。 |
| `MAX` | `'max'` | `IMPORTANCE_HIGH`（上限） | Android では `HIGH` と同じです。`IMPORTANCE_MAX` は Android 8 以降で廃止されました。 |

iOS にはチャンネルごとの優先度がなく、利用者が選んだシステム全体の通知設定に従います。

---

## 本番環境向けの設定例

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  allowMeteredConnection: false,
  minimumBatteryLevel: 20,
  requireWifi: true,
  maxRetries: 2,
  retryDelay: 30_000,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
この設定リファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-11</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
