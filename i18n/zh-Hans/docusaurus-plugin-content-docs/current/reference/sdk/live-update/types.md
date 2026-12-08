---
sidebar_position: 3
title: Live Update — 类型
description: native-update 的 Live Update API TypeScript 类型参考，逐字段介绍 BundleInfo、SyncOptions、SyncResult、DownloadOptions 等类型。
keywords: [native-update 类型, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — 类型

本页列出 Live Update 方法使用的全部 TypeScript 接口。字段表说明属性、类型、是否必填及含义；示例采用贴近实际的结构。

所有类型均从包根目录导出：

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

[`sync()`](./methods.md#syncoptions) 的可选参数。`channel` 选择本次检查的渠道；`updateMode` 为兼容性保留，不会使 Android 或 iOS 的 `sync()` 安装更新包。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `channel` | `string` | 否 | 仅在本次同步时覆盖已配置的渠道。 |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | 否 | 仅在本次同步时覆盖已配置的 `updateStrategy`。 |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

[`sync()`](./methods.md#syncoptions) 的返回值。主要判断依据是 `status` 字段。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | 是 | `UP_TO_DATE`、`UPDATE_AVAILABLE`、`UPDATE_INSTALLED` 或 `ERROR`。 |
| `version` | `string` | 否 | 新更新包的版本（适用时）。 |
| `description` | `string` | 否 | 服务器提供的发布说明。 |
| `mandatory` | `boolean` | 否 | 服务器将更新标记为必装时为 `true`。 |
| `error` | `UpdateError` | 否 | 仅当 `status === ERROR` 时有值。 |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

[`download()`](./methods.md#downloadoptions) 的必填参数。需要完全控制下载哪个更新包时使用，例如 CI 流程或外部 CDN 来源。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `url` | `string` | 是 | 更新包文件的 HTTPS URL；HTTP 会被拒绝。 |
| `version` | `string` | 是 | 标识更新包的 SemVer 字符串。 |
| `checksum` | `string` | 是 | 使用已配置的 `checksumAlgorithm` 计算出的十六进制摘要。 |
| `signature` | `string` | `requireSignature: true` 时 | 对签名更新包字节计算的 Base64 签名。 |
| `maxRetries` | `number` | 否 | 覆盖本次调用的默认重试次数。 |
| `timeout` | `number` | 否 | 覆盖默认超时，单位为毫秒。 |

---

## `DownloadUpdateOptions`

[`downloadUpdate()`](./methods.md#downloadupdateoptions) 的可选参数。所有字段均可省略；不传参数时，默认下载已配置渠道上的最新版本。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `version` | `string` | 否 | 指定要下载的版本。 |
| `url` | `string` | 否 | 覆盖服务器返回的 URL。 |
| `checksum` | `string` | 视情况而定 | 覆盖 `url` 时必填。 |
| `signature` | `string` | 视情况而定 | 覆盖 `url` 且 `requireSignature: true` 时必填。 |
| `onProgress` | `(event: DownloadProgressEvent) => void` | 否 | 本次调用的进度回调，载荷与 `downloadProgress` 事件相同。 |

---

## `BundleInfo`

描述一个更新包的标准对象。由 `download()`、`downloadUpdate()`、`current()` 和 `list()` 返回，也可传给 `set()`。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `bundleId` | `string` | 是 | 更新包的稳定标识符。随原生安装包发布的初始资源使用 `bundleId: 'default'`。 |
| `version` | `string` | 是 | SemVer 版本。 |
| `path` | `string` | 是 | 设备上已解压更新包目录的文件系统路径。 |
| `downloadTime` | `number` | 是 | 下载完成时的 Unix 毫秒时间戳。 |
| `size` | `number` | 是 | 更新包大小，单位为字节。 |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | 是 | `PENDING`、`DOWNLOADING`、`READY`、`ACTIVE` 或 `FAILED`。 |
| `checksum` | `string` | 是 | 磁盘上更新包经过验证的校验和。 |
| `signature` | `string` | 否 | 更新包已签名时提供。 |
| `verified` | `boolean` | 是 | 校验和以及必要的签名验证通过时为 `true`。 |
| `metadata` | `Record<string, unknown>` | 否 | 后端设置的自由格式标签，例如发布说明、作者或构建编号。 |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

[`delete()`](./methods.md#deleteoptions) 的参数。至少应设置一个字段；传入空对象不会产生操作。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `bundleId` | `string` | 否 | 删除指定更新包。 |
| `keepVersions` | `number` | 否 | 保留最新的 N 个更新包，删除其余更新包。 |
| `olderThan` | `number` | 否 | 删除 `downloadTime` 早于此 Unix 毫秒时间戳的更新包。 |

---

## `LatestVersion`

[`getLatest()`](./methods.md#getlatest) 的返回值。除 `available` 外，其他字段仅在有更新时填写。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `available` | `boolean` | 是 | 服务器在该渠道有更新版本时为 `true`。 |
| `version` | `string` | 否 | 最新版本的 SemVer。 |
| `url` | `string` | 否 | 更新包下载 URL。 |
| `mandatory` | `boolean` | 否 | 服务器将其标记为必装时为 `true`。 |
| `notes` | `string` | 否 | 后端提供的发布说明。 |
| `size` | `number` | 否 | 更新包大小，单位为字节。 |
| `checksum` | `string` | 否 | 预期校验和，供下一次 `downloadUpdate` 使用。 |
| `signature` | `string` | 否 | 更新包的 RSA-SHA256 签名。 |
| `signatureAlgorithm` | `'RSA-SHA256'` | 否 | 传输时使用的签名算法。 |
| `delta` | `DeltaUpdateInfo` | 否 | 当前更新包存在可用补丁时的已验证补丁元数据。 |
| `held` | `boolean` | 否 | 自 4.2.0 起：开发者账户超过套餐额度及宽限期，托管服务暂停交付较新版本时为 `true`；`available` 仍为 `false`。 |
| `heldMessage` | `string` | 否 | 自 4.2.0 起：与 `held` 一起返回、可向用户显示的原因。 |

---

## `CheckForUpdateResult`

[`checkForUpdate()`](./methods.md#checkforupdate) 的返回值。增加了设备的 `currentVersion`，无须额外调用即可显示“X → Y”更新提示。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `available` | `boolean` | 是 | 服务器有更新版本时为 `true`。 |
| `latestVersion` | `string` | 否 | 服务器返回的 SemVer。 |
| `currentVersion` | `string` | 是 | 设备当前激活的 SemVer。 |
| `url` | `string` | 否 | 更新包 URL。 |
| `mandatory` | `boolean` | 否 | 服务器标记为必装时为 `true`。 |
| `notes` | `string` | 否 | 发布说明。 |
| `size` | `number` | 否 | 字节数。 |
| `checksum` | `string` | 否 | 预期校验和。 |
| `signature` | `string` | 否 | 已签名时的预期签名。 |
| `signatureAlgorithm` | `'RSA-SHA256'` | 否 | 传输时使用的签名算法。 |
| `delta` | `DeltaUpdateInfo` | 否 | 补丁元数据，包括来源版本、URL、大小和校验和。 |
| `held` | `boolean` | 否 | 自 4.2.0 起：开发者账户因账单限制暂停交付，虽然存在较新版本（`latestVersion`），但不会下载。 |
| `heldMessage` | `string` | 否 | 自 4.2.0 起：与 `held` 一起返回的原因。 |

### `DeltaUpdateInfo`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | 是 | 补丁格式标识。 |
| `fromVersion` | `string` | 是 | 补丁适用的当前更新包版本。 |
| `patchUrl` | `string` | 是 | 短时有效的签名 HTTPS 补丁 URL。 |
| `patchSize` | `number` | 是 | 补丁字节数。 |
| `patchChecksum` | `string` | 是 | 补丁文档的 SHA-256 校验和。 |
| `targetChecksum` | `string` | 是 | 重建后的 ZIP 必须符合的 SHA-256 校验和。 |

---

## `ValidateOptions`

[`validateUpdate()`](./methods.md#validateupdateoptions) 的参数。适合在下载和应用之间重新检查磁盘上的更新包。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `bundlePath` | `string` | 是 | 更新包文件系统路径，通常为 `BundleInfo.path`。 |
| `checksum` | `string` | 是 | 预期校验和。 |
| `signature` | `string` | 否 | `requireSignature: true` 时的预期签名。 |
| `maxSize` | `number` | 否 | 如果磁盘上的更新包超过此字节数，则拒绝。 |

---

## `ValidationResult`

[`validateUpdate()`](./methods.md#validateupdateoptions) 的返回值。`details` 按检查项目提供结果，便于显示具体失败原因，例如“校验和正确，但签名失败；是否使用了错误的密钥？”。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `isValid` | `boolean` | 是 | 所有请求的检查均通过时才为 `true`。 |
| `error` | `string` | 否 | `isValid` 为 `false` 时，供人阅读的错误摘要。 |
| `details.checksumValid` | `boolean` | 否 | 校验和检查结果。 |
| `details.signatureValid` | `boolean` | 否 | 签名检查结果。 |
| `details.sizeValid` | `boolean` | 否 | 大小检查结果。 |
| `details.versionValid` | `boolean` | 否 | 版本检查结果。 |

---

<div className="nu-author-card">
类型定义依据插件仓库截至 <strong>2026-05-10</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
