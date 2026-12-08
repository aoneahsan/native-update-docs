---
sidebar_position: 1
title: Background Update — 概要
description: native-updateのBackground Update APIは、Capacitorアプリが閉じている間も更新の有無を確認し、見つかった場合は任意で通知します。
keywords: [native-updateバックグラウンド更新, Capacitorバックグラウンド更新, WorkManager, BGTaskScheduler, サイレント更新, Capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — 概要

**`native-update`のBackground Update APIは、Capacitorアプリがバックグラウンドにあるか閉じているとき、Androidの`WorkManager`とiOSの`BGTaskScheduler`を使って更新の有無を確認します。更新が見つかれば、必要に応じてネイティブ通知を出せます。** [Live Update](../live-update/overview.md)と[App Update](../app-update/overview.md)の確認を一つの予約作業にまとめ、電池、通信、OSのスケジュール制限に従います。

このページでは全体像を説明します。各機能の詳細は次を参照してください。

- [メソッド](./methods.md) — 八つのメソッドとTypeScriptシグネチャ
- [設定](./config.md) — `BackgroundUpdateConfig`と`NotificationPreferences`の各フィールド
- [イベント](./events.md) — `backgroundUpdateProgress`、`backgroundUpdateNotification`

## Background Updateを使う場面

| やりたいこと | 適しているか | 備考 |
|---|---|---|
| アプリが閉じていても予約した時刻に更新を確認する | ✅ はい | OSのWorkManagerまたはBGTaskSchedulerがスケジュールします。 |
| 利用者がアプリを開く前にWi-Fi経由で更新を確認する | Android のみ | Android では `requireWifi: true` を設定します。iOS はこの設定を強制しません。ダウンロードと適用はフォアグラウンドで行います。 |
| 更新が見つかったらネイティブ通知で知らせる | ✅ はい | `notificationPreferences`を設定します。Android 13以降では`POST_NOTIFICATIONS`の許可を求めます。 |
| 30秒ごとに確認する | ❌ いいえ | OSがバックグラウンド作業をまとめます。実際の最短間隔はAndroidで約15分、iOSでは数時間程度で、OSが決めます。 |
| 指定時刻までに必ず適用する | ❌ いいえ | バックグラウンドの実行は保証されません。起動時に[`checkForUpdate()`](../live-update/methods.md#checkforupdate)で確認してください。 |

## プラットフォームごとの動作

| 項目 | Android | iOS | Web |
|---|---|---|---|
| 使用する仕組み | `WorkManager`（`PeriodicWorkRequest`） | `BGTaskScheduler`（`BGAppRefreshTask`） | 公開されている Web プラグインにはスケジューラーがなく、`scheduleBackgroundCheck()` は拒否されます |
| 実際の最短間隔 | 15 分 | OS が決め、一定の間隔は保証されません | バックグラウンドでの間隔保証はありません |
| Wi-Fiの条件 | `requireWifi: true` で `NetworkType.UNMETERED` | 現在のスケジューラーは `requireWifi` を強制しない | 従量制接続かどうかを確実に判定できない |
| 電池の条件 | `requiresBatteryNotLow` | OSが適切なタイミングに実行 | 該当なし |
| アプリの強制停止後 | いいえ。Android の「強制停止」はアプリを再度開くまで予約済み作業を止めます | いいえ。iOS は強制終了されたアプリのバックグラウンド作業を一時停止します | いいえ |
| 通知の許可 | Android 13以降は`POST_NOTIFICATIONS` | iOSの通知許可 | ブラウザーのNotification API |

上記の時間は保証値ではなく目安です。デバイスの状態に応じてOSが作業を遅らせるため、`checkInterval`は要求であり、実行時刻の約束ではありません。

## バックグラウンド確認の内容

OSが予約した作業を実行すると、SDKは次の順に処理します。

```mermaid
flowchart TD
    A[OSが予約作業を開始] --> B{ネットワークは使えるか}
    B -- いいえ --> Z[中止して再予約]
    B -- はい --> C{電池残量は十分か}
    C -- いいえ --> Z
    C -- はい --> D[updateTypesに従って更新を確認]
    D --> E{更新はあるか}
    E -- いいえ --> F[最終確認時刻を更新して終了]
    E -- はい --> G[結果と設定済みの通知を送る]
    G --> H[アプリがフォアグラウンドでのダウンロードと適用時期を決める]
```

各条件の働きは次のとおりです。

- **`requireWifi`** は Android で `NetworkType.UNMETERED` に対応します。現在の iOS スケジューラーはこの値を強制しません。
- **`minimumBatteryLevel`** は設定として受け付けられますが、現在のネイティブワーカーでは適用されません。
- **`respectBatteryOptimization`** は現在、Android の WorkManager で `requiresBatteryNotLow` 条件を制御します。`false` にするとその条件が外れます。この API は電池最適化を免除する権限を要求しません。

## 導入時に必要なこと

1. 起動時に**`enableBackgroundUpdates()`を呼ぶこと。** SDKは設定を保存するため、`appId`ごとに一度呼べば足ります。
2. **実際の実行間隔を見込むこと。** `checkInterval` の単位はミリ秒です。`checkInterval: 900_000`（15分）でも、Androidはそれより遅く、iOSは数時間後に実行される場合があります。
3. **フォアグラウンドでの補完。** 起動時や復帰時に[`checkForUpdate()`](../live-update/methods.md#checkforupdate)を呼び、適切なタイミングで明示的にダウンロードと適用を行います。バックグラウンド確認が最近動いていない利用者にも対応できます。
4. **通知の許可を扱うこと。** ネイティブ通知を使うなら[`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions)を呼び、拒否された場合も処理を続けられるようにします。

## 設定例

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  allowMeteredConnection: false,
  minimumBatteryLevel: 20,
  requireWifi: true,
  maxRetries: 3,
  retryDelay: 60_000,
  taskIdentifier: 'com.yourcompany.yourapp.background-update',
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## よくある質問

### バックグラウンド作業は実際にはどのくらいの頻度で動きますか？

どちらのプラットフォームも一定の実行間隔は保証しません。Android では Doze、電池の状態、ネットワーク条件、アプリの利用状況によって WorkManager が処理を遅らせることがあります。iOS は BGTaskScheduler の実行機会を OS が選び、実行されないこともあります。`checkInterval` はスケジュールの要求として扱い、アプリを開いたときに再確認してください。

### すぐにバックグラウンド確認を実行できますか？

[`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) で予約外の確認を要求できます。Android では一回限りの WorkManager ジョブをキューに入れ、結果が分かる前に戻ります。iOS では確認の完了を待ちます。両プラットフォームで直ちに結果が必要なフォアグラウンドのボタンには、[`checkForUpdate()`](../live-update/methods.md#checkforupdate) を直接使ってください。

### 通知の許可は必要ですか？

`notificationPreferences`を設定してネイティブ通知を使いたい場合だけ必要です。更新確認自体は許可なしで動きます。Android 13以降は実行時に`POST_NOTIFICATIONS`を求めます。それ以前のAndroidではインストール時に許可されます。iOSでは常に実行時の許可が必要です。

### 電池を大きく消耗しますか？

両 OS が電池消費を抑えるためにバックグラウンド作業を制限します。Android では `requireWifi` で従量制でない接続を要求でき、既定で電池残量が少ない場合の制約を使います。現在のネイティブワーカーは更新の有無を確認するだけで、バンドルをダウンロードしません。

### 利用者がアプリを強制終了したら？

iOS では、アプリを再び開くまでバックグラウンドの予約が一時停止します。Android の**「強制停止」**も、アプリを開くまで WorkManager の予約済みジョブを止めます。最近使ったアプリの一覧から通常の方法で取り除く操作は別で、必ずしも WorkManager を止めません。

### この作業で更新確認以外も実行できますか？

このAPIからはできません。プラグインのバックグラウンド作業は`updateTypes`に指定された更新の確認専用です。一般的なバックグラウンド処理には`@capacitor/background-task`や`@capacitor-community/background-fetch`などのCapacitorプラグインを使い、その処理から更新確認を呼んでください。

---

<div className="nu-author-card">
Native Updateチームによるリファレンスです。根拠となる型定義はプラグインリポジトリの<code>src/definitions.ts</code>です。食い違いを見つけたら<a href="https://nativeupdate.aoneahsan.com/contact">お知らせください</a>。
</div>
