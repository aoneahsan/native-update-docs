---
sidebar_position: 1
title: 安全性 — 概览
description: native-update 的安全机制：getSecurityInfo、SecurityConfig、证书固定和 UpdateErrorCode，包括 HTTPS、更新包签名和输入验证。
keywords: [native-update 安全性, getSecurityInfo, SecurityConfig, 证书固定, Capacitor 安全性, OTA 安全性]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 安全性 — 概览

**`native-update` 的安全 API 可通过 `getSecurityInfo()` 查看插件报告的安全设置，通过 `CertificatePinning` 收紧传输安全要求，并提供 `UpdateErrorCode` 错误代码目录，方便针对具体失败原因采取措施。**更新包签名和校验和验证也是安全机制的一部分，但它们配置在 [`LiveUpdateConfig`](../live-update/config.md) 中，而不是安全配置块中，因为它们属于更新包生命周期。

本页介绍整体模型。完整参考见：

- [错误代码](./error-codes.md)：全部 `UpdateErrorCode`，包括含义与处理建议
- [证书固定](./certificate-pinning.md)：`CertificatePinning` 和 `CertificatePin` 类型，以及提取固定值的方法

## 三层安全模型

插件的安全机制分为三层，各层可独立配置并共同发挥作用。

| 层级 | 保护范围 | 配置方式 |
|---|---|---|
| **传输**（HTTPS、证书固定） | 网络层攻击，包括中间人攻击、DNS 劫持和恶意 Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps)、[`SecurityConfig.certificatePinning`](#certificatepinning) |
| **更新包完整性**（校验和） | 下载字节与更新元数据中的校验和不一致 | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **更新包真实性**（签名） | 通过宿主应用信任的签名公钥验证来源 | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) 和 `publicKey` |

校验和能发现下载内容与后端元数据不符，但不能独立证明是谁决定了这些字节。启用签名验证后，有效签名将更新包与宿主应用信任公钥对应的私钥绑定。若使用服务器托管的签名密钥，后端也处于这一信任边界之内。

## `getSecurityInfo()` 返回什么

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

用于查看插件报告的安全设置。评估接入时，还应核对实际初始化配置及设备上的验证结果；单靠此响应无法证明每次下载都经过验证。

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `enforceHttps` | `boolean` | 为 `true` 时拒绝 HTTP URL。 |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | 固定值配置；停用时 `enabled: false`。 |
| `validateInputs` | `boolean` | 报告输入验证设置；当前默认值为 `true`。这不保证每个调用者提供的值都经过检查。 |
| `secureStorage` | `boolean` | 报告原生安全存储能力。Android 辅助方法使用 AndroidKeyStore 中的 AES-GCM 密钥加密值，再存入私有偏好设置；iOS 提供 Keychain 辅助方法。这不代表 SDK 的每个状态值都使用该方法。 |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

在 `PluginInitConfig` 顶层的 `security` 字段下传入。

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

| | |
|---|---|
| 类型 | `boolean` |
| 默认值 | `true` |

所有服务器、更新包和补丁 URL 都必须使用 HTTPS。设为 `false` 会被拒绝；开发时请使用受信任的本地 TLS 地址或隧道。

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

| | |
|---|---|
| 类型 | [`CertificatePinning`](./certificate-pinning.md) |
| 默认值 | `{ enabled: false, pins: [] }` |

启用后，原生 SDK 会比较经验证的 TLS 证书链中公钥（SPKI）的 `sha256/<base64>` 哈希值与 `pins`。提取及轮换方法见[证书固定](./certificate-pinning.md)。

### `validateInputs`

| | |
|---|---|
| 类型 | `boolean` |
| 默认值 | `true` |

原生安全管理器提供 URL 和路径验证；更新包处理过程还会检查压缩包条目和大小限制。`getSecurityInfo()` 目前将此字段报告为 `true`。请验证您依赖的具体数据路径，不要将这一标志视为所有桥接参数均已验证的证明。

### `secureStorage` *（已弃用）*

| | |
|---|---|
| 类型 | `boolean` |
| 默认值 | `true`，始终如此 |

自 v2 起已弃用。此设置无法禁用原生安全存储辅助方法：

- **Android**：通过辅助方法写入的值使用 AndroidKeyStore 密钥进行 AES-GCM 加密，再存入私有 `SharedPreferences`。
- **iOS**：通过辅助方法写入的值使用 Keychain；插件也会将非敏感的更新包状态存入 `UserDefaults`。
- **Web**：需要单独检查宿主应用的配置和存储路径；此原生能力标志不能说明浏览器持久化行为。

设为 `false` 会被忽略。

### `logSecurityEvents`

| | |
|---|---|
| 类型 | `boolean` |
| 默认值 | `false` |

启用后，原生安全管理器可针对其支持的验证失败输出本地诊断信息。此标志不会向您的监控服务发送遥测数据，也不保证每一次安全失败都有事件。日志中不应包含 API 密钥或更新包密钥。

---

## 建议的生产安全配置

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

同时在 `LiveUpdateConfig` 中设置：

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## 威胁与缓解措施

| 威胁 | 缓解措施 |
|---|---|
| 更新下载受到中间人攻击 | 使用 HTTPS；若能安全管理固定值轮换，可选择证书固定 |
| CA 遭攻破，为更新域名签发伪造证书 | 正确配置的证书固定可以缩小可接受的 TLS 公钥范围 |
| 服务器遭攻破，向某渠道推送恶意更新包 | 如果签名密钥独立保存在该服务器之外，由调用方签名的更新包验证可以拒绝恶意包；服务器托管签名不提供这一隔离 |
| 字节损坏或下载不完整 | 始终执行校验和验证 |
| ZIP 条目尝试目录穿越 | 始终执行压缩包路径清理；失败时抛出 `PATH_TRAVERSAL` |
| 更新包超过磁盘预算 | `maxBundleSize` 大小上限；失败时抛出 `SIZE_LIMIT_EXCEEDED` |
| 配置中混入普通 HTTP URL | `enforceHttps` 以 `INSECURE_URL` 拒绝 |
| 签名密钥遭泄露 | 轮换密钥：签发新密钥、重新签名更新包，并在下一版原生安装包中发布新的 `publicKey` |
| 重放旧版且有漏洞的更新包 | 服务器端拒绝下发降级版本；Web 更新管理器会对照当前版本和持久保存的最高版本进行检查 |

## 常见问题

### 可以为紧急修复暂时关闭签名验证吗？

不应该。签名验证的纵深防御价值来自始终执行。如果 CI 签名流程损坏，应修复该流程，不应让设备绕过验证。

### 如何轮换签名密钥，又不影响旧版应用？

当前应用配置只接受一个 OTA 更新包签名公钥。轮换时，先发布携带新密钥的原生安装包；在旧版应用迁移之前，继续用其原有密钥签署面向旧版的更新包。完整流程见[轮换签名密钥](/how-to/rotate-signing-keys)。

### 证书续期会让证书固定失效吗？

只有当配置的 SPKI 固定值都不匹配经验证的证书链时才会失效。续期后的叶证书可能沿用同一公钥；中间 CA 固定值也可能跨叶证书续期保持有效。请在原生安装包中至少提供一个备用固定值，并在停用旧密钥前规划轮换。

### 用户设备时钟严重错误会怎样？

签名和校验和验证不依赖时间，但 TLS 证书验证依赖。如果设备时钟偏差数年，HTTPS 连接会被拒绝。SDK 不会掩盖这一问题；用户需要校正设备时钟。

### 更新包在设备上会加密存储吗？

更新包压缩文件保存在应用沙盒数据目录中（Android 内部存储或 iOS 应用容器）。现代操作系统通常默认对这些存储进行静态加密（iOS 8 及以上、支持 Direct Boot 的 Android 7 及以上）。SDK 不再添加一层加密，因为能够读取沙盒数据的攻击者通常已经突破操作系统沙盒。

### `logSecurityEvents` 的遥测数据发送到哪里？

发送到配置的日志记录器（`enableLogging`）。SDK 不会自行向第三方发送遥测数据。您可以将日志记录器接入自己的监控系统，例如 Sentry 或后端。

---

<div className="nu-author-card">
参考文档由 Native Update 团队编写。权威来源为插件仓库的 <code>src/definitions.ts</code>。发现不一致？<a href="https://nativeupdate.aoneahsan.com/contact">请告诉我们</a>。
</div>
