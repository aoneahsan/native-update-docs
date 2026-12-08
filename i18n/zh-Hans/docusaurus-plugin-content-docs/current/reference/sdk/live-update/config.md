---
sidebar_position: 6
title: Live Update — 配置
description: LiveUpdateConfig 逐字段参考，列出控制 Live Update 初始化行为的选项、默认值、类型及生产环境建议值。
keywords: [LiveUpdateConfig, native-update 配置, 更新渠道, 签名公钥]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — 配置

`LiveUpdateConfig` 是 `UpdateConfig` 中的 Live Update 配置部分，可在初始化前传给 `NativeUpdate.configure({ liveUpdate: ... })`。`NativeUpdate.initialize()` 则接收扁平结构的 `PluginInitConfig` 字段。使用托管服务的生产更新流程需要应用 ID、HTTPS 服务器 URL、应用 API 密钥和签名公钥。

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## 完整类型

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## 字段参考

### `appId`

| | |
|---|---|
| 类型 | `string` |
| 必填 | **是** |
| 默认值 | — |

托管服务在控制台创建应用时签发的 UUID。服务器据此限定设备可下载哪些更新包。它与 `capacitor.config.ts` 中的原生包标识不同。

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

---

### `serverUrl`

| | |
|---|---|
| 类型 | `string` |
| 必填 | **使用 Live Update 时为必填** |
| 默认值 | — |

更新服务器的 HTTPS 地址。启动时会**拒绝普通 HTTP**，开发环境也应使用 HTTPS。末尾斜杠可省略。插件会自行附加 `/v1/updates/check`，因此托管后端应填写：

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

---

### `apiKey`

| | |
|---|---|
| 类型 | `string` |
| 必填 | **托管后端必填**；缺少时会跳过或拒绝每次检查 |
| 引入版本 | v3.1.3；更早版本只能通过扁平结构的 `initialize({ apiKey })` 传入 |
| 默认值 | — |

应用 API 密钥。自 v3.1.3 起，Web 和原生端的每次更新检查都会在 `X-API-Key` 请求头中发送它。可在控制台的**应用 → 您的应用 → API 密钥**中创建、复制、轮换或删除密钥。每个应用最多有 3 个有效密钥，生命周期操作受到频率限制。

```typescript
apiKey: 'nu_app_…'
```

---

### `channel`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 否 |
| 默认值 | `'production'`；这是服务器端约定，SDK 不限定名称列表 |

设备跟踪的发布渠道。常见值包括 `production`、`staging`、`beta` 和 `dev`。运行时可通过 [`setChannel()`](./methods.md#setchannel) 切换。

---

### `autoUpdate`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

为兼容性保留的配置字段。无论该值如何，Android 和 iOS 的 `sync()` 都只检查更新。要安装更新，须明确调用 [`checkForUpdate()`](./methods.md#checkforupdate)、[`downloadUpdate()`](./methods.md#downloadupdateoptions) 和 [`applyUpdate()`](./methods.md#applyupdatebundleid)。建议保持 `false`，由应用自行选择下载时机。

---

### `updateStrategy`

| | |
|---|---|
| 类型 | [`UpdateStrategy`](./enums.md#updatestrategy) |
| 必填 | 否 |
| 默认值 | `'background'` |

为兼容性保留的设置。当前原生 `sync()` 只检查可用性，不会根据此值应用更新包。请在前台流程中决定何时下载并调用 `applyUpdate()`。

---

### `publicKey`

| | |
|---|---|
| 类型 | `string`，PEM 编码 |
| 必填 | `requireSignature: true` 时 |
| 默认值 | — |

PEM 编码的 RSA 公钥。使用 `npx native-update keys generate` 生成，可选 2048 或 4096 位。将**公钥**放入应用配置；**私钥**留在 CI 或签名服务器，绝不随应用安装包发布。

---

### `requireSignature`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

每个下载的更新包都必须附带可由 `publicKey` 验证的 RSA-SHA256 签名。关闭此要求时，还须明确设置 `allowUnsignedDevelopmentUpdates: true`。原生正式版会忽略该开发开关，继续要求签名。

---

### `checksumAlgorithm`

| | |
|---|---|
| 类型 | [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) |
| 必填 | 否 |
| 默认值 | `'SHA-256'` |

用于更新包完整性检查的算法。必须与更新包元数据中的校验和算法一致。RSA-SHA256 签名是对原始 ZIP 字节的独立检查。

---

### `checkInterval`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | 否 |
| 默认值 | `86400000`；共享配置中为 24 小时，但原生 Live Update 不按此值调度检查 |

以毫秒表示的兼容性选项。它不会安排 Live Update 下载或 Service Worker 检查。请在应用启动或恢复前台时调用 `checkForUpdate()`。单独的 [Background Update API](/reference/sdk/background-update/overview) 提供自己的调度器与配置。

---

### `allowEmulator`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

设为 `false` 时，模拟器上的同步调用会以 `PLATFORM_NOT_SUPPORTED` 失败。若 QA 或 CI 流程在模拟器中运行，可设为 `true`。生产构建应始终设为 `false`。

---

### `mandatoryInstallMode`

| | |
|---|---|
| 类型 | [`InstallMode`](./enums.md#updatemode) |
| 必填 | 否 |
| 默认值 | `'immediate'` |

为兼容性保留的设置。当前原生 `sync()` 不会强制重新加载或应用必装更新。应用必须自行实现强制更新流程，并明确应用已下载的更新包。

---

### `optionalInstallMode`

| | |
|---|---|
| 类型 | [`InstallMode`](./enums.md#updatemode) |
| 必填 | 否 |
| 默认值 | `'on_next_restart'` |

为兼容性保留的设置。当前原生 `sync()` 不会暂存或应用可选更新。应用自行决定何时下载和应用。

---

### `maxBundleSize`

| | |
|---|---|
| 类型 | `number`，单位为字节 |
| 必填 | 否 |
| 默认值 | 100 MB |

下载文件大小的硬性上限。超过此值的更新包在安装前会被拒绝。

---

### `maxUncompressedBundleSize`

| | |
|---|---|
| 类型 | `number`，单位为字节 |
| 必填 | 否 |
| 默认值 | 500 MB |

ZIP 解压后的总大小上限。它独立于 `maxBundleSize`，用于防止高度压缩的 ZIP 炸弹影响原生安装流程。

---

### `enableDeltaUpdates`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

后端为当前更新包提供补丁时，使用经过验证的 `NUDELTA/1` 补丁。任何校验不符或补丁处理失败都会自动改为下载已签名的完整 ZIP。

---

### `allowUnsignedDevelopmentUpdates`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 仅在设置 `requireSignature: false` 时 |
| 默认值 | `false` |

明确开启的开发专用选项。原生正式版会忽略它。切勿在生产配置中启用。

---

### `allowedHosts`

| | |
|---|---|
| 类型 | `string[]` |
| 必填 | 否 |
| 默认值 | `[]`，即接受所有 HTTPS 主机 |

更新包和补丁下载地址的主机名允许列表。列表非空时，主机名不在其中的 URL 会以 `INSECURE_URL` 被拒绝。`setUpdateUrl()` 是已弃用且不起作用的方法；若要修改已锁定的配置，请调用 `reset()` 后重新初始化。

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## 建议的生产配置

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## 建议的开发配置

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning 仅限开发环境
未签名模式只适用于明确的调试流程，原生正式版会忽略它。开发环境中的 Live Update URL 仍必须使用 HTTPS；请使用受信任的本地 TLS 地址或隧道。
:::

---

<div className="nu-author-card">
本配置参考依据插件仓库截至 <strong>2026-08-05</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
