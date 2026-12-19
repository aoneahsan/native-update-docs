---
sidebar_position: 2
title: iOS 平台指南
description: 在 iOS Capacitor 应用中接入 native-update：Info.plist、BGTaskScheduler、后台模式、ATS、应用内评价节流、Keychain、App Store 审核及隐私清单。
keywords: [native-update iOS, Capacitor iOS OTA, BGTaskScheduler 标识符, SKStoreReviewController, iOS 后台应用刷新, App Store 审核]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS 平台指南

`native-update` 在 iOS 上是用 Swift 编写的 Capacitor 插件。运行时 SDK 通过 Capacitor 桥接访问 iOS。后台任务需要宿主应用启用相应能力；跳转 App Store 和请求评价则使用平台 API。本页说明宿主应用所需配置及设备验证方法。

接入工作分为五部分：部署目标与 Capacitor 版本、Info.plist 内容（BGTaskScheduler 标识符、后台模式、ATS）、隐私清单、App Store 审核准则，以及 TestFlight / Xcode 调试。下文按新 Capacitor iOS 项目的接入顺序说明。

## 部署目标与依赖

插件的 `NativeUpdate.podspec` 要求 `ios.deployment_target = '16.0'`。宿主应用的 `ios/App/Podfile` 应达到或高于此版本。5.2.0 已在 iOS 模拟器上测试；发布升级后的应用前，请在真机上检查。

插件只依赖一个包：用于解压更新包的 [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9，SPM 和 CocoaPods 会自动获取。Swift Package Manager（Xcode 15 及以上的 `File → Add Package Dependencies`）和旧版 CocoaPods 路径都可用。Capacitor 9 倾向使用 SPM；插件支持两者。使用 SPM 时：

```
File → Add Package Dependencies → choose the `native-update` package
```

使用 CocoaPods 时：

```bash
cd ios/App
pod install
```

`npx cap sync ios` 会执行您已配置的方式。Capacitor 核心包可以混用 SPM 与 CocoaPods，但在同一项目中对 `native-update` 混用两者可能造成头文件搜索路径冲突；请选定一种方式并保持一致。

## Info.plist 配置

若启用后台检查，请在宿主应用的 `ios/App/App/Info.plist` 中加入任务标识符和后台应用刷新模式。iOS 根据宿主应用的文件读取运行时能力。

### BGTaskSchedulerPermittedIdentifiers

后台更新使用 `BGTaskScheduler`（iOS 13 及以上）。iOS 只会启动标识符在此允许列表中的后台任务。缺少标识符时，每次 `BGTaskScheduler.shared.submit()` 都会返回 `.notPermitted`，后台更新不会运行。

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

该标识符允许 iOS 注册后台任务。当前 `BGAppRefreshTask` 流程只检查更新是否可用，不会下载或应用 Live Update 更新包；运行时间由 iOS 决定。

如果您分叉插件并修改标识符，必须同时修改此键和插件 `BackgroundUpdatePlugin.swift` 中的常量。字符串必须完全一致，否则 iOS 会拒绝注册。除非清楚后果，否则不要修改：现有用户已调度的任务会失去对应注册，直到下次启动重新调度。

### UIBackgroundModes

当前后台更新功能使用 `BGAppRefreshTask`，要求启用后台应用刷新模式；它不注册 `BGProcessingTask`。

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

在 Xcode 的 Signing & Capabilities 面板中，为宿主应用启用后台获取/应用刷新能力。请检查构建完成的应用中生成的 `UIBackgroundModes` 值。

此 API 不需要“Remote notifications”能力。可选的 iOS “有可用更新”通知是在后台检查后发送的本地通知，不使用 APNs。若要依赖此通知，请先请求本地通知权限。

请在应用启动时注册后台任务，这样即使 iOS 在不显示界面的情况下打开应用，也能执行检查：

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

插件通过 HTTPS 的 URLSession 下载更新包。Apple 默认启用 App Transport Security（ATS），会拒绝普通 HTTP。插件自己的 Info.plist（属于框架，不属于宿主应用）明确将所有 `NSAllowsArbitraryLoads*` 标志设为 `false`，防止宿主应用意外允许任意网络加载时降低安全性。

CLI 的 `server start` 是本地检查服务器，不是 v5 设备更新后端。添加 ATS 例外不会让它兼容原生 SDK。设备测试请使用托管服务，或实现 [API 契约](/backend/api-contract)的 HTTPS 后端。

### 更新提示文案（可选）

插件使用 `SKStoreReviewController` 请求应用内评价，文案由系统处理。插件**不会**通过 iOS 控制的更新提示界面向用户请求更新；Apple 没有与 Android Play 应用内更新相同的“应用更新提示”API。如果希望跳转 App Store 前显示自定义提示，请在自己的 React、Vue 等界面中显示，并在用户确认后调用 `NativeUpdate.openAppStore()`。

## 隐私清单（iOS 17.4 及以上）

Apple 要求隐私清单声明某些“必须说明理由”的 API 用途。从 5.2.0 起，插件自带包含下列两项的 `PrivacyInfo.xcprivacy`，Xcode 会将其纳入应用的隐私报告。使用更早版本的应用需在自己的清单中声明。见 [Apple 隐私清单文档](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files)。

iOS 源码使用了与此示例相关的两类 API：

`NSPrivacyAccessedAPICategoryUserDefaults`（`UserDefaults`）：插件缓存最近同步时间等非敏感状态。理由代码为 `CA92.1`，表示按文档访问同一应用的信息。

`NSPrivacyAccessedAPICategoryFileTimestamp`（文件时间戳 API）：插件安装时检查更新包文件修改时间。理由代码为 `C617.1`，表示访问应用或应用组容器内的文件。

将以下 `PrivacyInfo.xcprivacy` 放入宿主应用的 `ios/App/App/`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

请检查应用及其包含的每个 SDK 是否还使用其他必须说明理由的 API。使用 Xcode 生成的隐私报告和 App Store Connect 上传结果验证最终归档；宿主应用的完整声明还取决于其他依赖。

## SKStoreReviewController 节流

插件的 `requestReview()` 调用 `AppStore.requestReview(in:)`。Apple 文档规定，每个应用对每位用户在 365 天内最多展示 3 次评价提示。iOS 自行执行这一限制；即使代码继续调用 `requestReview()`，第 4 次及之后的调用也可能静默不起作用。

插件还通过 `AppReviewConfig` 提供一层可配置的节流：

- `minimumLaunchCount`（默认 3）：应用启动次数达到该值后才请求评价。
- `minimumDaysSinceInstall`（默认 7）：首次启动后经过指定天数才请求评价。
- `minimumDaysSinceLastPrompt`（默认 90）：在该时间段内不再发出插件请求；但不能保证系统会显示面板。

iOS 不提供评价面板是否实际出现的程序化反馈。成功的原生调用返回 `shown: true` 及兼容别名 `displayed: true`；两者都不能证明确实出现了界面。应将调用视为尽力而为。

可配置项及推荐调用方式见 [SDK 参考 → App Review → 概览](/reference/sdk/app-review/overview)。

## 遵守 App Store 审核准则

[App Store 审核准则 2.5.2](https://developer.apple.com/app-store/review/guidelines/) 限制下载会引入或改变应用功能的代码。使用 `WKWebView` 并不意味着所有 OTA 内容都被自动允许。提交的原生安装包必须自身可用；OTA 内容应限制在当前准则允许的变更范围内；发布前应依据准则审查计划中的更新。

插件遵守以下两条边界，宿主应用也不应突破：

插件只替换网页资源，如 HTML、CSS、JS、字体和图片，**不会**替换原生 Swift 二进制文件。iOS 应用沙盒不允许从应用存储中执行任意二进制代码。如果将 `.dylib` 或已编译原生代码放入更新包，CLI 的 bundle-create 命令可能接受它，因为该命令只是压缩给定目录，但 iOS 在运行时会拒绝加载，安装将失败。

插件的 `min_native_version` 字段用于协调依赖新版原生代码的 JS。应先发布新的应用商店安装包，待采用率达到合理水平后，再发布设置了该新版本 `min_native_version` 的 OTA 更新包。旧版原生应用会自动跳过该包。

还需检查宿主应用的两类审核风险：

**下载代码改变功能。**新的原生能力和重大功能应随提交审核的安装包发布，不应通过 OTA 将一个极简的已提交外壳变成另一款应用。

**提交的应用不完整。**安装后的原生版本必须在尚未收到任何更新时可用。请在无法检查更新的条件下测试首次启动。

## Keychain 使用

签名**公钥**在应用初始化配置中提供。SDK 没有 `setSigningKey()` 方法，也不会从更新服务器获取新的受信任密钥。设备重新安装应用时会获得该原生安装包配置的公钥。签名**私钥**必须放在应用之外。轮换受信任公钥需要发布新版原生安装包；见[轮换签名密钥](/how-to/rotate-signing-keys)。

## TestFlight 与 Xcode 调试

应用内评价 API 和更新包签名验证是两项值得在 iOS 上重点测试的功能。

对于应用内评价，请在开发构建中测试调用。[Apple StoreKit 文档](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29)指出，开发模式会显示评价视图，而通过 TestFlight 分发的构建不会显示。生产环境中，平台也可能抑制请求；插件的 `shown` 结果不能证明界面实际出现。

对于更新包签名验证，请用宿主应用配置的公钥运行 `npx native-update bundle verify`。只要该公钥与签名私钥不匹配，无论原生应用以何种方式分发，验证都会失败。SDK 不会按文件名自动读取 `native-update.config.js`；宿主应用必须在初始化时传入受信任密钥。

调试时可在 Xcode Console.app 中按应用进程过滤以下日志：

- `native-update`：每条插件日志都带此前缀，可据此只查看插件输出。
- `BGTaskScheduler`：iOS 关于后台任务调度的系统日志。若检查没有运行，请检查注册与提交错误，再核对构建产物 Info.plist 中的标识符和后台模式。
- `SKStoreReviewController`：可辅助检查评价请求，但不要假定系统日志能证明某位用户是否看到了面板。

## 插件在 iOS 上不会做什么

**通过推送通知触发更新。**插件可在 Android 和 iOS 后台检查后发送本地“有可用更新”通知，但不会接收 APNs 推送，也不会借推送启动 OTA 下载。若需要 APNs 触发的行为，须在宿主应用中自行集成。

**强制应用商店更新。**iOS 没有 Play 风格的应用内原生安装流程。`getAppUpdateInfo()` 比较已安装原生版本与 App Store 查询结果；在 iOS 上，`performImmediateUpdate()` 会打开 App Store。是否在旧版原生应用上阻断访问，由宿主应用决定。

**watchOS / tvOS / visionOS 支持。**插件只针对 iOS 编译。Capacitor 对 watchOS 扩展的支持有限，本插件也未在这些平台测试。如需支持，请提交问题。

## iOS 基本验证

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

在模拟器或真机上确认：

应用启动时调用 `NativeUpdate.sync()`，应返回带有 `status` 的 `SyncResult`，例如 `UP_TO_DATE` 或 `UPDATE_AVAILABLE`。原生 `sync()` 只检查可用性，不下载或应用更新。若失败，请检查结果和设备日志。

从同一代码路径调用 `NativeUpdate.notifyAppReady()`，应正常完成。与 Android 一样，跳过此调用可能使 SDK 一直处于等待确认的状态。

后台任务的最终调度检查应在真机上进行。启用后台更新、离开应用，再查看任务注册和可用性检查结果。计划任务的实际运行时间由 iOS 决定。仅用于调试的模拟方式是在连接 Xcode 的开发构建中，通过 LLDB 调用已注册的任务标识符：

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

此私有调试选择器仅应在连接 Xcode 的开发构建中使用。

## 后续阅读

- [Android 平台指南](./android.md)：Android 的对应接入说明。
- [SDK 参考 → Background Update → 概览](/reference/sdk/background-update/overview)：跨平台调度模型。
- [SDK 参考 → App Review → 概览](/reference/sdk/app-review/overview)：适合 Apple 评价提示节流机制的调用方式。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 与本页文档。
