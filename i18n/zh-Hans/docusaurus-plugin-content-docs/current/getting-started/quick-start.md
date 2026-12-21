---
sidebar_position: 2
title: 快速开始
description: 使用 native-update 完成首次 OTA 更新：安装、配置、检测并监听下载进度事件。
keywords: [native-update 快速开始, capacitor OTA 快速开始, 首次 OTA 更新, capacitor 实时更新教程]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# 快速开始

本教程介绍如何将 SDK 完整接入托管服务，或其他实现当前更新契约的 HTTPS 后端。完成后，您的 Capacitor 应用将能够检测更新、下载更新包、验证签名并应用更新。

:::info 准备工作
您已完成[安装](./installation.md)，并拥有至少能在一台设备或模拟器上运行的 Capacitor 9 项目。
:::

## 将要实现的流程

```mermaid
sequenceDiagram
    participant App as 您的 Capacitor 应用
    participant SDK as native-update SDK
    participant Server as 更新服务器
    Note over App,SDK: 应用启动
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: 验证校验和与签名
    SDK->>App: 发出 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: 新包启动后调用 notifyAppReady()
```

## 第 1 步 — 配置插件（约 30 秒）

在应用入口文件（`src/main.ts`、`src/main.tsx`、`App.vue` 等）加入：

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id issued by the backend
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

启动时调用一次 `initialize()`。之后配置会锁定；如需用不同参数重新初始化，请先调用 `reset()`。

:::tip 还没有服务器？
使用托管的 [Native Update 服务](https://nativeupdate.aoneahsan.com)时，将 `serverUrl` 设为 `https://nativeupdatebe.aoneahsan.com/api`。SDK 会追加 `/v1/updates/check`。自行部署后端时，请使用其 HTTPS API 地址。`setUpdateUrl()` 已弃用且不执行操作；应在初始化时选择服务器。
:::

## 第 2 步 — 告知 SDK 启动成功（约 30 秒）

应用首次呈现有意义的界面后（例如路由已解析、启动画面已关闭），告知 SDK 当前更新包运行正常。如果不确认，反复失败的冷启动可能触发自动回滚。

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## 第 3 步 — 检测、下载并监听（约 1 分钟）

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## 第 4 步 — 应用更新（约 30 秒）

根据应用流程决定何时启用已下载的更新包：

| 策略 | 新包生效时间 | 适用场景 |
|---|---|---|
| **立即应用**（`NativeUpdate.applyUpdate(bundle.bundleId)`） | 立即切换到已验证的包。 | 用户没有未保存工作时的安全时机。 |
| **下次启动应用**（`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`） | 下次冷启动时加载已验证的包。 | 必须避免当前任务被重新加载打断。 |

第 3 步的示例会立即应用。若希望下次启动再应用，请将 `applyUpdate()` 替换为 `set({ ...bundle, applyOn: 'next-start' })`。新包启动后调用 `notifyAppReady()`。

## 第 5 步 — 构建并发布更新包（约 3 分钟）

此步骤假设您已有 Web 构建产物（`dist/`、`build/`、`www/` 等）。运行托管服务的 `deploy` 命令前，请先在控制台创建管理访问令牌，再通过 shell 或 CI 密钥存储作为 `NATIVE_UPDATE_TOKEN` 提供。它与设备使用的应用 API 密钥不同。

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

完整命令列表见 [CLI 参考](/reference/cli/overview)。

## 验证结果

1. 将第 5 步中的更新包 `version` 提高，例如从 `1.0.0` 改为 `1.0.1`。
2. 重新启动应用。
3. 运行 `installAvailableUpdate()`，观察第 3 步的下载进度日志。
4. 新包上的 `notifyAppReady()` 执行后，新版本便得到确认。

如果未按预期工作，请先查看下面的[常见错误](#common-errors)，再提交问题报告。

---

## 常见错误 {#common-errors}

| 错误码 | 含义 | 解决方法 |
|---|---|---|
| `NETWORK_ERROR` | 无法访问 `serverUrl`。 | 确认设备或模拟器能访问该地址；iOS 的 App Transport Security 会阻止普通 HTTP。 |
| `VERIFICATION_ERROR` | 校验和不匹配。 | 更新包在签名后发生变化，请重新签名并上传。 |
| `SIGNATURE_ERROR` | 公钥无法验证签名。 | 确认 `initialize()` 中的公钥与 `bundle sign` 使用的私钥匹配。 |
| `QUOTA_EXCEEDED` | 本地缓存已满。 | 调用 `NativeUpdate.delete()` 清除旧包。 |
| `PERMISSION_DENIED` | 无法写入应用文件系统。 | 运行时需要 Capacitor 的 `@capacitor/filesystem` 插件，它作为 Capacitor 核心依赖提供。 |

所有错误码及对应的异常类见[错误码参考](/reference/sdk/security/error-codes)。

---

## 现在已经具备的能力

完成上述步骤后，您的应用可以：

- 在运行 `installAvailableUpdate()` 时检测更新；
- 按所示前台流程下载，同时保持界面可用；
- 在应用更新包前验证其密码学签名；
- 当新包在 `notifyAppReady()` 前崩溃时自动回滚；
- 发出可用于「立即重启以应用更新」界面的事件。

本快速开始尚未涵盖的内容，可在完整文档中找到：

- **渠道管理**：`production`、`staging`、`beta` 和自定义渠道（[操作指南](/how-to/manage-channels)）。
- **后台检测**：应用关闭后由操作系统调度的可用性检测；当前工作任务不会下载或安装更新包（[参考](/reference/sdk/background-update/overview)）。
- **应用商店内更新提示**：引导用户前往 App Store 或 Play Store（[参考](/reference/sdk/app-update/overview)）。
- **应用内评价提示**：在合适的时机显示系统评价界面（[参考](/reference/sdk/app-review/overview)）。
- **生产后端**：托管服务或自有服务器（[后端概览](/backend/overview)）。

想看完整的运行效果，可以运行[示例项目](https://github.com/aoneahsan/native-update-examples)：一个 Capacitor 应用，以及为它提供更新的 Express 服务器。

---

<div className="nu-author-card">
由 Native Update 团队构建和维护。如有疑问，请<a href="https://nativeupdate.aoneahsan.com/contact">联系我们</a>。
</div>
