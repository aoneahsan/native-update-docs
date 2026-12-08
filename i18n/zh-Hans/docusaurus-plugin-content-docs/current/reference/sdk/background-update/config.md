---
sidebar_position: 3
title: Background Update — 配置
description: BackgroundUpdateConfig 和 NotificationPreferences 逐字段参考，包括定时检查与通知的设置。
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — 配置

`BackgroundUpdateConfig` 是传给 [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates) 的配置对象。`NotificationPreferences` 控制后台检查发现更新后发送的通知。

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### 完整类型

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

### 字段参考

#### `enabled`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | **是** |
| 默认值 | — |

总开关。设为 `false` 可注册配置但保持任务停用，例如通过功能开关先向部分用户逐步开放后台更新。

---

#### `checkInterval`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | **是** |
| 默认值 | — |

请求的检查间隔。两个平台都将其视为目标值，实际执行时间由操作系统决定。建议值：

| 使用场景 | 间隔 |
|---|---|
| 较频繁的检查 | `3_600_000`（1 小时） |
| 大多数应用 | `21_600_000`（6 小时） |
| 较少检查 | `86_400_000`（24 小时） |

在 Android 上，请求少于 15 分钟的间隔会被 WorkManager 自动提高到最低值；在 iOS 上，操作系统可能延长任何间隔。

---

#### `updateTypes`

| | |
|---|---|
| 类型 | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| 必填 | **是** |
| 默认值 | — |

后台任务要检查的更新类型。至少需要一个条目。

---

#### `autoInstall`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

该字段存在于配置类型中，但当前 Android 和 iOS 后台任务只检查更新。即使设为 `true`，也不会下载或暂存 Live Update 更新包。应用收到结果后，必须在前台更新流程中下载并应用。

无论此字段如何，**应用商店更新（Android 应用内更新）都不会自动安装**，因为 Play 在应用更新前要求显示前台提示界面。

---

#### `notificationPreferences`

| | |
|---|---|
| 类型 | [`NotificationPreferences`](#notificationpreferences) |
| 必填 | 否 |
| 默认值 | `undefined`，不发送通知 |

设置后，发现更新时 SDK 可以发送系统通知。后台检查本身不会下载或安装更新。详见[下方字段参考](#notificationpreferences)。

---

#### `respectBatteryOptimization`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

仅限 Android。设为 `true` 时，插件会添加 WorkManager 的 `requiresBatteryNotLow` 约束；设为 `false` 时移除该约束。WorkManager 仍控制任务执行时间；此 API 不会请求电池优化豁免。

---

#### `allowMeteredConnection`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

该字段存在于配置类型中，但当前 Android 工作任务根据 `requireWifi` 选择网络约束；`allowMeteredConnection` 不能覆盖它。需要非计费网络时设为 `requireWifi: true`。设为 `false` 后，检查可能使用移动数据。工作任务不会下载更新包。

---

#### `minimumBatteryLevel`

| | |
|---|---|
| 类型 | `number`，范围 0–100 |
| 必填 | 否 |
| 默认值 | 原生配置中为 `20` |

原生配置接受此值，但当前 Android 和 iOS 后台任务不会据此比较电池电量百分比。启用 `respectBatteryOptimization` 时，Android 使用 WorkManager 的 `requiresBatteryNotLow` 约束。

---

#### `requireWifi`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

在 Android 上要求检查时使用非计费网络。`true` 对应 `NetworkType.UNMETERED`，`false` 对应 `NetworkType.CONNECTED`。当前 iOS 调度器不强制执行此设置。它约束的是可用性检查，而不是更新包下载。

---

#### `maxRetries`

| | |
|---|---|
| 类型 | `number` |
| 必填 | 否 |
| 默认值 | `3` |

配置类型接受此字段，但当前原生调度器不使用它。Android WorkManager 有固定的指数退避重试策略；iOS 由 BGTaskScheduler 决定重新调度。

---

#### `retryDelay`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | 否 |
| 默认值 | 原生配置中为 `5_000`（5 秒） |

配置类型接受此字段，但当前原生调度器不使用它。修改此值不会改变 Android WorkManager 的固定重试策略或 iOS BGTaskScheduler 的时间安排。

---

#### `taskIdentifier`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 否 |
| 默认值 | iOS 使用 `com.aoneahsan.nativeupdate.background`；Android 使用固定的工作名称 |

当前 SDK 接受此字段，但不会用它选择原生任务名称。在 iOS 上，请将插件的固定标识符 `com.aoneahsan.nativeupdate.background` 加入宿主应用 `Info.plist` 中的 `BGTaskSchedulerPermittedIdentifiers`。

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| 成员 | 传输值 | 行为 |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | 后台任务只调用 `getAppUpdateInfo()`。 |
| `LIVE_UPDATE` | `'live_update'` | 后台任务检查 Live Update 是否可用。 |
| `BOTH` | `'both'` | 两者都检查：先检查应用更新，再检查 Live Update。 |

以数组形式传入。`[BackgroundUpdateType.BOTH]` 是 `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]` 的简写。

---

## `NotificationPreferences` {#notificationpreferences}

配置后台检查发送的系统通知。可通过 `BackgroundUpdateConfig.notificationPreferences` 传入，或以后调用 [`setNotificationPreferences()`](./methods.md#setnotificationpreferences) 修改。

### 完整类型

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

### 字段参考

| 字段 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `title` | `string` | `'Update available'` | 通知标题；请通过应用的 i18n 层本地化。 |
| `description` | `string` | `'A new version is ready.'` | 通知正文。 |
| `iconName` | `string` | 平台默认值 | 仅 Android：可绘制资源的名称（如 `'ic_notification'`）。iOS 使用应用图标。 |
| `soundEnabled` | `boolean` | `false` | 是否播放通知提示音；默认关闭，避免更新通知打断媒体播放。 |
| `vibrationEnabled` | `boolean` | `false` | 仅 Android：是否振动。 |
| `showActions` | `boolean` | `true` | 是否显示“立即更新 / 稍后 / 关闭”操作按钮。 |
| `actionLabels` | `object` | 英文默认文案 | 覆盖各操作的文字；完整本地化时请提供全部三个值。 |
| `channelId` | `string` | `'native-update'` | Android 通知渠道 ID；首次发送通知时 SDK 会创建该渠道。 |
| `channelName` | `string` | `'App updates'` | Android 系统设置中显示的通知渠道名称。 |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Android 通知渠道的重要程度；iOS 通知使用系统默认值。 |

---

## `NotificationPriority` {#notificationpriority}

| 成员 | 传输值 | Android 重要程度 | 行为 |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | 静默、不显示角标，也不在锁屏上显示。 |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | 静默；通知栏可见角标，但不悬浮提示。 |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | 标准提示音及短暂悬浮提示。 |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | 悬浮通知、提示音和振动。 |
| `MAX` | `'max'` | `IMPORTANCE_HIGH`，已设上限 | 在 Android 上与 HIGH 相同；Android 8 及以上已移除 `IMPORTANCE_MAX`。 |

iOS 不提供通知渠道级别的优先级；通知始终遵循用户选择的系统级配置。

---

## 建议的生产配置

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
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
本配置参考依据插件仓库截至 <strong>2026-05-11</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
