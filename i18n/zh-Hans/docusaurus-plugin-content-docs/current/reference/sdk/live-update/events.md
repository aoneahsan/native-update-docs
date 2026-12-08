---
sidebar_position: 5
title: Live Update — 事件
description: Live Update 的 downloadProgress 与 updateStateChanged 事件：数据结构、触发时机及监听器清理示例。
keywords: [native-update 事件, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — 事件

Live Update 生命周期中会发出两种事件。通过 `addListener()` 订阅；不再需要监听器时，调用返回句柄上的 `remove()`，通常在组件卸载或应用关闭时清理。

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

下载更新包时反复发出。事件间隔由平台决定，通常约每 100 毫秒或每增加 1% 发出一次，以较低频率为准。可直接用于界面进度条，无需额外节流。

### 数据结构

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`。 |
| `bytesDownloaded` | `number` | 已接收的字节数。 |
| `totalBytes` | `number` | 更新包总字节数；收到响应标头后即可取得。 |
| `bundleId` | `string` | 当前下载的包的稳定标识符，可用于区分并行下载。 |

### 触发时机

- 在 `download()` 或 `downloadUpdate()` 下载期间，每次进度变化发出一次。
- 该包的最后一个事件中 `percent === 100`。接下来表示包可用的信号是 `status: READY` 的 `updateStateChanged`。

### 示例

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

更新包的 [`BundleStatus`](./enums.md#bundlestatus) 改变时发出，特别适合判断「新包是否已经启用」。

### 数据结构

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | 新状态。 |
| `bundleId` | `string` | 更新包标识符。 |
| `version` | `string` | 状态变化包的 SemVer 版本。 |

### 常见状态顺序

```
PENDING → DOWNLOADING → READY → ACTIVE
```

验证失败或下载取消时，状态会变为 `FAILED`。

### 触发条件

| 状态变化 | 触发原因 |
|---|---|
| `→ PENDING` | 服务器返回新版本，但尚未开始下载。 |
| `→ DOWNLOADING` | 调用 `download()` 或 `downloadUpdate()` 后开始下载。 |
| `→ READY` | 下载**且**验证完成。 |
| `→ ACTIVE` | 调用 `applyUpdate()`，或用 `set()` 暂存的包在指定启动时启用。 |
| `→ FAILED` | 验证失败、下载取消，或由于上次启动未调用 `notifyAppReady()` 而触发自动回滚。 |

### 示例：显示「重启以应用更新」

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## 清理监听器

`addListener()` 返回的句柄有 `remove()` 方法，不再需要时调用：

```typescript
await handle.remove();
```

如需一次移除全部监听器（例如退出登录或测试结束）：

```typescript
await NativeUpdate.removeAllListeners();
```

这会移除插件所有事件类型上通过 `addListener()` 添加的监听器，不仅限于 Live Update。

---

## 常见问题

- **React 组件卸载时忘记调用 `remove()`。**组件每次渲染都注册新监听器，会累积订阅。请在 `useEffect` 清理函数中移除。
- **卸载后仍由监听器更新组件状态。**可用挂载状态检查或 ref 保护状态更新。
- **下载开始后才订阅。**应在调用 `download()` 或 `downloadUpdate()` 前注册，避免错过首个进度事件。

---

<div className="nu-author-card">
事件参考已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
