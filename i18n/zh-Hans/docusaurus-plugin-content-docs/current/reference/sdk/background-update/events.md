---
sidebar_position: 4
title: Background Update — 事件
description: 定时检测完成、更新通知显示或被操作时发出的事件。
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update 后台事件]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — 事件

原生后台工作任务负责检测是否有更新，不会下载、暂存或应用 Live Update 包。这些事件来自原生代码的观察结果；只有应用的 WebView 和桥接层运行时，JavaScript 监听器才能收到事件。工作任务可能在应用关闭后运行，因此**不要只依赖事件监听器记录后台检测结果**。应用再次打开时应重新检测。

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

类型定义包含 `checking`、`downloading` 和 `installing` 状态，但当前 Android 和 iOS 后台工作任务只发出最终的 `completed` 或 `failed` 状态。事件中的 `percent: 100` 不代表下载进度。

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

如果需要诊断信息，可在应用运行时订阅：

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

工作任务运行时可能没有已挂载的 WebView。上次启动时注册的监听器不会在已关闭的应用中自动重建。如需立即获得前台结果，请使用 `checkForUpdate()`；对于定时任务，应使用原生通知，并在应用恢复运行时检查状态。

## `backgroundUpdateNotification`

原生通知管理器发布「有更新」通知时，会发出 `shown`。应用桥接层处于活动状态时，通知操作可能发出 `tapped` 或 `dismissed`。该事件不表示更新包已下载。

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

在该页面上，应重新检测更新，再明确执行前台下载和应用流程。`applyUpdate()` 需要已选定且下载完成的更新包；后台检测后若没有更新包，直接调用它不是有效的安装流程。操作系统可能向已关闭应用发送通知，却不向 WebView 传递事件，因此应用启动和恢复运行时也必须独立处理。

<div className="nu-author-card">
事件结构定义于 <code>src/definitions.ts</code>；原生行为已于 <strong>2026-12-02</strong> 对照 Android 和 iOS 工作任务核查。
</div>
