---
sidebar_position: 2
title: 核心 — 配置（PluginInitConfig）
description: PluginInitConfig 逐字段参考，介绍应用启动时传给 NativeUpdate.initialize() 的服务器、安全、Live Update、App Update 和评价设置。
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update 配置, Capacitor 更新配置, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# 核心 — 配置（`PluginInitConfig`）

`PluginInitConfig` 是传给 [`NativeUpdate.initialize()`](./lifecycle.md#initialize) 的扁平配置对象。字段涵盖服务器连接、安全性、Live Update、App Update 和评价回退方式。TypeScript 将字段定义为可选，但要使用托管更新服务，需要 `appId`、`serverUrl`、`apiKey` 和签名 `publicKey`。

```typescript
import type { PluginInitConfig } from 'native-update';
```

各功能专用配置（`LiveUpdateConfig`、`AppUpdateConfig`、`AppReviewConfig`、`BackgroundUpdateConfig`、`SecurityConfig`）见对应参考页面。`initialize()` 接收扁平的 `PluginInitConfig` 字段；初始化前，`configure()` 可转换单独的 `UpdateConfig` 结构。

从 5.0.1 起，Android 插件也会读取 `capacitor.config.ts` 中的 `plugins.NativeUpdate`。原生配置块包含所需字段时，插件可在 JavaScript 运行前启动；之后传给 `initialize()` 的值会逐字段覆盖配置块中的值。配置块会编入应用，因此请在控制台将应用 API 密钥限制为对应的 Android 包名和签名证书。Web 构建仍使用传给 `initialize()` 的配置。

---

## 服务器与连接

### `appId`

| | |
|---|---|
| 类型 | `string` |
| 必填 | **是** |
| 默认值 | — |

Native Update 后端为应用签发的 UUID。它标识设备可下载哪个应用的更新包，与 `capacitor.config.ts` 中的原生包标识不同。

### `serverUrl`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 生产环境需要 |
| 默认值 | — |

更新服务器的 HTTPS 地址。启动时会拒绝普通 HTTP。

### `baseUrl`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 否 |
| 默认值 | 回退为 `serverUrl` |

更新服务器 URL 的旧别名。当前 SDK 建议使用 `serverUrl`。更新包下载 URL 来自更新响应；若配置了 `allowedHosts`，还会核对主机名。

### `apiKey`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 托管服务需要；若自建服务器要求密钥，也需要 |
| 默认值 | — |

由 Native Update 控制台或自建服务器签发、绑定应用的 API 密钥。每次向后端发起请求时，都会通过 `X-API-Key` 请求头发送。

:::warning 不会单独持久保存
插件**不会**将 API 密钥存入自身的偏好设置。每次启动 Web 应用时都需传入密钥；Android 应用也可以将其写入 Capacitor 原生配置块。密钥属于客户端凭据，请在控制台设置应用限制。
:::

### `allowedHosts`

| | |
|---|---|
| 类型 | `string[]` |
| 必填 | 否 |
| 默认值 | `[]`，即接受所有 HTTPS 主机 |

更新包和差量补丁下载地址的主机名允许列表。非空时会核对每个下载 URL，不匹配则抛出 `INSECURE_URL`。服务器配置在初始化后锁定；`setUpdateUrl()` 已弃用且不起作用。

---

## Live Update 行为

传给 `initialize()` 时，以下扁平字段配置 Live Update。也可在初始化前通过 `configure({ liveUpdate: ... })` 提供单独的 [`LiveUpdateConfig`](../live-update/config.md)。

### `channel`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 否 |
| 默认值 | `'production'`，服务器端约定 |

设备跟踪的发布渠道。

### `autoCheck`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

兼容性标志。原生 `sync()` 不会安排重复检查。需要前台结果时，请在应用启动或恢复前台时调用 `checkForUpdate()`。

### `autoUpdate`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

为兼容性保留的旧选项。Android 和 iOS 的 `sync()` 只返回检查结果，不会下载。跨平台安装流程应调用 `downloadUpdate()` 和 `applyUpdate()`。

### `updateStrategy`

| | |
|---|---|
| 类型 | `UpdateStrategy` |
| 必填 | 否 |
| 默认值 | `'background'` |

兼容性设置。原生 `sync()` 只检查更新是否可用；应用需要明确下载并应用选定更新包。

### `requireSignature`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

默认要求更新包签名。若要关闭，还须设置 `allowUnsignedDevelopmentUpdates: true`；原生正式版会忽略该开发开关。见 [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature)。

### `checksumAlgorithm`

| | |
|---|---|
| 类型 | `ChecksumAlgorithm` |
| 必填 | 否 |
| 默认值 | `'SHA-256'` |

见 [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm)。

### `publicKey`

| | |
|---|---|
| 类型 | `string`，PEM 编码 |
| 必填 | `requireSignature: true` 时 |
| 默认值 | — |

用于验证更新包签名的公钥。

### `checkInterval`

| | |
|---|---|
| 类型 | `number`，单位为**毫秒** |
| 必填 | 否 |
| 默认值 | 共享配置中为 `86400000`（24 小时） |

:::warning 检查调度
共享配置中的 `PluginInitConfig.checkInterval` 和 `LiveUpdateConfig.checkInterval` 均以毫秒为单位，但都不会安排原生 Live Update 检查。`BackgroundUpdateConfig.checkInterval` 属于单独的调度器；平台行为见其参考页面。若需要可预期的前台检查，请在应用启动或恢复时调用 `checkForUpdate()`。
:::

---

## 下载设置

### `maxBundleSize`

| | |
|---|---|
| 类型 | `number`，单位为字节 |
| 必填 | 否 |
| 默认值 | `100 * 1024 * 1024`（100 MB） |

更新包大小的硬性上限。超过时会抛出 `SIZE_LIMIT_EXCEEDED`，不受平台上限影响。

### `maxUncompressedBundleSize`

| | |
|---|---|
| 类型 | `number`，单位为字节 |
| 必填 | 否 |
| 默认值 | `500 * 1024 * 1024`（500 MB） |

ZIP 解压后总大小的上限，用于防止 ZIP 炸弹膨胀。

### `enableDeltaUpdates`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

接受经过验证的 `NUDELTA/1` 补丁；失败时自动回退到已签名的完整更新包。

### `downloadTimeout`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | 否 |
| 默认值 | `30_000`（30 秒） |

单个下载请求的超时时间。

### `retryAttempts`

| | |
|---|---|
| 类型 | `number` |
| 必填 | 否 |
| 默认值 | `3` |

下载失败后的重试次数。

### `retryDelay`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | 否 |
| 默认值 | `1_000`（1 秒） |

两次重试之间的等待时间。

### `cacheExpiration`

| | |
|---|---|
| 类型 | `number`，单位为毫秒 |
| 必填 | 否 |
| 默认值 | `86_400_000`（24 小时） |

已下载但尚未应用的更新包在设备缓存中保留多久，超过后可由垃圾回收清理。

---

## 安全与验证

### `enableSignatureValidation`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `true` |

签名验证的总开关。更细粒度的 `requireSignature` 是建议使用的控制方式；此字段为向后兼容而保留。

### `security`

| | |
|---|---|
| 类型 | [`SecurityConfig`](../security/overview.md) |
| 必填 | 否 |
| 默认值 | `{ enforceHttps: true, validateInputs: true }` |

嵌套的安全配置。见[安全性 — 概览](../security/overview.md)。

---

## 文件系统与偏好设置注入

### `filesystem`

| | |
|---|---|
| 类型 | 来自 `@capacitor/filesystem` 的 `typeof Filesystem` |
| 必填 | 否，自动检测 |
| 默认值 | 延迟导入 |

注入 `@capacitor/filesystem` 实例，以控制插件使用的文件系统实现。使用模拟文件系统测试时很有用；大多数应用保持 `undefined`。

### `preferences`

| | |
|---|---|
| 类型 | 来自 `@capacitor/preferences` 的 `typeof Preferences` |
| 必填 | 否，自动检测 |
| 默认值 | 延迟导入 |

与 `filesystem` 类似，但用于 `@capacitor/preferences`，即插件状态的持久存储。

---

## 原生应用更新与评价

### `appStoreId`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 使用 iOS App Update 或 App Review 时 |
| 默认值 | — |

iOS 应用安装包的数字 App Store ID。见 [`AppUpdateConfig.appStoreId`](../app-update/config.md)。

### `packageName`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 使用 Android App Update 或 App Review 时 |
| 默认值 | 无；商店流程须填写 Android 包名 |

Java 风格的包名。见 [`AppUpdateConfig.packageName`](../app-update/config.md)。

### `webReviewUrl`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 建议设置，以覆盖多个平台 |
| 默认值 | — |

没有原生应用内评价 API 的平台使用的备用评价 URL。见 [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl)。

---

## 日志

### `enableLogging`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

设为 `true` 时，SDK 通过配置的日志记录器输出结构化调试日志。可与 `SecurityConfig.logSecurityEvents` 配合，以记录安全事件。

```typescript
enableLogging: import.meta.env.DEV
```

---

## 建议的生产配置

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
本配置参考依据插件仓库截至 <strong>2026-12-03</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
