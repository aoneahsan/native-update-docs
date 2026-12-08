---
sidebar_position: 4
title: App Update — 事件
description: App Update 的七种事件：数据结构、触发条件以及 InstallStatus 枚举。
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update 事件]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — 事件

App Update 接口声明七种事件。Android 在 Play 流程中发出可用性和安装事件；iOS 的 App Store 查询找到较新版本时发出 `appUpdateAvailable`。Web 行为取决于其更新实现；这些事件不能证明浏览器部署或原生二进制文件已经安装。

通过 `addListener()` 订阅；返回句柄上有 `remove()` 方法。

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

灵活更新进行期间，安装状态变化时发出：

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | 新安装状态。 |
| `installErrorCode` | `number` | `status === FAILED` 时的 Play Core 原始错误码；见 [Google 参考](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode)。 |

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

| 成员 | 网络值 | 含义 |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | 初始状态，没有进行中的更新。 |
| `PENDING` | `'PENDING'` | 用户接受提示，下载尚未开始。 |
| `DOWNLOADING` | `'DOWNLOADING'` | 正从 Play 获取字节。 |
| `DOWNLOADED` | `'DOWNLOADED'` | 下载完成，安装尚未开始。 |
| `INSTALLING` | `'INSTALLING'` | Play 正在安装 APK。 |
| `INSTALLED` | `'INSTALLED'` | 已完成，应用将重新启动。 |
| `FAILED` | `'FAILED'` | 安装或下载失败。 |
| `CANCELED` | `'CANCELED'` | 用户在流程中途取消。 |

---

## `appUpdateProgress`

灵活更新下载期间反复发出：

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `percent` | `number` | 0–100。 |
| `bytesDownloaded` | `number` | 已接收字节数。 |
| `totalBytes` | `number` | APK 总大小。 |

Play 控制事件的时间和数量；收到事件时更新进度界面，不要假设固定频率。

---

## `appUpdateAvailable`

`getAppUpdateInfo()` 发现更新时发出。若希望统一通过订阅响应「现在有更新」，而非轮询，可以使用它。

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

| 字段 | 类型 | 说明 |
|---|---|---|
| `currentVersion` | `string` | 已安装版本。 |
| `availableVersion` | `string` | 可用的新版本。 |
| `updatePriority` | `number` | Play 优先级，0–5。 |
| `updateSize` | `number` | TypeScript 中可选；当前原生 Play 可用性事件不提供。 |
| `releaseNotes` | `string[]` | TypeScript 中可选；当前原生 Play 可用性事件不提供。 |
| `storeUrl` | `string` | TypeScript 中可选；当前原生 Play 可用性事件不提供。 |

---

## `appUpdateReady`

灵活更新下载完成、可以调用 `completeFlexibleUpdate()` 时发出：

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

`message` 是 SDK 提供的可读文本。当前 Android 文案为英文；您的界面应使用自身的本地化文案。

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed`

立即更新或灵活更新因任何原因失败时发出：

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

`error` 是人类可读的失败摘要，`code` 是 `UpdateErrorCode` 枚举中的稳定错误码。

---

## `appUpdateNotificationClicked`

用户点按 SDK 发布的系统通知时发出；仅在启用[后台更新](../background-update/overview.md)并选择更新通知时相关。没有数据载荷，事件本身就是信号。

## `appUpdateInstallClicked`

用户点按告知 `appUpdateReady` 的通知中的「安装」或「重启」操作时发出。没有数据载荷。监听器通常直接调用 `NativeUpdate.completeFlexibleUpdate()`。

---

## 清理

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
事件参考已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
