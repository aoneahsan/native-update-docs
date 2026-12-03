---
sidebar_position: 1
title: Android 平台指南
description: 在 Android Capacitor 应用中接入 native-update：权限、后台更新所需 Manifest 声明、WorkManager 限制、Play Core、ProGuard、签名及 Play Console 注意事项。
keywords: [native-update Android, Capacitor Android OTA, WorkManager 后台更新, Play Core 应用内更新, ProGuard]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Android 平台指南

`native-update` 在 Android 上是用 Kotlin 编写的 Capacitor 插件。运行时 SDK 通过标准 Capacitor 桥接访问 Android，但后台更新、应用商店内更新和应用内评价等功能需要宿主应用自行完成配置。本页列出 Android 项目中必须添加的内容。全新 Capacitor 应用首次接入大约需要 30 分钟，已有应用通常更快。

接入工作分为四部分：SDK 与权限设置、后台更新服务的 Manifest 声明、原生应用更新与评价所需的 Play Core 依赖，以及正式版构建事项（ProGuard / R8、签名）。下文按推荐接入顺序说明。

## Capacitor 和 Android Gradle 版本

插件的 `android/build.gradle` 将最低 SDK 设为 26，使用 AGP 9.4.1 和 SDK 37 编译；Kotlin 由 AGP 提供。应用内更新使用 Play Core 2.1.0，应用内评价使用 Play Review 2.0.2。宿主应用自行控制目标 SDK，并应满足当前 Google Play 要求。

v5 仅支持 Capacitor 9。宿主应用和其他插件混用不同的 Capacitor 主版本，容易在构建时出现 `Duplicate class` 错误。请让 `@capacitor/core`、`@capacitor/android` 和 `@capacitor/cli` 保持相同主版本。

## 必要权限

插件的 `android/src/main/AndroidManifest.xml` 声明了六项权限，构建时会自动合并到宿主应用 Manifest。Play Console 会询问权限用途，因此需要逐项了解。前两项始终需要；后四项仅在启用后台更新时需要。

`INTERNET` 和 `ACCESS_NETWORK_STATE` 是 Android 在安装时直接授予、无需弹窗的普通权限。前者用于通过 HTTPS 检查和下载更新，后者让后台任务检查网络连接。

`WAKE_LOCK` 支持 WorkManager 任务。`FOREGROUND_SERVICE` 支持启用前台服务时的运行模式。从 Android 13（API 33）起，显示“有可用更新”通知需要 `POST_NOTIFICATIONS`；后台任务仅检查可用性，不下载更新包。`RECEIVE_BOOT_COMPLETED` 让 WorkManager 在设备重启后恢复定时任务。

如果应用不使用后台更新（只在前台调用 `sync()`），可以在宿主应用 Manifest 中通过 `tools:node="remove"` 移除后四项权限。移除后，前台同步仍可工作。

```xml
<!-- android/app/src/main/AndroidManifest.xml — only if NOT using background updates -->
<uses-permission
    android:name="android.permission.WAKE_LOCK"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.POST_NOTIFICATIONS"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.RECEIVE_BOOT_COMPLETED"
    tools:node="remove" />
```

如果 `<manifest>` 根元素尚未声明，请添加 `xmlns:tools="http://schemas.android.com/tools"`。

## 后台更新所需的 Manifest 声明

若**使用**后台更新，宿主应用的 `<application>` 内还需放入两段 XML。它们依赖 WorkManager 的前台服务契约，插件无法替您自动合并；插件在 `android/manifest-additions.xml` 提供了这些片段。缺少这些声明时，后台更新调用可能因 `ServiceNotFoundException` 崩溃，通知操作按钮也可能显示但点击无效。

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->

<!-- WorkManager foreground service for background updates -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Broadcast receiver for notification action buttons -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

服务上的 `tools:node="merge"` 告诉 Manifest Merger：如果宿主应用也声明了同一服务，应合并属性，而不是因重复声明而使构建失败。接收器设置 `android:exported="false"`，因为只有插件自身发送的 Intent 会到达它；从 Android 12（API 31）起，这类不需要对外开放的组件必须明确声明导出状态。

## WorkManager 约束

`enableBackgroundUpdates()` 通过 WorkManager 安排 `PeriodicWorkRequest`。当前插件会应用 `BackgroundUpdateConfig` 中的以下约束：

`requireWifi` 默认是 `false`。设为 `true` 时对应 `NetworkType.UNMETERED`；否则使用 `NetworkType.CONNECTED`，可能包括按流量计费的移动网络。当前工作任务只检查更新是否可用，不会下载更新包。如果只希望在非计费网络上检查，可设置 `requireWifi: true`。

`respectBatteryOptimization` 默认是 `true`，对应 WorkManager 的 `setRequiresBatteryNotLow(true)`。电量何时算低由操作系统决定；插件不强制执行固定百分比。

此工作任务不强制执行 `minimumBatteryLevel`，也不要求设备充电。请勿将这两者当作交付门槛。

WorkManager 还有无法由插件覆盖的限制：如果设备认为应用较少使用，Doze 模式和应用待机分组可能将任务推迟数小时甚至数天。`PeriodicWorkRequest` 的最短间隔为 15 分钟；传入更短的 `checkInterval` 时插件也会提高到这一值。完整约束见 [SDK 参考 → Background Update → 概览](/reference/sdk/background-update/overview)。

## Play Core：应用内更新与评价

插件在 `android/build.gradle` 中使用 Google Play App Update 2.1.0，并默认使用 Play Review 2.0.2；宿主构建可能覆盖版本。两项依赖均随插件引入。由 Play 管理的应用内更新要求应用通过 Play 分发；侧载 APK 应使用另一条更新路径。

Google 控制应用内评价面板何时显示，也不会告知调用方它是否实际显示。`requestReview()` 成功只表示平台调用完成，不代表用户看到了面板。插件自身的节流逻辑见 [SDK 参考 → App Review → 概览](/reference/sdk/app-review/overview)。

要真实测试 Play 应用内更新，请通过 Play 安装测试版本，准备更高的可用版本，并在设备上执行流程。评价 API 也可在开发环境调用，但调用成功不能证明 Play 显示了评价面板。测试结果处理时，不要假定提示一定出现。

## 网络安全配置

插件要求更新端点和更新包 URL 使用 HTTPS。CLI 的 `server start` 只是本地更新包检查服务器，不是 v5 设备更新后端。为 Android 开启明文网络例外，既不会提供缺失的 v5 更新检查路由，也不会让插件接受 HTTP。设备测试请使用托管服务，或实现 [API 契约](/backend/api-contract)的 HTTPS 服务器。

插件的证书固定功能（见 [SDK 参考 → 安全性 → 证书固定](/reference/sdk/security/certificate-pinning)）可以在 HTTPS 基础上增加指定公钥检查。

## ProGuard / R8 规则

插件附带 `android/proguard-rules.pro`；宿主应用启用 R8 压缩时会自动应用。规则保留插件公开类（`com.aoneahsan.nativeupdate.**`）、OkHttp 内部类（ALPN 反射所需）、Play Core 的 `com.google.android.play.**` 以及 AndroidX Security Crypto（`androidx.security.crypto.**`）。

若宿主应用的 R8 步骤移除了插件运行时需要的类，可能出现以下错误：

`NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager`：插件类被移除。确认使用 `getDefaultProguardFile('proguard-android-optimize.txt')`（包含依赖库的消费者规则），且没有过度宽泛的 `-dontkeep` 规则覆盖插件的 `-keep`。

提及 OkHttp 或 Conscrypt 的 `UnsatisfiedLinkError`：配置移除了 OkHttp 的反射目标。如果合并后的配置没有相应规则，添加 `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase`。

Play Core 流程中的 `NoSuchMethodError`：配置移除了 Play Core 方法。插件的 `-keep class com.google.android.play.** { *; }` 应覆盖它；请检查规则是否成功合并。

正式版构建示例：

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## 签名设置

要让应用内更新 API 正常工作，宿主应用需要使用 Google Play App Signing。首次向内部测试渠道上传 AAB 时，在 Play Console 中启用“使用 Play 应用签名”，后续由 Play 处理应用安装包签名。

OTA 更新包签名验证与 Android APK 签名彼此独立。启用 `requireSignature` 后，SDK 会用初始化时提供的受信任公钥验证更新元数据中的 RSA-SHA256 签名。CLI 可通过 `bundle sign` 生成调用方签名；后端也可使用服务器托管密钥。设备不会读取本地 `.sig` 附属文件。见 [SDK 参考 → 安全性 → 概览](/reference/sdk/security/overview)。

## Play Console 拒绝原因

使用本插件发布 Capacitor 应用时，以下两类问题容易导致 Play Console 拒绝：

**未声明的敏感权限。**插件合并到 Manifest 中的权限均为非敏感权限，例如 `INTERNET`、`WAKE_LOCK`。但其他 Capacitor 插件可能注入 `CAMERA`、`RECORD_AUDIO` 或 `ACCESS_FINE_LOCATION`，即使应用代码没有使用它们。每次上传前，请检查 `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`。合并后的 Manifest 若有敏感权限，就需要在隐私政策和 Data Safety 表单中说明，并在应用中提供合理的运行时权限提示。

**通知声明。**后台工作任务只检查可用性，不会开始下载更新包，也不会显示持续存在的“正在下载更新”前台服务通知。如果您配置了“有可用更新”通知，请按目标 Android 版本声明并请求通知权限。提交前检查合并后的 Manifest 和应用实际通知行为。

## 全屏边缘布局与手势安全区

Android 15（API 35）默认要求全屏边缘布局和手势导航。插件通过系统通知界面展示通知，不负责应用内布局，因此插件本身没有相关适配需求。宿主应用自己的界面仍必须正确处理 `WindowInsets`；详见 Capacitor 9 迁移指南。这属于宿主应用职责，与 `native-update` 无关。

## Android 基本验证

完成接入后：

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

在真机或模拟器上确认：

应用启动时调用 `NativeUpdate.sync()`，应返回带有 `status` 的 `SyncResult`，例如 `UP_TO_DATE` 或 `UPDATE_AVAILABLE`。它只检查可用性，不下载或应用更新。核对返回值；若调用失败，检查设备日志。

成功渲染后调用 `NativeUpdate.notifyAppReady()`，以确认当前更新包可以正常运行。若一直没有确认，连续冷启动失败可能触发回滚。

后台更新的验证方式：初始化插件并调用 `NativeUpdate.enableBackgroundUpdates(config)`，然后调用 `NativeUpdate.triggerBackgroundCheck()` 加入一次性工作任务。其 Promise 只确认任务已入队；请另行检查工作任务日志或后续可用性通知。需要验证操作系统调度时，在设备上正常离开应用，观察周期任务。强制停止应用不是可靠的周期任务测试方式。

## 后续阅读

- [iOS 平台指南](./ios)：iOS 的对应接入说明。
- [SDK 参考 → Background Update → 配置](/reference/sdk/background-update/config)：完整约束设置。
- 首次构建后检查合并的 `AndroidManifest.xml`，确认其他插件没有添加意料之外的权限（见上文 Play Console 拒绝原因）。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 与本页文档。
