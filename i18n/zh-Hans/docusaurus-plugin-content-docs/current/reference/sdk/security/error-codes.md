---
sidebar_position: 2
title: 安全性 — 错误代码
description: native-update 的完整 UpdateErrorCode 列表，涵盖 Live Update、App Update、App Review、Background Update 和安全流程，并按领域提供处理建议。
keywords: [UpdateErrorCode, native-update 错误代码, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, Capacitor 更新错误]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 安全性 — 错误代码

`UpdateErrorCode` 列出了 SDK 定义的错误类别。有些方法会在结果中返回 `UpdateError` 对象，有些则会拒绝 Promise。原生桥接错误与 Web 错误的 JavaScript 对象结构不一定相同，因此读取 `code` 前应先检查未知错误的结构。

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

可以像处理其他 Promise 拒绝一样捕获它们：

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## 网络错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS 失败、无网络、强制门户、TLS 握手失败 | 使用指数退避重试。将更新检查视为暂时不可用，不要阻止用户使用应用。 |
| `SERVER_ERROR` | `'SERVER_ERROR'` | 更新服务器返回 5xx | 重试；持续出现 5xx 时通知监控系统。 |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | 请求或下载超过时限 | 检查服务器响应时间和网络状况；大型更新包确有需要时调整 `downloadTimeout`。 |

---

## 下载错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | 一般下载失败，如 TLS 中断、连接提前关闭、内容长度不符 | 重试；持续失败时检查服务器连接日志。 |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | 无法写入应用沙盒，如磁盘已满或权限撤销 | 调用 `delete()` 清理旧更新包，并提示用户存储空间不足。 |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | 更新包超过配置或原生代码限制 | 缩小更新包；核对实际大小及设备限制后，再考虑提高 `maxBundleSize`。 |

---

## 安全错误

以下错误值得触发告警，因为它们可能表示配置错误或主动篡改：

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | 总括性验证失败；SDK 无法确定具体步骤 | 查看 `error.details` 定位失败步骤。 |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | 实际校验和与预期值不符 | 更新包在签名后发生了变化。重新签名并上传，同时检查中间缓存和代理。 |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | 公钥无法验证已签名更新包字节的签名 | 确认初始化时使用的公钥与 `bundle sign` 使用的私钥匹配。 |
| `INSECURE_URL` | `'INSECURE_URL'` | 将 HTTP 而非 HTTPS URL 传给下载方法 | 使用 HTTPS。iOS App Transport Security 也会阻止普通 HTTP。 |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS 证书未通过固定值检查或证书链验证 | 更新证书并重新设置固定值。见[证书固定](./certificate-pinning)。 |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | 更新包 ZIP 中含有解析后位于安装目录之外的条目，如 `../../etc/passwd` | 按恶意行为处理并通知监控系统。写入任何字节前会拒绝该更新包。 |

---

## 安装错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | 下载后无法将更新包写入目标位置，如文件系统竞态或原子重命名失败 | 重试；持续发生时，附上 `error.details` 提交问题。 |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | 无法回滚到上一个更新包 | 很少发生。通常需要从 App Store 或 Play Store 重新安装应用；提示用户重新安装。 |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | 更新包声明的版本与服务器返回的版本字段不符 | 服务器响应有误，或构建步骤未同步。检查 CI 签名流程。 |

---

## 权限错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | 操作系统拒绝需要权限的操作 | 再次请求权限前，先检查方法及平台响应。WorkManager 定期检查不需要精确闹钟权限。 |

---

## 应用更新错误（App Store / Play Store 流程）

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | 尚未下载更新就调用完成或立即更新操作 | 先检查 `getAppUpdateInfo()` 并等待 `appUpdateReady` 事件。 |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | 上一个流程尚未完成，又触发第二个流程 | 查看 `info.installStatus`，等待 `INSTALLED` 或 `FAILED`。 |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | 用户拒绝 Play 更新提示 | 显示非阻断提示，并在本次使用期间尊重用户的选择。 |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | 在 iOS 或 Web 上调用 Android 专用方法；或在没有 GMS 的华为设备上调用相关方法 | 根据 `Capacitor.getPlatform()` 分支，并通过 `getAppUpdateInfo()` 标志检测功能。 |

---

## 应用评价错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | 缺少 Play Services、iOS 没有 StoreKit，或 Web 未配置 `webReviewUrl` | 改为在浏览器中打开 `webReviewUrl`。 |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | 某些平台在内部配额耗尽时返回 | 静默跳过；配额最终会重置。 |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | 插件自身的节流条件阻止调用，如 `minimumDaysSinceInstall` | 静默跳过并遵守节流条件。 |

---

## 配置错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | 配置块缺少必填字段，或字段值超出允许范围 | 查看 `error.message`，其中会指出有问题的字段。 |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` 完成前调用其他方法 | 先等待 `initialize()`；防御性代码可使用 `isInitialized()` 检查。 |

---

## 兜底错误

| 代码 | 传输值 | 发生条件 | 处理建议 |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | SDK 无法归入上述类别的失败 | 作为缺陷处理：记录 `error.details` 并提交问题。 |

---

## 对应的错误类（进阶用法）

插件还导出具体错误类，供 `instanceof` 判断：

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

导出的错误类在 Web 侧很有用。原生桥接拒绝可能表现为不同的 JavaScript 对象；按代码分类前，应检查其结构并记录原始错误。

---

<div className="nu-author-card">
错误代码目录依据插件仓库截至 <strong>2026-05-11</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
