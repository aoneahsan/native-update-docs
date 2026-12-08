---
sidebar_position: 1
title: App Update — 概览
description: App Update 用统一接口封装 Google Play 应用内更新和 iOS App Store 版本检查，让 Capacitor 应用提示用户升级原生二进制文件。
keywords: [native-update app update, capacitor 应用内更新, play 应用内更新, ios app store 版本检查, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — 概览

**`native-update` 的 App Update API 用统一接口封装 Google Play 应用内更新和 iOS App Store 版本检查。**Android 可启动 Play 的应用内更新；iOS 则打开 App Store 供用户安装。修改原生代码的修复需要新的商店二进制文件，Live Update 无法交付。

本页介绍整体方式；完整参考见：

- [方法](./methods.md)：五个方法的 TypeScript 签名；
- [类型](./types.md)：`AppUpdateInfo`、`OpenAppStoreOptions`；
- [事件](./events.md)：七种生命周期事件；
- [配置](./config.md)：`AppUpdateConfig` 各字段。

## 何时使用 App Update

| 您希望…… | 是否适合 | 说明 |
|---|---|---|
| 提示关键原生代码修复 | ✅ 适合 | Android 报告 `immediateUpdateAllowed` 时使用 `performImmediateUpdate()`；iOS 用户前往 App Store。 |
| 让用户在后台下载一般更新 | ✅ 仅 Android | 使用 `startFlexibleUpdate()`。 |
| 打开商店页面 | ✅ 跨平台 | `openAppStore()` 可用。 |
| 只更新 JavaScript 或 Web 资源 | ❌ 不适合 | 应使用 [Live Update](../live-update/overview.md)。 |
| 自行传输商店更新文件 | ❌ 不适合 | App Update 只触发由商店管理的更新流程。 |

## 平台行为

两个商店提供的 API 差异很大。插件统一了接口，但每个方法的实际行为仍取决于平台。

| 方法 | Android（Play Core） | iOS（App Store） | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | 返回可用版本、优先级和允许的 Play 流程。 | 按包标识符查询 App Store 版本。 | 报告没有商店二进制更新。 |
| `performImmediateUpdate()` | 请求 Play 立即更新。 | 打开 App Store；iOS 没有同类应用内安装流程。 | 不执行原生商店安装。 |
| `startFlexibleUpdate()` | 启动 Play 灵活更新：后台下载并在前台提示。 | **不支持，**抛出 `PLATFORM_NOT_SUPPORTED`。 | **不支持。** |
| `completeFlexibleUpdate()` | 请求 Play 安装已下载的灵活更新。 | **不支持。** | **不支持。** |
| `openAppStore()` | 打开配置 `packageName` 对应的 Play 链接。 | 打开配置 `appStoreId` 对应的 App Store 链接。 | 在新标签页打开商店网页。 |

实际处理关键原生修复时，可以这样写：

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## 更新优先级（Android）

Play 应用内更新为每个版本提供 0–5 的优先级，数值越高越紧急。Android 通过 `AppUpdateInfo.updatePriority` 返回 Play 的值。iOS 配置的 `minimumVersion` 高于已安装版本时，可能报告优先级 5。应用自行决定界面及是否阻断访问：

| 优先级 | 常见用途 | 建议界面 |
|---|---|---|
| 0 | 不紧急 | 可暂时不提示。 |
| 1–2 | 改进、小修复 | 可关闭的轻提示。 |
| 3 | 重要修复 | 提示用户，可允许推迟一次。 |
| 4 | 关键修复 | 邀请用户更新，选择平台允许的 Play 流程。 |
| 5 | 安全或数据完整性 | 允许时请求 Play 立即更新；应用层的最低版本要求仍须自行执行。 |

Android 优先级在 Play 发布中设置。iOS 不使用 Play 优先级；App Store 查询可能报告 `clientVersionStalenessDays`，配置的 `minimumVersion` 也可能将报告优先级设为 5。两者都不会自行执行应用层阻断。

## 流程图

```mermaid
sequenceDiagram
    participant App as 您的 Capacitor 应用
    participant SDK as native-update SDK
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: Play Core / iTunes 查询
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android 允许立即更新
        App->>SDK: performImmediateUpdate()
        SDK->>Store: 启动前台更新
        Store-->>App: Play 管理安装
    else Android 一般更新，可使用灵活流程
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: 后台下载
        SDK-->>App: appUpdateProgress 事件
        Store-->>SDK: appUpdateReady 事件
        App->>SDK: completeFlexibleUpdate()
    else iOS 或后备路径
        App->>SDK: openAppStore()
        SDK->>Store: 深层链接
    end
```

## 每个 App Update 流程都需要

1. **可用的商店目标。**Android 可使用已安装应用的包名。iOS 需要从方法参数、`storeUrl.ios` 或应用的 `AppStoreId` 设置取得 App Store ID；见[配置](./config.md)。
2. **需要时自行制定最低版本策略。**Play 优先级和 iOS 的 `minimumVersion` 只提供信号；访问阻断须由宿主应用实现。
3. **回退到 `openAppStore()`。**立即和灵活更新仅适用于 Android。iOS 最终都要将用户引导到 App Store，应先设计好该路径。

## 常见问题

### 为什么 iOS 不支持立即或灵活更新？

iOS 流程只检查 App Store 版本并打开商店页面供安装，无法启动 Play 式的立即或灵活二进制安装。

### Android 上两种更新有什么区别？

**立即更新**请求 Play 显示前台更新流程。**灵活更新**允许用户继续使用应用，同时 Play 在后台下载；完成后调用 `completeFlexibleUpdate()` 请求安装。取消或失败的处理方式由宿主应用决定。

### 能检测设备是否安装 Play Store 吗？

没有 Play 的设备（如无 GMS 的 Huawei 或 F-Droid 安装）上，`getAppUpdateInfo()` 会返回 `updateAvailable: false`，且 `flexibleUpdateAllowed`、`immediateUpdateAllowed` 为 `false`。启动流程前始终检查这些值。

### 支持 tvOS、watchOS 或 wearOS 吗？

不支持。插件面向 iOS、iPadOS、Android 手机和平板。

### 不发布到生产环境，如何测试应用内更新？

使用通过 Play 分发的测试构建，在真实设备上准备更高版本并验证流程。iOS 商店链接路径应单独测试。模拟元数据响应不能证明原生更新成功。

### 会占用 Apple 的应用内评价配额吗？

不会。App Update 与 App Review 相互独立。评价节流见 [App Review — 概览](../app-review/overview.md)。

---

<div className="nu-author-card">
参考页由 Native Update 团队编写；源码依据是插件仓库中的 <code>src/definitions.ts</code>。发现不一致？<a href="https://nativeupdate.aoneahsan.com/contact">请告诉我们</a>。
</div>
