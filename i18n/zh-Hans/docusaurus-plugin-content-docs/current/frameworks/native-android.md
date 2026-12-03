---
sidebar_position: 1
title: 原生 Android（Kotlin 和 Java）
description: 通过 com.aoneahsan:native-update-android 为 Kotlin 或 Java 应用提供签名 OTA 资源更新、Google Play 应用内更新与评价。
keywords: [原生 android ota, kotlin 资源更新, android 应用内更新库, play 应用内评价 kotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# 原生 Android（Kotlin 和 Java）

`com.aoneahsan:native-update-android` 将 Native Update 带入 Kotlin 或 Java 编写的 Android 应用，与 Capacitor 插件共用账户、许可和控制台。

**更新内容：**应用读取的文件所组成的*资源包*，例如图片、JSON 配置和文案，而不是代码。Google Play 不允许原生应用下载代码；服务器也不会向原生应用提供代码包。代码变更须发布商店版本；此库的 Play 应用内更新助手可以引导用户升级。

| 项目 | 要求 |
|---|---|
| 软件包 | `com.aoneahsan:native-update-android` |
| 版本 | 1.2.0 |
| Android | minSdk 26，按 API 36 编译，Java 21 |
| 依赖 | kotlinx-coroutines、androidx.activity、Play app-update 和 review；不依赖 HTTP 库。 |

## 安装

该库发布在 GitHub Packages，读取软件包也需要 GitHub 令牌。创建仅有 `read:packages` 权限的令牌，放在 `~/.gradle/gradle.properties` 或环境变量中，不要提交到仓库。

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.2.0")
}
```

## 启动

在任何页面读取更新文件之前，于 `Application.onCreate` 调用 `init`。它会执行冷启动检查：完整性、回滚和新二进制文件识别。

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,          // the app's nu_app_ key
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY, // verifies every bundle
            ).build(),
        )
    }
}
```

每次启动时，首个页面正常运行后调用：

```kotlin
NativeUpdate.notifyAppReady()
```

## 读取更新文件

更新包中的路径应对应 APK 的资源路径：ZIP 中的 `config/flags.json` 会取代 `assets/config/flags.json`。`file()` 返回更新后的副本；当前包不包含该文件时返回 `null`。

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## 检测和下载

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

改用 `download(info, Activation.NOW)` 会立即切换。默认的 `NEXT_START` 不会改变正在显示的页面所用文件。Java 中的方法均标记为 `@JvmStatic`；请使用 `checkForUpdateAsync` 和 `downloadAsync`，其回调在主线程运行。

## 发布资源包

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` 将 ZIP 标记为文件资源。Capacitor 和 React Native 应用不会收到它，此原生库也不会收到 Web 包。

## 提供的保障

- **完整性：**只有 SHA-256 校验和匹配、RSA-SHA256 签名能用公钥验证的包才会使用。每次冷启动都会重新检查两者。只有可调试构建能关闭签名要求。
- **安全：**解压时拒绝逃出目标目录的条目（Zip-Slip），以及超出体积限制的内容（默认下载上限 100 MB，解压后上限 300 MB）。
- **回滚：**新包在连续两次冷启动后仍未调用 `notifyAppReady()`，会被回滚，且不再向该设备提供。
- **新二进制文件：**商店或侧载更新会停用为旧构建制作的包。
- **磁盘：**成功启动后，只保留当前包、回滚目标和已暂存的下载。
- **差量下载（1.2.0+）：**设备当前版本仍保存在服务器时，会下载较小的 `NUDELTA/1` 补丁，用当前包重建新包，再按完整下载的方式验证。出现问题时回退到完整下载。

## Play 应用内更新和评价

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

只提供立即更新流程；灵活更新会在下载结束时立刻重启应用。从 Google Play 之外安装的构建会得到 `NOT_PLAY_INSTALL`，应将这些用户引导至您的下载页面。

## 错误码

`NativeUpdateException.code` 可能为 `NETWORK_ERROR`、`DOWNLOAD_ERROR`、`CHECKSUM_ERROR`、`SIGNATURE_ERROR`、`EXTRACTION_ERROR`、`INSECURE_URL`、`VALIDATION_ERROR` 或 `NOT_INITIALIZED`。错误消息不会包含文件路径或密钥。
