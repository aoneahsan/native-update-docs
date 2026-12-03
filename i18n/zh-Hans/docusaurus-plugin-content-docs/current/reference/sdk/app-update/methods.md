---
sidebar_position: 2
title: App Update — 方法
description: getAppUpdateInfo、performImmediateUpdate、startFlexibleUpdate、completeFlexibleUpdate 和 openAppStore 的签名、参数、错误及示例。
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update 方法]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — 方法

这里列出 App Update 接口的所有公开方法。签名直接取自插件仓库的 `src/definitions.ts`。

```typescript
import { NativeUpdate } from 'native-update';
```

所有方法都返回 `Promise<T>`，失败时抛出类型化 `UpdateError`。最常见的代码见文末[常见错误](#common-errors)。

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

唯一的只读方法。返回是否有更新、允许使用哪些流程，以及灵活更新进行中的商店下载进度。

**返回：**[`AppUpdateInfo`](./types#appupdateinfo)，包括 `updateAvailable`、`currentVersion` 及视平台而定的可选字段。Android 将 Play 版本**代码**作为 `availableVersion`；iOS 返回 Apple 目录中的版本字符串。

**可能抛出：**`NETWORK_ERROR`（无法连接查询端点）、`PLATFORM_NOT_SUPPORTED`（例如 Android 设备缺少 Play 服务）。

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

需要作出版本决定时，在冷启动或恢复运行时调用，不要使用轮询定时器。

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Android 上，如果 Play 允许，会请求立即更新流程。iOS 原生桥接则会打开 App Store。此流程可能中断当前页面，启动前请保存工作。

Web 上这不是商店二进制更新路径。Android 应检查 `immediateUpdateAllowed`；流程不可用时应处理平台错误。

**适用于：**安全修复、服务器契约的破坏性变更和数据完整性修复（优先级 5）。

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning 保存当前工作
立即更新可能中断当前页面。启动前应保存编辑内容，用户返回时处理取消情况。
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

启动 Google Play 的**后台下载**流程。用户接受一个简短的 Play 对话框后，可以继续使用应用，下载在后台进行。下载结束时，SDK 发出 [`appUpdateReady`](./events#appupdateready)；此时应调用 [`completeFlexibleUpdate()`](#completeflexibleupdate)。

可以订阅 [`appUpdateProgress`](./events#appupdateprogress) 来显示下载进度。

iOS 原生桥接会拒绝此方法，因为 App Store 下载不使用 Play 灵活更新流程。Web 行为与原生商店流程不同，不应使用此方法更新浏览器部署。

**适用于：**非关键改进和一般缺陷修复（优先级 1–4）。

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

完成灵活更新：安装已下载 APK 并重新启动应用。只应在收到 [`appUpdateReady`](./events#appupdateready) 事件后调用。

**可能抛出：**iOS 或 Web 上的 `PLATFORM_NOT_SUPPORTED`；没有暂存的灵活更新时的 `UPDATE_NOT_AVAILABLE`；平台安装失败时的 `INSTALL_ERROR`。

```typescript
// In response to a user tapping "Restart now":
await NativeUpdate.completeFlexibleUpdate();
// Process exits and relaunches.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

在原生平台打开商店页面。Android 默认使用已安装应用的包名；iOS 需要从 `options.appId`、配置的 `storeUrl.ios` 或 Info.plist 的 `AppStoreId` 取得有效 App Store ID。[配置](./config)中的字段在各平台有不同用途。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `options.appId` | `string` | 否 | 覆盖配置的应用 ID。iOS 需要数字形式的 App Store ID；Android 需要 Java 包名。 |

iOS 若没有可用的 App Store ID，调用会失败。Android 无须明确指定 ID，也能打开当前安装应用的 Play 页面。

```typescript
// Explicit iOS App Store ID, or Android package name:
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS 优先打开 `itms-apps://`，失败时使用 HTTPS App Store 链接。Android 优先打开 `market://details?id=<packageName>`，失败时使用 Play Web 链接。Web 实现使用配置的 Web 更新 URL 或当前源站；浏览器中建议使用指向应用的明确商店链接。

---

## 常见错误 {#common-errors}

| 代码 | 触发情况 | 处理方式 |
|---|---|---|
| `NETWORK_ERROR` | 查询时无法联网 | 缓存最近的 `AppUpdateInfo`，下次进入前台再试。 |
| `PLATFORM_NOT_SUPPORTED` | 在 iOS 调用 `startFlexibleUpdate` 或 `completeFlexibleUpdate` | 按 `Capacitor.getPlatform()` 分支，iOS 使用 `openAppStore()`。 |
| `UPDATE_NOT_AVAILABLE` | 下载尚不存在就调用完成或立即更新 | 先检查 `getAppUpdateInfo()` 和 `appUpdateReady`。 |
| `UPDATE_IN_PROGRESS` | 上一流程未完成时启动第二个 | 检查 `info.installStatus`，等待 `INSTALLED` 或 `FAILED`。 |
| `UPDATE_CANCELLED` | 用户拒绝 Play 提示 | 显示非阻断提示，并在本次会话尊重其选择。 |
| `INSTALL_ERROR` | Play 安装步骤失败 | 记录监控事件，短暂等待后重试，或使用 `openAppStore()`。 |
| `INVALID_CONFIG` | 调用 `openAppStore()` 时没有应用 ID | 在[配置](./config)中设置 `appStoreId` 和 `packageName`。 |

完整列表见[错误码参考](../security/error-codes)。

---

<div className="nu-author-card">
方法参考已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
