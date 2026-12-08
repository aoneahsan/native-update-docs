---
sidebar_position: 3
title: 应用更新：类型
description: native-update 应用更新 API 中 AppUpdateInfo 与 OpenAppStoreOptions 的 TypeScript 类型及字段示例。
keywords: [AppUpdateInfo, OpenAppStoreOptions, native-update types, in-app update types]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# 应用更新：类型

应用更新 API 使用两个 TypeScript 接口，都从软件包根入口导出：

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

## `AppUpdateInfo` {#appupdateinfo}

[`getAppUpdateInfo()`](./methods.md#getappupdateinfo) 的结果。许多字段可选，因为底层 Play Core 或 iTunes 查询仅在特定条件下返回它们。

| 字段 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `updateAvailable` | `boolean` | 是 | 商店中有较新的二进制版本时为 `true`。 |
| `currentVersion` | `string` | 是 | 平台报告的当前已安装版本。 |
| `availableVersion` | `string` | 否 | Android 将 Play 的可用**版本代码**转为字符串；iOS 在有更新时返回 App Store 版本字符串。 |
| `updatePriority` | `number` | 否 | Android 返回 Play 优先级 0–5。iOS 在已安装版本低于嵌套 `minimumVersion` 时可返回 5，否则省略。见[配置](./config.md)。 |
| `immediateUpdateAllowed` | `boolean` | 否 | Android：Play 允许 `performImmediateUpdate()` 时为 `true`。iOS／Web 始终为 `false`。 |
| `flexibleUpdateAllowed` | `boolean` | 否 | Android：允许 `startFlexibleUpdate()` 时为 `true`。iOS／Web 始终为 `false`。 |
| `clientVersionStalenessDays` | `number` | 否 | 当前安装版本不再是最新版的天数，可用于“已落后 N 天”的界面。 |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | 否 | 灵活更新进行中时提供。 |
| `bytesDownloaded` | `number` | 否 | 正在进行的灵活更新已下载字节数。 |
| `totalBytesToDownload` | `number` | 否 | 正在进行的灵活更新总字节数。 |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### 流程选择表

可以按以下方式根据 `AppUpdateInfo` 选择界面；具体阈值由您的应用决定：

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

## `OpenAppStoreOptions`

[`openAppStore()`](./methods.md#openappstore) 的可选参数，用于指定商店目标，例如打开同一团队的另一款应用。原生默认值因平台而异，见[配置](./config.md)。

| 字段 | 类型 | 必需 | 说明 |
|---|---|---|---|
| `appId` | `string` | 否 | iOS 需要数字 App Store ID（如 `'1234567890'`）；Android 需要 Java 包名（如 `'com.yourcompany.yourapp'`）。 |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Android 和 iOS 的 ID 不同时，请按平台传入对应的 `appId`。Android 打开当前应用的 Play 页面时可以省略；iOS 还可使用 Info.plist 的 `AppStoreId`，或从配置的 `storeUrl.ios` 提取 ID。

<div className="nu-author-card">
类型定义已对照插件仓库的 <code>src/definitions.ts</code>。本文由 Native Update 团队维护。
</div>
