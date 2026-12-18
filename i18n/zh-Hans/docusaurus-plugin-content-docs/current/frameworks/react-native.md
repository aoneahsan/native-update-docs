---
sidebar_position: 2
title: React Native
description: 面向 React Native 0.80+ 应用，通过 native-update-react-native 提供带签名和回滚的 JavaScript 更新包，以及 Google Play 应用内更新与评价。
keywords: [react native ota, react native code push 替代方案, react native 更新包, hermes ota 更新, native-update-react-native]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# React Native

`native-update-react-native` 让 React Native 应用通过 OTA 更新 JavaScript 包，并与 Capacitor 插件共用账户、许可和控制台。

| 项目 | 要求 |
|---|---|
| 软件包 | `native-update-react-native` |
| 版本 | 1.4.0 |
| React Native | 0.80 或更新版本，New Architecture（TurboModule） |
| Android | minSdk 26 |
| iOS | 16.0，通过 CocoaPods |

## 安装

```bash
yarn add native-update-react-native
```

SDK 在 React 加载前由原生代码启动，因此即使更新包导致应用无法正常运行，也能回滚。让 React host 指向当前启用的 OTA 包：

```kotlin
// android/app/src/main/java/.../MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

在 iOS 上，此包需要 iOS 16。0.88 模板从 15.1 起步，所以两处都要提高：`Podfile` 中的 `platform :ios, '16.0'`，以及 Xcode 中应用目标的 Minimum Deployments。在 `AppDelegate` 中启动 SDK，发布构建中由 `bundleURL()` 返回当前生效的包，然后运行 `pod install`：

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
}
```

## 在 JavaScript 中使用

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

若更新必须立即生效，可调用 `download(info, 'now')` 后再调用 `restart()`，让应用以新包重新启动。只应在用户预期应用会重启时这样做。

## 发布更新包

按正式版本的构建方式生成包，将其编译为 Hermes 字节码，然后部署目录：

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

将 `--min-native` 设为构建此包所针对的应用版本。JavaScript 只能调用二进制文件已有的原生模块，因此增加或修改原生代码时，必须通过应用商店发布新版本。

iOS 上用 `--platform ios --bundle-output out/main.jsbundle` 生成包，再用 `node_modules/hermes-compiler/hermesc/osx-bin/hermesc` 编译。Hermes 包只能在构建它的平台上运行，所以请为每个平台建立单独的 Native Update 应用（各用自己的 `nu_app_` 密钥），并把各平台的包部署到对应的应用。

## 提供的保障

- **完整性：**只有 SHA-256 校验和匹配且 RSA-SHA256 签名验证成功，更新包才会运行。每次冷启动都会在 React 加载前重新检查两者。
- **回滚：**如果新包在两次冷启动内未达到 `notifyAppReady()`，应用会回滚到上一版，并且不会再次向该设备提供那个包。
- **新二进制文件：**商店更新会停用为旧构建制作的更新包。
- **载荷安全：**服务器只向 React Native 应用提供 JavaScript 包，不提供原生资源集。
- **差量下载（1.2.0+）：**如果设备当前运行的版本仍保存在服务器上，它会下载较小的 `NUDELTA/1` 补丁，用当前包重建新包，并按完整下载的方式进行验证。出现问题时回退到完整下载。

## Play 应用内更新和评价

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
