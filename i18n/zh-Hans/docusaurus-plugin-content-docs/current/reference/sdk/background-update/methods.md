---
sidebar_position: 2
title: Background Update — 方法
description: native-update 的 8 个 Background Update API 方法参考：启用、停用、状态、调度、触发检查及通知权限与偏好。
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, 后台更新方法]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — 方法

本页介绍 Background Update 接口的所有公开方法。方法签名与插件仓库的 `src/definitions.ts` 保持一致。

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

所有方法都返回 `Promise<T>`。请处理拒绝，并在读取错误代码前检查对象结构；原生桥接拒绝与 Web 错误可能不同。见[安全性 — 错误代码](../security/error-codes.md)。

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

向操作系统调度器注册后台更新任务，并持久保存 `config`，以后启动应用时无须再次启用。此操作具有幂等性：相同配置重复调用不会产生额外效果；不同配置再次调用会替换原有计划。

**参数**：所有字段见 [`BackgroundUpdateConfig`](./config.md)。

原生平台可能拒绝无效配置。WorkManager 的周期性任务执行时间不精确，且有最短间隔；即使请求较短间隔，此 API 也不需要 `SCHEDULE_EXACT_ALARM`。

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip iOS 任务标识符
当前 iOS 插件注册的标识符固定为 `com.aoneahsan.nativeupdate.background`。请将它加入宿主应用的 `BGTaskSchedulerPermittedIdentifiers`；配置中的 `taskIdentifier` 不能覆盖这个固定值。
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

取消已注册的后台任务。要恢复，请传入完整配置调用 `enableBackgroundUpdates(config)`。

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

可用于应用设置中的“暂停后台更新”开关，或在自动化测试期间暂时停用。

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

返回已注册任务的状态数据，包括上次运行时间、下次计划运行时间、成功与失败次数，以及最近一次错误。适合在设置中提供“后台更新”诊断界面。

**返回** [`BackgroundUpdateStatus`](#backgroundupdatestatus)。

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| 字段 | 类型 | 说明 |
|---|---|---|
| `enabled` | `boolean` | 任务当前是否已注册。 |
| `lastCheckTime` | `number?` | 最近一次检查的 Unix 毫秒时间戳，无论结果如何。 |
| `nextCheckTime` | `number?` | 下次*计划*检查的 Unix 毫秒时间戳；操作系统可能提前或推迟执行。 |
| `lastUpdateTime` | `number?` | 最近一次发现可用更新的检查时间；不代表已经应用更新包。 |
| `currentTaskId` | `string?` | 操作系统为当前任务分配的 ID，仅在任务执行中有值。 |
| `isRunning` | `boolean` | 正在检查时为 `true`。 |
| `checkCount` | `number` | 首次启用以来累计执行的后台检查次数。 |
| `failureCount` | `number` | 后台检查累计失败次数。 |
| `lastError` | `UpdateError?` | 最近一次错误（如有）。 |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

只修改后台任务的检查间隔，无须重新提供其余配置。效果相当于保持其他配置不变，以新的 `checkInterval` 调用 `enableBackgroundUpdates()`。

**参数**：

| 参数 | 类型 | 说明 |
|---|---|---|
| `interval` | `number` | 请求的间隔，单位为**毫秒**。操作系统可能延长实际间隔。 |

原生实现会重新安排任务，不要求此前调用过启用方法。

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

请求立即检查更新是否可用。Android 会将一次性任务加入 WorkManager 队列，并在检查完成前返回；需通过工作任务日志或之后的通知查看结果。iOS 则等待检查结束并返回结果。不要把 Android 上的 Promise 完成误认为检查已经完成。

**返回** [`BackgroundCheckResult`](#backgroundcheckresult)。

**可能抛出** `NETWORK_ERROR`、`NOT_CONFIGURED`。

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

如果前台“立即检查”按钮需要在两个平台上立刻得到结果，请直接调用 `checkForUpdate()`。

### `BackgroundCheckResult` {#backgroundcheckresult}

| 字段 | 类型 | 说明 |
|---|---|---|
| `success` | `boolean` | 检查无错误完成时为 `true`。 |
| `updatesFound` | `boolean` | 配置的任一 `updateTypes` 发现更新时为 `true`。 |
| `appUpdate` | `AppUpdateInfo?` | 应用商店更新信息；`updateTypes` 包含 `APP_UPDATE` 时提供。 |
| `liveUpdate` | `LatestVersion?` | Live Update 信息；`updateTypes` 包含 `LIVE_UPDATE` 时提供。 |
| `notificationSent` | `boolean` | 本次检查已发送系统通知时为 `true`。 |
| `error` | `UpdateError?` | `success` 为 `false` 时的错误。 |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

无需重启后台任务即可更新通知配置。用户在设置中修改偏好时可调用此方法。

所有字段见 [`NotificationPreferences`](./config.md#notificationpreferences)。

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

返回当前通知权限状态。调用开销小，也不会向用户弹出授权提示。

**返回** [`NotificationPermissionStatus`](#notificationpermissionstatus)。

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| 字段 | 类型 | 说明 |
|---|---|---|
| `granted` | `boolean` | 用户已授予通知权限时为 `true`。 |
| `canRequest` | `boolean` | 操作系统仍允许弹出权限请求时为 `true`；Android 用户永久拒绝或 iOS 达到提示限制后为 `false`。 |
| `shouldShowRationale` | `boolean?` | 仅 Android：用户拒绝过一次，但未勾选“不再询问”时为 `true`。再次请求前应解释原因。 |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

请求用户授予通知权限。Android 13 及以上会显示 `POST_NOTIFICATIONS` 系统权限面板；较旧的 Android 版本在安装时已授予权限，此方法直接返回 `true`。iOS 会调用 `UNUserNotificationCenter.requestAuthorization`。

**返回**：用户同意时为 `true`，否则为 `false`。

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

:::warning 再次请求前请先说明原因
用户拒绝后立即重复弹出权限请求，可能受到两个应用商店的处罚。请先通过 `getNotificationPermissions()` 查看 `shouldShowRationale`，向用户解释需要通知权限的原因，再次调用此方法。
:::

---

<div className="nu-author-card">
本方法参考依据插件仓库截至 <strong>2026-05-11</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
