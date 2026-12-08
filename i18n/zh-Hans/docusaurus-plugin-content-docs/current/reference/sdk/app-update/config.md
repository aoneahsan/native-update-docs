---
sidebar_position: 5
title: 应用更新：配置
description: v5 中应用更新设置如何传到 Android、iOS 和 Web 实现。
keywords: [AppUpdateConfig, native-update config, appStoreId, packageName, in-app update config]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 应用更新：配置

`AppUpdateConfig` 是 `UpdateConfig` 中的 `appUpdate` 部分。请在调用其他 SDK 方法**之前**，把这个结构传给 `NativeUpdate.configure()`。Android 和 iOS 原生桥接会收到嵌套配置；Web 实现会将其转换为扁平初始化配置，只保留 `appStoreId` 和 `packageName`。

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` 接受另一种类型 `PluginInitConfig`，其中 `appStoreId` 和 `packageName` 位于顶层，没有类型化的 `appUpdate` 部分。在原生平台上，应用更新子插件只从 `configure()` 传入的嵌套部分取得设置；不要以为扁平标识符会改变原生商店行为。初始化后要重新配置，先调用 `reset()`。

## 每个字段的实际作用

| 字段 | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | 不影响 Play 应用内更新检查。 | 原生打开商店时读取 Info.plist 的 `AppStoreId`，或使用明确传入的 `openAppStore({ appId })`；不读取嵌套字段。版本检查通过已安装应用的 bundle identifier 查询。 | `configure()` 会转为扁平初始化字段，但当前 Web 应用更新管理器不使用它检查版本。 |
| `packageName` | 原生打开商店时默认使用已安装应用的包名，也接受 `openAppStore({ appId })` 覆盖；Play 检查已安装的应用。 | 无作用。 | 会转为扁平初始化字段，但当前 Web 更新管理器不使用它检查版本。 |
| `minimumVersion` | Play 检查不使用。 | 已安装版本低于该值时，`getAppUpdateInfo()` 报告优先级 5；这不会使 App Store 中尚无的版本变得可下载。 | `configure()` 不转发。 |
| `updatePriority` | 优先级由 Play 提供，此值不使用。 | 此值不使用；优先级 5 可由 `minimumVersion` 触发。 | 不转发。 |
| `storeUrl.ios` | 不使用。 | 原生商店打开器可从该 URL 提取 App Store ID。 | 不转发。 |
| `storeUrl.android` | 原生商店打开器不使用。 | 不使用。 | 不转发。 |
| `checkOnAppStart` | 未实现自动检查。 | 未实现自动检查。 | 不转发。 |
| `allowDowngrade` | 不影响 Play 更新检查。 | 不影响 App Store 查询。 | 不转发。 |

Android 桥接会保存嵌套配置，但是否有更新、允许哪种更新流程以及优先级，都由 Google Play 决定。iOS 桥接通过已安装应用的 bundle identifier 查询 Apple 目录。

## 在应用中执行发布策略

应用启动或恢复时，明确调用 `getAppUpdateInfo()`。若产品要求安装较新的二进制版本，请在宿主应用中执行这项规则，并在 Play 允许时提供 `performImmediateUpdate()`，或使用 `openAppStore({ appId })` 打开正确的商店页面。上述字段本身不会建立强制更新拦截。

详见[应用更新方法](./methods.md)和[更新策略](../../../concepts/update-strategies-compared.md)。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 和本页。
