---
sidebar_position: 4
title: Live Update — 枚举
description: Live Update 使用的 UpdateStrategy、UpdateMode、ChecksumAlgorithm、SyncStatus、BundleStatus 及相关错误码的值与含义。
keywords: [native-update 枚举, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — 枚举

下列是 Live Update API 使用的枚举及各成员的网络值（SDK 实际发送和保存的字符串）。枚举在 TypeScript 编译后仍存在，并作为运行时值导出：

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

配置类型保留这些策略值，但 Android 和 iOS 的 `sync()` 只检测更新；它们不会自动下载或应用原生更新包。明确下载后，应通过 `applyUpdate()` 或 `set({ ...bundle, applyOn: 'next-start' })` 选择安装时机。

| 成员 | 网络值 | 行为 |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | 可作为配置值，但不会让原生 `sync()` 安装。 |
| `BACKGROUND` | `'background'` | 可作为配置值，但应用恢复时不会自行应用原生包。 |
| `MANUAL` | `'manual'` | 可作为配置值；原生应用仍需明确下载和应用。 |

---

## `UpdateMode`

供 [`SyncOptions.updateMode`](./types.md#syncoptions) 兼容使用。Android 和 iOS 的 `sync()` 对任何取值都不会应用更新包。

| 成员 | 网络值 | 行为 |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | 不会让原生 `sync()` 应用；下载后应调用 `applyUpdate()`。 |
| `ON_NEXT_RESTART` | `'on_next_restart'` | 不会通过原生 `sync()` 暂存；应调用 `set({ ...bundle, applyOn: 'next-start' })`。 |
| `ON_NEXT_RESUME` | `'on_next_resume'` | 不会安排原生应用；需要时请自行实现应用恢复处理器。 |

---

## `ChecksumAlgorithm`

用于验证更新包完整性的哈希算法。通过 [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) 配置，并与更新包元数据保持一致。签名是针对原始 ZIP 字节的独立 RSA-SHA256 检查。

| 成员 | 网络值 | 说明 |
|---|---|---|
| `SHA256` | `'SHA-256'` | 默认值；哈希约 32 字节，所有设备上速度较快，足以检测意外损坏及多数恶意篡改。 |
| `SHA512` | `'SHA-512'` | 哈希约 64 字节；旧设备上验证略慢。若安全评审要求统一使用 SHA-512，可选择此项。 |

---

## `SyncStatus`

由 [`SyncResult.status`](./types.md#syncresult) 返回，应在同步处理器中据此分支。

| 成员 | 网络值 | 含义 |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | 服务器表示该渠道没有更新包。 |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | 有更新；Android 和 iOS 的 `sync()` 不会下载。 |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | 支持自动下载安装的平台流程已应用新包；Android 和 iOS 的 `sync()` 不返回此状态。 |
| `ERROR` | `'ERROR'` | 同步失败，`result.error` 包含类型化 `UpdateError`。 |

---

## `BundleStatus`

设备上的更新包生命周期状态，见 [`BundleInfo.status`](./types.md#bundleinfo)，也由 [`updateStateChanged`](./events.md#updatestatechanged) 事件发出。

| 成员 | 网络值 | 含义 |
|---|---|---|
| `PENDING` | `'PENDING'` | 服务器报告新包，但尚未开始下载。 |
| `DOWNLOADING` | `'DOWNLOADING'` | 正在获取字节。 |
| `READY` | `'READY'` | 已下载且验证；应用自行决定何时启用。 |
| `ACTIVE` | `'ACTIVE'` | WebView 当前运行此包；同一时刻只有一个包处于 `ACTIVE`。 |
| `FAILED` | `'FAILED'` | 验证失败、下载取消或包已回滚。 |

---

## `UpdateErrorCode`（Live Update 子集） {#updateerrorcode}

`UpdateErrorCode` 由整个插件共用。下列是 Live Update 最常见的代码；完整列表见[错误码参考](../security/error-codes.md)。

### 网络

| 代码 | 网络值 | 触发情况 |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS 故障、无网络或强制门户。 |
| `SERVER_ERROR` | `'SERVER_ERROR'` | 服务器返回 5xx。 |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | 超过默认超时；可通过 `DownloadOptions.timeout` 调整。 |

### 下载

| 代码 | 网络值 | 触发情况 |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | 一般下载故障，例如 TLS 问题或连接提前关闭。 |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | 无法写入应用沙盒，如磁盘已满或权限不足。 |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | 包超过 `maxBundleSize` 或平台上限。 |

### 安全

| 代码 | 网络值 | 触发情况 |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | 一般验证失败，也涵盖以下两类。 |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | 计算的校验和与预期不符。 |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | 公钥无法验证原始 ZIP 字节上的 RSA-SHA256 签名。 |
| `INSECURE_URL` | `'INSECURE_URL'` | 下载方法收到 HTTP 而非 HTTPS URL。 |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS 证书未通过固定值或证书链验证。 |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP 条目的解析路径越过安装目录，例如 `../../etc/passwd`。 |

### 安装

| 代码 | 网络值 | 触发情况 |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | 无法将更新包写入目标位置。 |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | 无法回滚到上一包；罕见，通常需重新安装。 |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | 包声明版本与服务器返回的版本不一致。 |

### 配置

| 代码 | 网络值 | 触发情况 |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | [`LiveUpdateConfig`](./config.md) 缺少必填字段。 |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` 完成前调用方法。 |

---

<div className="nu-author-card">
枚举值已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
