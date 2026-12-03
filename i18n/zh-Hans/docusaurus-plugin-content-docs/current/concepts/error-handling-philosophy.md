---
sidebar_position: 6
title: 处理更新错误
description: 更新失败时保留正常启动路径，不应用未经验证的更新包。
keywords: [native-update error handling, ota signature failure, capacitor ota resilience]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 处理更新错误

检查更新失败，不应让已安装应用变得不可用。正常启动时将 OTA 视为可选路径：继续运行当前更新包；若使用者主动检查，则显示有用的信息，并记录足以调查的细节。

## 拒绝不可信的更新包

配置为强制验签时，SDK 会在应用前检查下载包的完整性和签名。校验和不匹配，或签名无法通过初始化时提供的公钥验证，都必须停止这次更新。不要为了让版本通过而关闭验签。修复已签名产物、配置的密钥或后端选择，再用测试频道重试。

更新服务器 URL 必须使用 HTTPS。localhost 上的 CLI 检查服务器不实现 v5 设备更新契约，不能代替测试后端。

## 分别处理每个异步步骤

原生 `sync()` 只检查有无更新，不下载、暂存或应用。完整的前台流程应先检查，再下载并应用选中的更新包；新应用渲染成功后调用 `notifyAppReady()`。每一步都要处理失败：检查失败时当前应用仍可使用；下载或验签失败时当前更新包必须保持有效。确认实际运行的版本后，才能报告成功。

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // 继续显示已安装的应用。
}
```

`reportUpdateFailure` 和 `showAvailableUpdate` 代表您应用中的界面与记录函数。若错误细节可能包含 URL 或标识符，不要直接显示在公共界面。方法提供文档化错误代码时可使用它；原生拒绝与 Web 错误的形状不一定相同。检查后再读取 `code`，不要假设每种错误都有该属性。

## 后台检查尽力执行

Android WorkManager 和 iOS BGTaskScheduler 决定何时运行计划任务。当前原生后台任务只检查可用性，可能发送“有更新”通知；它们不下载或安装更新包。应用关闭时 JavaScript 桥接可能尚未挂载，因此不能依赖 JS 事件监听器保存持久结果。需要当前答案时，在启动或恢复时再次检查。

## 确认运行中的更新包

只有从新应用的更新包成功渲染后，才调用 `notifyAppReady()`。若应用无法启动，原生回滚路径可能恢复上一个已验证版本。上线前请用测试构建和频道验证。仅 CLI 验签成功，不能证明设备端安装或回滚成功。

## 相关内容

- [在线更新方法](/reference/sdk/live-update/methods)
- [安全错误代码](/reference/sdk/security/error-codes)
- [发布前测试更新包](/how-to/test-bundles-locally)

## 维护团队

[Native Update 团队](/about)维护本页。
