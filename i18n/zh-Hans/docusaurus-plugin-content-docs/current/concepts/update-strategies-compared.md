---
sidebar_position: 3
title: 选择应用更新包的时机
description: 比较 Native Update 更新包的立即应用和下次启动应用流程，并了解后台检查能做到什么。
keywords: [native-update update timing, capacitor OTA next start, applyUpdate, downloadUpdate, background update checks]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 选择应用更新包的时机

Native Update 将检查、下载和应用更新包分开。在 Android 与 iOS 上，`sync()` 只检查有无可用版本，不下载或应用。若 `checkForUpdate()` 返回可用更新，应用自行决定何时安装。

## 两种受支持的安装流程

| 流程 | 确认有更新后的 SDK 调用 | 使用者会看到什么 |
|---|---|---|
| 立即应用 | `downloadUpdate()`，再 `applyUpdate(bundle.bundleId)` | WebView 加载新更新包；当前内存中的状态会丢失。 |
| 下次启动应用 | `downloadUpdate()`，再 `set({ ...bundle, applyOn: 'next-start' })` | 当前会话继续；下次冷启动加载新更新包。 |

多数应用适合在下次启动时切换。下载期间显示进度，并说明何时会重启。对于使用者主动选择“立即更新”或紧急修复，下载并验证完成后可立即应用；先保存重载时会丢失的工作。

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

若要在当前会话应用，将 `set()` 调用换成 `await NativeUpdate.applyUpdate(bundle.bundleId)`，并事先向使用者说明页面会重载。

## `updateStrategy` 的作用

配置类型中有 `updateStrategy`，旧示例可能给出 `on-app-resume` 或 `manual` 等值。但当前 Android 和 iOS 的 `sync()` 不会把它当作跨平台自动安装策略。不要依靠 `updateStrategy` 下载、暂存或应用版本。请使用上面的明确调用，并在应用内测试切换时机。

## 后台检查

`enableBackgroundUpdates()` 在操作系统允许的时间安排更新检查。当前 Android 与 iOS 后台任务会报告可用版本；即使设置了 `autoInstall`，也不会预先下载在线更新包。应用启动或恢复时做一次前台检查，再由应用决定下载和应用，仍然有用。

## 实际选择流程

1. 在启动或恢复时调用 `checkForUpdate()`。
2. 如有版本可用，显示适当的提示或进度状态。
3. 使用 `downloadUpdate()` 下载。
4. 需要稍后切换时用 `set({ ...bundle, applyOn: 'next-start' })`；接受立即重载时用 `applyUpdate()`。
5. 新版本成功渲染后调用 `notifyAppReady()`，使启动失败回滚能区分正常启动与崩溃。

完整生命周期见 [OTA 更新如何工作](./how-ota-updates-work.md)、[在线更新方法](/reference/sdk/live-update/methods)和[后台更新概览](/reference/sdk/background-update/overview)。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 和本页。
