---
sidebar_position: 1
title: Background Update — 概览
description: Background Update API 可在 Capacitor 应用关闭时定期检查更新，并可在发现更新后发出通知。
keywords: [native-update 后台更新, Capacitor 后台检查, WorkManager, BGTaskScheduler, 静默更新]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — 概览

**`native-update` 的 Background Update API 可在 Capacitor 应用处于后台或已关闭时检查更新：Android 使用 `WorkManager`，iOS 使用 `BGTaskScheduler`；发现更新后还可以选择通知用户。**它将 [Live Update](../live-update/overview.md) 和 [App Update](../app-update/overview.md) 纳入定时任务，但执行仍受网络、电池及操作系统限制。

本页介绍工作方式。完整接口见：

- [方法](./methods.md)：全部 8 个方法及其 TypeScript 签名
- [配置](./config.md)：`BackgroundUpdateConfig` 与 `NotificationPreferences` 各字段说明
- [事件](./events.md)：`backgroundUpdateProgress`、`backgroundUpdateNotification`

## 何时使用 Background Update

| 您的需求 | 适合使用 Background Update？ | 说明 |
|---|---|---|
| 应用关闭后仍定期检查更新 | ✅ 是 | 由 WorkManager 或 BGTaskScheduler 负责操作系统调度。 |
| 用户打开应用前，通过 Wi-Fi 检查更新 | 仅 Android | 在 Android 上设置 `requireWifi: true`；iOS 不强制执行此设置。下载和应用更新应在前台流程中进行。 |
| 发现更新后向用户发送原生通知 | ✅ 是 | 配置 `notificationPreferences`；Android 13 及以上需要请求 `POST_NOTIFICATIONS`。 |
| 每 30 秒检查一次 | ❌ 否 | 两个平台都会合并后台任务。Android 的最短有效间隔约为 15 分钟；iOS 可能相隔数小时，实际由系统决定。 |
| 保证在指定时间前完成更新 | ❌ 否 | 后台调度只能尽力执行。应用启动时应调用 [`checkForUpdate()`](../live-update/methods.md#checkforupdate) 补查。 |

## 平台行为对照

| 项目 | Android | iOS | Web |
|---|---|---|---|
| 底层机制 | `WorkManager`（`PeriodicWorkRequest`） | `BGTaskScheduler`（`BGAppRefreshTask`） | 导出的 Web 插件没有调度器；`scheduleBackgroundCheck()` 会拒绝请求 |
| 最短有效间隔 | 15 分钟 | 由系统决定；无固定保证 | 不支持定时检查 |
| Wi-Fi 限制 | `requireWifi: true` 时使用 `NetworkType.UNMETERED` | 当前调度器不强制执行 `requireWifi` | 无法可靠判断网络是否按流量计费 |
| 电池限制 | `requiresBatteryNotLow` 约束 | 系统只在合适时机调度 | 不适用 |
| 用户强制停止应用后继续运行 | 否；应用再次打开前，Android 会停止其定时任务 | 否；iOS 会暂停被强制退出应用的后台任务 | 否 |
| 通知权限 | Android 13 及以上需要 `POST_NOTIFICATIONS` | 需要 iOS 通知权限 | 不支持定时通知 |

这些数字是经验范围，不是保证值。设备资源紧张时，两个平台都可能减少后台任务。请将 `checkInterval` 视为调度请求，而不是执行时间保证。

## 后台检查会做什么

操作系统启动定时任务时，SDK 按以下顺序运行：

```mermaid
flowchart TD
    A[操作系统启动定时任务] --> B{网络可用？}
    B -- 否 --> Z[跳过并重新安排]
    B -- 是 --> C{电池条件满足？}
    C -- 否 --> Z
    C -- 是 --> D[按 updateTypes 检查可用更新]
    D --> E{发现更新？}
    E -- 否 --> F[更新 lastCheckTime 并结束]
    E -- 是 --> G[发出后台更新结果，按配置发送通知]
    G --> H[应用在前台决定何时下载和应用]
```

操作系统约束的实际作用：

- **`requireWifi`** 在 Android 上对应 `NetworkType.UNMETERED`；当前 iOS 调度器不强制执行此设置。
- **`minimumBatteryLevel`** 可在配置中填写，但当前原生任务不会强制执行该阈值。
- **`respectBatteryOptimization`** 目前控制 Android WorkManager 的 `requiresBatteryNotLow` 约束。设为 `false` 会移除该约束；此 API 不会请求电池优化豁免权限。

## 每个 Background Update 流程都需要什么

1. **应用启动时调用 `enableBackgroundUpdates()`。**SDK 会持久保存配置；每个 `appId` 只需调用一次。
2. **合理预期检查间隔。**`checkInterval` 的单位是毫秒。即使设置为 `900_000`（15 分钟），Android 也可能延后执行；iOS 可能几小时后才执行。
3. **前台补查。**应用启动或恢复前台时调用 [`checkForUpdate()`](../live-update/methods.md#checkforupdate)，再按需明确下载和应用更新。这能覆盖后台检查长期没有运行的设备。
4. **处理通知权限。**依赖原生通知前，先调用 [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions)；用户拒绝时，检查更新的功能仍应正常使用。

## 接入示例

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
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

## 常见问题

### 后台任务实际多久运行一次？

两个平台都不保证固定间隔。Android 可能因 Doze 模式、电池状态、网络条件和应用使用情况推迟 WorkManager 任务。iOS 会自行选择 BGTaskScheduler 运行时机，也可能跳过某次执行。将 `checkInterval` 视为调度请求，并在应用打开时再次检查。

### 可以立即启动一次后台检查吗？

调用 [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) 可以请求检查。Android 会加入一个一次性的 WorkManager 任务，并在结果确定前返回；iOS 会等待检查结束。如果前台的“检查更新”按钮需要在两个平台上立即得到结果，请直接调用 [`checkForUpdate()`](../live-update/methods.md#checkforupdate)。

### 需要通知权限吗？

只有设置了 `notificationPreferences` 且希望发送原生通知时才需要。检查更新本身不依赖通知权限。Android 13 及以上须在运行时请求 `POST_NOTIFICATIONS`；较旧的 Android 版本在安装时授予。iOS 始终需要运行时授权。

### 后台更新会耗尽电量吗？

两个平台都会限制后台任务。Android 可以通过 `requireWifi` 要求非计费网络，默认还会要求电量不低。当前原生后台任务只检查更新是否可用，不会在后台下载更新包。

### 用户强制退出应用后会怎样？

在 iOS 上，应用被强制退出后，后台调度会暂停，直到用户再次打开应用。Android 的“强行停止”也会阻止 WorkManager 定时任务执行，直到应用再次打开。从最近任务列表中普通划掉应用则是另一种操作，不一定会停止 WorkManager。

### 可以借此后台任务执行更新检查以外的工作吗？

不可以。插件的后台任务只负责检查 `updateTypes` 指定的更新类型。如果需要通用后台工作，请使用 Capacitor 后台插件（例如 `@capacitor/background-task`、`@capacitor-community/background-fetch`），并从其任务中触发更新检查。

---

<div className="nu-author-card">
参考文档由 Native Update 团队编写。权威来源为插件仓库的 <code>src/definitions.ts</code>。发现不一致？<a href="https://nativeupdate.aoneahsan.com/contact">请告诉我们</a>。
</div>
