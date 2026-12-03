---
sidebar_position: 3
title: Web 平台指南
description: Native Update 在浏览器中的行为，以及已部署的 Web 应用如何取得新构建。
keywords: [native-update web, capacitor web, service worker updates, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Web 平台指南

浏览器使用插件的 Web 实现，而不是 Android 或 iOS 桥接。这样，共用应用代码在 Web 开发和部署时仍可调用，但更新路径不同于原生 OTA。

## 更新检查

在 Web 上，`getLatest()` 检查当前 service worker 注册中是否有等待接管的 worker。`checkForUpdate()` 以通常的可用性格式报告结果。`sync()` 请求更新该注册；若存在等待中的 worker，就向其发送 `SKIP_WAITING` 并返回 `UPDATE_AVAILABLE`。它不会下载或解压原生更新包 ZIP。

浏览器资源来自 Web 部署。新的无缓存 PWA worker 就绪后，可以接管已打开的标签页；应用应重新获取当前数据，不必强制重载页面。请在 Web 应用自身的启动流程中注册 worker。不要通过 `setInterval` 轮询更新，也不要指望浏览器中的 `sync()` 安装原生更新包。

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // 应用自己的 service worker 负责接管；按需重新获取数据。
}
```

## 其他浏览器方法

`current()`、`list()`、`set()` 和 `delete()` 为 SDK 兼容性维护浏览器本地的更新包清单，不会替换已部署的 Web 文件。`notifyAppReady()` 将当前模拟更新包标记为正常；仅在应用明确调用 `reload()` 时才重新加载页面。

`getAppUpdateInfo()` 在 Web 上报告没有商店安装包更新。`performImmediateUpdate()`、`startFlexibleUpdate()` 和 `completeFlexibleUpdate()` 在 Web 上不可用。`requestReview()` 不能显示原生商店评价界面，返回 `shown: false` 和 `displayed: false`。如需 Web 评价入口，请提供针对应用的商店链接。

`configure({ config })` 接受插件配置。使用更新服务器时，URL 必须是 HTTPS。敏感密钥不会跨浏览器会话持久保存；每次初始化都应传入。`getSecurityInfo()` 报告安全设置，不返回密钥指纹。

## 验证对应的平台路径

验证 Web 更新时，构建并提供实际产物，然后检查新部署的 service worker 与网络响应。Android 或 iOS 更新包的下载、签名验证、激活和启动失败回滚应在原生构建上测试。本地 CLI 的 `server start` 命令只提供供检查的元数据，不是 v5 设备更新后端。

平台契约见[在线更新方法](/reference/sdk/live-update/methods)和[后台更新概览](/reference/sdk/background-update/overview)。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 和本页。
