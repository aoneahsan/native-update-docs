---
sidebar_position: 1
title: Live Update — 概览
description: Live Update API 可通过无线更新向已安装的 Capacitor 应用交付 JavaScript 更新包。先了解工作方式，再阅读方法、类型、枚举、事件和配置参考。
keywords: [native-update Live Update, Capacitor OTA API, 无线更新, native-update sync, 更新包]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — 概览

**`native-update` 的 Live Update API 可通过无线更新向已安装的 Capacitor 应用交付 JavaScript 更新包，在运行时替换随应用打包的网页资源，无须重新构建或提交应用。**它是插件的四项功能之一（另外三项为 App Update、App Review 和 Background Updates），也是接口最多的一项：20 个方法、11 种类型、5 个枚举、2 个事件和一个配置对象。

本页介绍整体工作方式。完整接口说明见：

- [方法](./methods.md)：每个公开方法的 TypeScript 签名、参数、返回值、错误和示例
- [类型](./types.md)：`BundleInfo`、`SyncOptions`、`SyncResult`、`DownloadOptions` 等
- [枚举](./enums.md)：`UpdateStrategy`、`UpdateMode`、`BundleStatus`、`SyncStatus`、`ChecksumAlgorithm`
- [事件](./events.md)：`downloadProgress`、`updateStateChanged`
- [配置](./config.md)：`LiveUpdateConfig` 各字段说明

## 何时使用 Live Update

| 您的需求 | 适合使用 Live Update？ | 说明 |
|---|---|---|
| 不提交 App Store 或 Play Store 版本，直接修复 JS、CSS 或资源文件 | ✅ 是 | 最常见的用途。 |
| 下载完成后立即应用紧急修复 | ✅ 是 | 在用户预期应用重新加载的时机调用 `applyUpdate()`。 |
| 按渠道测试不同功能 | ✅ 是 | 使用 `production`、`staging`、`beta` 等渠道及 `setChannel()`。 |
| 向一定比例的用户逐步发布 | ✅ 是 | 将后端返回的发布比例结果接入同步流程。 |
| 提示用户更新应用商店中的原生版本 | ❌ 否 | 请使用 App Update API。 |
| 替换原生 Kotlin 或 Swift 代码 | ❌ 否 | 原生代码变更仍需提交商店版本。 |
| 在用户离线时静默更新应用 | ❌ 否 | 更新需要通过 HTTP 获取文件。 |

## 工作模型

```mermaid
stateDiagram-v2
    [*] --> Active: bundle shipped with the binary
    Active --> Downloading: downloadUpdate() after an update check
    Downloading --> Ready: checksum + signature verify
    Downloading --> Failed: verification or network error
    Ready --> Active: applyUpdate() or a staged next cold start
    Active --> Active: notifyAppReady() locks in the new bundle
    Active --> [*]: reset() rolls back to the original
```

设备上的每个更新包都处于五种状态之一（定义见[枚举](./enums.md#bundlestatus)）。方法可以查看当前状态、推进更新流程或执行回滚。

## 更新包生命周期

1. **应用启动**时加载随原生安装包发布的资源，或最近激活的 OTA 更新包。
2. **调用 `checkForUpdate()`**，通常在启动或恢复前台时调用。插件向更新服务器查询此设备所属渠道的最新版本。在 Android 和 iOS 上，`sync()` 也会检查更新，但不会安装。
3. 如果有可用更新，**您的代码调用 `downloadUpdate()`**。插件尽可能下载差量补丁，否则下载完整 ZIP；之后验证 SHA-256 和 RSA-SHA256 签名，再将更新包保存为 `READY` 状态。
4. 在用户预期应用重新加载的时机，**您的代码调用 `applyUpdate()`**。如果想下次启动时再切换，下载后改用 `set({ ...bundle, applyOn: 'next-start' })`。
5. 新更新包成功渲染后，**您的代码调用 `notifyAppReady()`**。如果连续两次冷启动都没有调用它，插件会回滚到先前的更新包。
6. **回滚**（`reset()`）会将设备恢复到随 App Store 或 Play Store 原生安装包发布的资源。

## 方法分类

20 个方法分为六组：

| 分类 | 方法 | 用途 |
|---|---|---|
| **同步与检查** | `sync`, `getLatest`, `checkForUpdate` | 查询服务器并判断是否需要操作。 |
| **下载** | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | 获取更新包字节；查看或取消进行中的传输。 |
| **应用与回滚** | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | 激活已下载的更新包、确认新版本运行正常或恢复旧版。 |
| **查看** | `current`, `list` | 查询设备上已有的更新包。 |
| **配置** | `setChannel`, `setUpdateUrl` | 切换渠道；`setUpdateUrl` 已弃用且不起作用，因为服务器配置已锁定。 |
| **维护** | `delete`, `validateUpdate` | 清理旧更新包；重新验证已保存的更新包。 |

## 每个 Live Update 流程都需要什么

生产环境中，以下三点不可省略：

1. **签名更新包。**在[配置](./config.md)中设置 `requireSignature: true` 并配置 `publicKey`。未签名更新包只适用于开发环境。
2. **首次有意义的渲染完成后调用 `notifyAppReady()`。**否则，新更新包可能被视为启动失败，并在连续冷启动失败后回滚。
3. **`serverUrl` 使用 HTTPS。**启动时会拒绝普通 HTTP；iOS App Transport Security 也会阻止该请求。插件在所有平台上提供一致的错误。

## 使用费用

SDK 端无使用费：按照 [Native Update 许可证](/about)，您可以在自己开发的应用中免费使用 npm 包。服务器端有两种选择：

- **使用托管的 [Native Update 服务](https://nativeupdate.aoneahsan.com)**：Free 套餐适合小型应用；付费套餐见其价格页面。
- **运行自己的服务器**：实现 [API 契约](/backend/api-contract)即可。

SDK 不包含向第三方发送数据的遥测钩子。

## 常见问题

### 更新包最大可以有多大？

`maxBundleSize` 默认为 100 MB，`maxUncompressedBundleSize` 默认为 500 MB；两者都可以在 [Live Update 配置](./config.md)中调整。决定 OTA 发布内容时，也请考虑用户的网络状况。

### 可以通过 Live Update 推送原生代码吗？

不可以。插件只替换网页层（JavaScript、HTML、CSS、字体、图片、JSON 以及随网页构建产物打包的其他资源）。修改编译后的 Kotlin 或 Swift 代码，需要发布新的商店安装包。

### 回滚如何判断更新包“损坏”？

新更新包每次冷启动后若未调用 `notifyAppReady()`，就计为一次启动失败。连续两次失败后，下一次冷启动会将其视为无效并回滚。要阻止有问题的版本继续下发，请在服务器端停止该版本的发布。已安装该版本的设备仍需自行回滚，或接收修复版本。

### 支持差量更新吗？

支持。对于后端已为设备当前更新包生成补丁的情况，v5 可以下载经过验证的 `NUDELTA/1` 复制/字面量补丁。客户端会检查补丁校验和、来源包校验和、操作边界、目标大小及最终目标校验和，然后验证正常的更新包签名。补丁处理失败时会自动改为下载已签名的完整 ZIP。设置 `enableDeltaUpdates: false` 可强制下载完整包。

### 默认提供哪些渠道？

SDK 不强制限定渠道名称。常见名称有 `production`、`staging`、`beta`、`dev`。后端资源通常允许自由填写渠道字符串；请在控制台查看您的应用实际上允许哪些渠道。

### 可以在模拟器上更新吗？

在[配置](./config.md)中设置 `allowEmulator: true`，即可在 Android 模拟器或 iOS Simulator 上测试。默认值为 `false`。

---

<div className="nu-author-card">
参考文档由 Native Update 团队编写。权威来源为插件仓库的 <code>src/definitions.ts</code>。发现不一致？<a href="https://nativeupdate.aoneahsan.com/contact">请告诉我们</a>。
</div>
