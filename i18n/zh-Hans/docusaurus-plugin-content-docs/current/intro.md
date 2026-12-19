---
sidebar_position: 1
title: 简介
description: native-update 是 Capacitor 插件，提供 OTA Web 更新包、商店版本检查、原生评价提示和后台更新检查。
keywords: [capacitor, native-update, OTA, live updates, hot reload, app updates, in-app updates, app review, code-push alternative]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# 简介

**`native-update` 是 Capacitor 插件，用于 OTA Web 更新包、商店版本检查、原生评价提示和后台检查。** OTA 可在不重新构建原生安装包的情况下交付兼容的 Web 资源。原生代码变更仍须发布新的商店版本。SDK 可以连接 Native Update 托管服务，也可以连接实现了公开 HTTP 契约的自建服务器。

软件包在 npm 上以 [`native-update`](https://www.npmjs.com/package/native-update) 发布，由 Native Update 团队构建和维护。从 4.1.2 版起使用专有的 Native Update License；较早版本保留发布时的许可。

不用 Capacitor？同一个账户、方案和控制台也服务于 [React Native SDK](/frameworks/react-native)、[Flutter SDK](/frameworks/flutter)，以及 [Android](/frameworks/native-android) 和 [iOS](/frameworks/native-ios) 的原生 SDK。每篇指南都列出在哪个平台上能更新什么。

## 提供哪些功能？

| 功能 | 替代的工作 | 概要 |
|---|---|---|
| **OTA 在线更新** | CodePush／EAS Update／cap-go.com | 向已安装应用交付 JS 与资源更新包，包含频道、签名和回滚。 |
| **应用内商店更新** | 自行查询 `itunes.apple.com` 或 `play.google.com` 的版本 | 通过一套 API 包装 Google Play 应用内更新和 iOS App Store 版本检查。 |
| **应用评价提示** | 自行包装 `SKStoreReviewController` 与 Play Core | 在合适时机请求原生评价界面，并对请求频率设置默认限制。 |
| **后台更新** | 自行安排 WorkManager 与 BGTaskScheduler | 考虑电量和网络条件的后台检查，可选择显示通知。 |

这些功能通过一套公共 API 提供。Android、iOS 和 Web 的某些设置与行为不同；发布前请查阅相应平台指南和[配置参考](/reference/sdk/core/config)。

## 适合谁？

- **Capacitor 应用团队：**希望在 Capacitor 9 上获得类似 CodePush 的 OTA 更新，而不依赖 Microsoft 已弃用的 App Center。
- **使用 React、Vue、Angular 或原生 JavaScript 的 Capacitor 应用：**SDK 不绑定前端框架，示例按框架提供。
- **想自行运行更新服务器的团队：**HTTP 契约已完整记录，CLI 可生成一个实现该契约的小型 Express 服务器。
- **想使用托管服务的团队：**同一 SDK 只需更改配置即可连接[Native Update 服务](https://nativeupdate.aoneahsan.com)。

## 它不能做什么？

以下边界会影响您的发布方案：

- **不是 CodePush 的直接替换。** HTTP 契约不同，参见[迁移指南](/how-to/migrate-from-codepush)。
- **单独安装 SDK 并不构成完整系统。** 还需要 Native Update 托管服务，或实现公开契约的自建服务器。
- **不替您安装原生二进制更新。** 此处的“应用更新”指通过 App Store 或 Play Store 请求操作系统更新，而不是代替使用者下载并安装 APK。
- **不能替代 App Store 或 Play Store 审核。** OTA 只更新现有应用内兼容的 Web 资源。原生代码变更仍须提交商店。请按您分发的功能和内容核查商店现行规则。

## 60 秒了解架构

```mermaid
flowchart LR
    A[您的 Capacitor 应用] -- 检查 --> B[更新服务器]
    B -- 更新包 URL --> A
    A -- 下载并验签 --> A
    A -- 重载 WebView --> A
    C[CLI：打包、签名、发布] --> B
    D[控制台] --> B
```

1. CLI 根据已构建的 Web 应用（`dist/`、`build/` 等）制作更新包，移除开发文件，用您的私钥签名并上传。
2. 应用在启动或恢复时调用 `NativeUpdate.checkForUpdate()` 查询可用更新。原生后台任务也可按系统安排检查，但应用关闭时不会执行您的 JavaScript 流程。
3. 要安装可用更新，依次调用 `checkForUpdate()`、`downloadUpdate()` 和 `applyUpdate()`。插件通过 HTTPS 下载，在设备上使用公钥验证校验和与签名后再应用。

## 接下来读什么？

- **第一次使用：**先看[安装](/getting-started/installation)，再看[快速开始](/getting-started/quick-start)。
- **已经安装：**查阅[在线更新](/reference/sdk/live-update/overview)、[应用更新](/reference/sdk/app-update/overview)、[应用评价](/reference/sdk/app-review/overview)和[后台更新](/reference/sdk/background-update/overview)参考。
- **正在选择后端：**阅读[后端概览](/backend/overview)。

## 常见问题

### `native-update` 能替代 CodePush 吗？

可以作为替代方案，但不是直接兼容。CodePush 曾采用下载并切换 JavaScript 更新包的模型；`native-update` 在 Capacitor 9 上提供类似流程，并使用您可控制的公开 HTTP 契约。具体改动见[迁移指南](/how-to/migrate-from-codepush)。

### 支持 Capacitor 7 或 6 吗？

当前主版本 v5.x 要求 Capacitor 9。`package.json` 中的 peer dependency 为 `@capacitor/core ^9.0.0`。v5 不支持更早的 Capacitor 主版本；在升级应用的原生外壳之前，请使用与之匹配的旧版 Native Update。对于 Capacitor 8，请使用 `native-update@^4.4.7`（npm 标签为 `capacitor8`）。

native-update 4.x（Capacitor 8）仅在 2027 年 2 月 14 日之前获得安全修复。此后不再发布任何版本；请使用 native-update 5 和 Capacitor 9。

### 费用是多少？

在 Native Update License 约束下，您可以免费安装 npm 包，并在自己构建的应用中使用。[托管服务](https://nativeupdate.aoneahsan.com)提供 Free 和付费方案，价格见其价格页面。也可以连接实现了公开契约的自建服务器；切换只需更改配置。

### Apple 或 Google 会批准使用它的应用吗？

每个应用和版本是否获批，由 Apple 或 Google 决定。SDK 旨在更新现有应用内兼容的 Web 资源，但使用它并不保证获批。原生代码与能力变更仍需要商店版本。请按您的用途查看 [App Store 审核指南](https://developer.apple.com/app-store/review/guidelines/)和 [Google Play 政策](https://play.google.com/about/developer-content-policy/)。

### 能给更新包签名吗？

可以，v5 默认要求已签名更新。CLI 提供 `keys generate`、`bundle sign` 和 `bundle verify`。签名器与验证器均使用 RSA-SHA256（RSASSA-PKCS1-v1_5 加 SHA-256），支持 RSA 2048 与 4096 位密钥。设备在加载更新包之前验签。

### 如何回滚有问题的更新？

`NativeUpdate.reset()` 会让设备回到随 App Store／Play Store 二进制版本提供的更新包。在控制台或 API 中把版本设为非活动状态，可阻止新设备下载，但不会重置已安装的设备。后者需要本地 `reset()` 或修复版本；启动失败自动回滚也可能恢复上一个可用更新包。

### 源码在哪里？

Native Update 是 SaaS 产品，不是开源软件。已发布软件包（包含编译后的代码和类型定义）在 [npm](https://www.npmjs.com/package/native-update) 上，产品源码为私有；本站是公开参考文档。

<div className="nu-author-card">
<strong>关于 Native Update</strong>

Native Update 及本文档由 Native Update 团队构建和维护。如有问题或发现文档遗漏，请通过<a href="https://nativeupdate.aoneahsan.com/contact">联系页面</a>告知我们。
</div>
