---
sidebar_position: 1.5
title: 原生 iOS（Swift）
description: 通过 Swift 包 NativeUpdateSDK，为 Swift 和 SwiftUI 原生 iOS 应用提供带签名的资源空中更新、回滚和最低版本。
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# 原生 iOS（Swift）

`NativeUpdateSDK` 把 Native Update 带到用 Swift 或 SwiftUI 编写的 iOS 应用中，与 Capacitor 插件共用同一个账号、许可和控制台。

**更新的内容：**一个*资源包*，即应用读取的文件（图片、JSON 配置、文案）打成的 ZIP，从不包含代码。App Store 审核指南 2.5.2 不允许原生应用下载代码，服务器也从不向 iOS 应用提供代码包。代码改动请通过 App Store 发布；最低版本会把用户引导过去。

| 包 | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| 版本 | 1.4.0 |
| iOS | 16.0, Swift 5.9 |
| 依赖 | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9。CryptoKit、Security 和 URLSession 由系统提供。 |

## 安装

在 Xcode 中选择 **File → Add Package Dependencies**，输入 `https://github.com/aoneahsan/native-update-ios`，把 `NativeUpdateSDK` 库加到应用目标。在 `Package.swift` 中：

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update-ios", from: "1.4.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update-ios")]),
]
```

该包自带隐私清单（`UserDefaults`，原因 `CA92.1`），应用的隐私报告会包含它。

## 启动

在启动时初始化一次，且要早于任何界面读取更新后的文件。冷启动检查也在这里进行：完整性、回滚、新二进制。

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

第一个界面显示并正常运行后，在每次启动时：

```swift
NativeUpdate.notifyAppReady()
```

## 读取更新后的文件

`file()` 返回当前生效包中的更新文件；包中没有该文件时返回 `nil`，这时改用应用内置的副本：

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## 检查与下载

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` 会立即切换。默认的 `.nextStart` 从不在已显示的界面下更换文件。

## 发布包

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` 把 ZIP 标记为文件。它从不提供给 Capacitor 或 React Native 应用，这个包也从不会收到网页包。

## 它保证什么

- **完整性：**只有 SHA-256 一致且 RSA-SHA256 签名经您的公钥验证通过，包才会被使用。每次冷启动都会再次检查两者。只有调试构建才能关闭签名验证。
- **安全：**解压时拒绝任何跳出所在文件夹的条目，以及超过大小上限的内容（默认下载 100 MB、解压后 300 MB）。
- **回滚：**新包若在两次冷启动内未到达 `notifyAppReady()` 就会被回滚，且不会再提供给这台设备。
- **新二进制：**从 App Store 更新后，为旧构建制作的包会被停用。
- **磁盘：**包存放在 Application Support 中，不纳入备份。正常启动后只保留当前包、它的回滚目标和一个已准备好的下载。
- **差量下载：**设备当前版本仍保存在服务器时，会下载较小的 `NUDELTA/1` 补丁，用当前包重建新包，再按完整下载的方式验证；出现问题时回退到完整下载。

## 最低版本 {#update-floor}

启动时的 `UpdateFloor.check(.coldStart)` 和回到应用时的 `UpdateFloor.check(.resume)` 会读取您在 iOS 上允许的最低版本。低于它时，应用先尝试自己的资源更新，再在几次启动中显示您的提示，之后上报设备；在阻止模式下会阻止使用。提示和阻止界面由您的应用绘制；`UpdateFloor.updateNow()` 会打开 App Store 页面。

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

在控制台中，或用 `npx native-update floor set <app> --platform ios --min-version 2.0.0` 设置最低版本。

## 示例应用

仓库中的 `Example` 是基于此包的 SwiftUI 应用：显示当前包、检查、下次启动或立即生效的下载，以及最低版本的提示和阻止。

## 错误码

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`，见 `NativeUpdateError.code`。消息中从不包含文件路径或密钥。
