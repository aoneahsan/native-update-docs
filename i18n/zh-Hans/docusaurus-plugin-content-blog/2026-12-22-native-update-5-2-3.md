---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Native Update 5.2.3 发布说明，并包含 5.2.0 至 5.2.2：重写的 iOS 实时更新、Swift Package Manager、按平台分开的更新包，以及可直接运行的示例项目。"
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0 于 2026 年 12 月 18 日发布到 npm，5.2.3 随后于 12 月 22 日发布。如果你在使用较早的 5.2 版本，请安装 5.2.3：下面的所有修复都在其中。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [5.2.3] - 2026-12-22

### 新增

- **可以直接运行的示例项目。** 一个 Capacitor 应用，以及为它提供更新的 Express 服务器，已在 [native-update-examples](https://github.com/aoneahsan/native-update-examples) 公开。npm 上的仓库链接现在会打开这里。
- README 的许可部分写明了免费方案包含的内容：全部功能、30 个应用和 5,000 名月活跃用户。

### 变更

- 改用 Rollup 5 构建。包的入口和 API 与 5.2.2 相同。

## [5.2.2] - 2026-12-22

### 修复

- **Web：首次访问时 `checkForUpdate()` 不再抛出错误。** 尚未安装任何内容的浏览器会得到结果，而不是错误。
- **插件拒绝的下载 URL 会如实报告为被拒绝，** 并带有自己的错误码，而不是报告为网络故障。
- **Swift Package Manager 可以重新安装插件。** 5.2.0 和 5.2.1 中的 `Package.swift` 指向了我们的示例应用文件夹，现在已重新指向插件。

### 新增

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy)。** 一个 Native Update 应用现在可以为每个平台保存单独的更新包，这正是 React Native 的 Hermes 包所需要的。默认值仍为 `all`。

### 安全

- 插件背后的服务在 2026-12-20 进行了一轮修复：经隧道传输的 IPv6 Webhook 地址会被拒绝，删除账户和下载密钥库需要近期登录过，其他账户也无法再得知存在哪些应用 ID。您的应用无需任何改动。

## [5.2.1] - 2026-12-19

### 修复

- **iOS：系统重新启动应用后，后台检查仍可运行。** 设置、服务器 URL 和密钥保存在设备上，检查不再需要先运行 Web 代码。请在 AppDelegate 中添加 `NativeUpdateBackgroundTask.register()`。
- **iOS 和 Android：已回滚的版本不会再提供给该设备。** 修正后的构建照常提供。
- **iOS：后台模式是 `fetch`。** 较早的指南写了一个 Apple 并不存在的模式。请检查您的 `Info.plist`。

## [5.2.0] - 2026-12-18

### 新增

- **iOS 实时更新已重建并通过验证**，测试环境为 iPhone 17 模拟器（iOS 26），遵循与 Android 相同的规则。已签名的更新包可以应用并在冷启动后继续生效；活动更新包在首个页面加载之前就已提供，因此不会闪现内置文件。两次未确认的冷启动会触发回滚，完整性校验失败会立即回滚，新的 App Store 构建会停用较旧的更新包，`notifyAppReady()` 会清理活动更新包及其回滚目标以外的所有内容。更新包移至 Application Support，并排除在备份之外；5.1.0 及更早版本的更新包会在首次启动时迁移。
- **[Swift Package Manager](/platforms/ios)。** 软件包附带 `Package.swift`，`npx cap add ios` 在 Capacitor 9 上会使用它。CocoaPods（`NativeUpdate.podspec`）仍然可用。
- **隐私清单。** iOS 插件按 App Store Connect 的要求声明其对 UserDefaults 和文件时间戳的使用（`PrivacyInfo.xcprivacy`）。
- **原生 iOS SDK。** `NativeUpdateSDK` 1.4.0 是一个 Swift 软件包，从独立的公开仓库（[aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)）发布，为原生 Swift 应用带来已签名的资源更新、增量补丁和最低版本（`sdk/ios/README.md`）。React Native（`native-update-react-native` 1.4.0）现在基于同一个 Swift 核心支持 iOS。

### 变更

- 在 iOS 上，应用更新后以相同设置调用 `configure()` 会成功返回，而不再拒绝，与 Android 一致，因此新更新包的启动代码可以运行。不同的配置在 `reset()` 之前仍会被拒绝。
- iOS 的 `requestReview()` 使用 `AppStore.requestReview(in:)`，并返回 `shown`/`displayed` 和 `allowed`/`canRequest`，键名与 Android 相同。
- 当应用未在设备所在地区的商店上架时，iOS 的 `getAppUpdateInfo()` 返回 `updateAvailable: false`，而不是失败。`openAppStore()` 只接受数字形式的 App Store ID，并直接打开 `apps.apple.com`。
- 只有当应用的 `Info.plist` 允许该任务 ID 时，iOS 才注册后台检查，因此缺少该条目不再导致应用在启动时崩溃。

### 修复

- iOS 错误现在以正确的 `code` 和 `message` 传到 JavaScript。此前，App Store 更新调用中两者是颠倒的。
- 无法连接服务器时，iOS 的 `getLatest()` 会以 `NETWORK_ERROR` 拒绝，与 Android 一致（ISSUE-14）。
