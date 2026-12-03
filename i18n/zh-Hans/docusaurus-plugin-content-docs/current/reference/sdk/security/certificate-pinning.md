---
sidebar_position: 3
title: 安全性 — 证书固定
description: native-update 中 CertificatePinning 和 CertificatePin 类型的参考说明，以及使用 OpenSSL 从更新服务器的 TLS 证书提取 SHA-256 固定值的方法。
keywords: [证书固定, native-update TLS, CertificatePin, SHA-256 固定值, 更新服务器, 中间人攻击]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 安全性 — 证书固定

**证书固定将应用与服务器 TLS 证书链中的一个或多个公钥绑定。**在 `PluginInitConfig` 的 `SecurityConfig.certificatePinning` 下配置。原生 SDK 比较的是 `sha256/<base64>` 格式的 SPKI 哈希值，不是整个证书的指纹。

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## 类型

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `enabled` | `boolean` | 是 | 总开关。即使 `pins` 非空，设为 `false` 也会禁用证书固定。 |
| `pins` | `CertificatePin[]` | 是 | 每个要固定的主机名对应一个条目；同一主机名可设置多个固定值，建议这样做。 |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `hostname` | `string` | 是 | 要固定的精确主机名，不含通配符或端口。与每个请求 URL 的主机名匹配。 |
| `sha256` | `string[]` | 是 | 经验证的证书链中，叶证书或中间证书的一个或多个 SHA-256 SPKI 哈希值，格式为 `sha256/<base64>`。 |

**每个主机名至少设置两个固定值**：当前证书和备用证书。没有备用值时，下次证书更新可能使所有仍使用旧版应用的用户无法更新。

---

## 从服务器提取 SHA-256 固定值

使用 OpenSSL 获取证书、提取公钥、计算哈希值并进行 Base64 编码。对线上服务器运行：

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

在输出前加上 `sha256/`，即可作为配置值。对备用公钥重复操作，例如当前中间 CA 的公钥，或您能够部署的另一个叶证书公钥。

如果有多个证书，使用 `openssl s_client -showcerts` 查看证书链中的每张证书，再决定固定哪些公钥。固定**叶证书公钥**的限制最严格；只有续期时更换密钥才需要更新固定值。固定**中间证书公钥**的限制较宽，可以容许叶证书密钥轮换。

---

## 配置示例

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

连接未通过固定值检查时，SDK 会抛出 `INVALID_CERTIFICATE`。启用 `logSecurityEvents: true` 后，日志会记录相关主机名，但不会记录证书字节。

---

## 运维检查清单

如果证书固定部署出错，用户可能必须安装新的应用二进制文件才能再次接收更新。以下三点可降低风险：

1. **从一开始就固定两个公钥。**可以选择当前叶证书和备用密钥，或者稳定的中间证书及其计划中的替代证书。
2. **提前规划证书与密钥轮换。**续期后的叶证书可以沿用公钥；若更换密钥，应用中必须已包含匹配的新固定值。移除旧值前，检查完整且经过验证的证书链。
3. **通过有版本号的应用发布固定值变更。**更换固定值时，先在下一版 App Store 或 Play Store 应用中发布新值，**然后**再停用旧证书。旧版应用仍可依靠尚未失效的旧证书继续工作。

启用证书固定后，证书轮换也成为应用发布流程的一部分。请测试备用固定值，并保留在两个固定值均失效时发布新应用版本的途径。

---

## 何时不宜启用证书固定

- **您无法控制证书。**如果第三方 CDN 自动续期更新服务器的证书，而您无法预知其密钥轮换，固定值迟早可能失效。可以固定 CDN 提供商公开说明的稳定中间证书，也可以不启用固定。
- **项目仍在早期开发。**固定本地开发证书带来的麻烦大于收益。生产服务器上线前，可将 `enabled` 设为 `false`。
- **威胁模型不包含 CA 被攻破。**对大多数应用，`enforceHttps: true` 加上更新包签名验证已经足够。只有存在明确需求时才添加证书固定。

## 常见问题

### 能固定 Let's Encrypt 证书吗？

可以。固定的是证书公钥，而不是过期日期。续期后的 Let's Encrypt 证书可以沿用同一密钥和固定值；如果更换密钥，应用中必须已发布对应的新固定值。有些团队选择固定经过验证的中间证书，但这会扩大信任范围。决定前请检查实际证书链和密钥轮换计划。

### 固定值检查失败会导致应用崩溃吗？

不会。SDK 会从发起网络请求的调用中抛出 `INVALID_CERTIFICATE`。您的代码可以捕获异常并决定如何处理，通常是提示“目前无法验证服务器，请稍后重试”，而不是阻止用户使用整个应用。

### 可以使用 HPKP 风格的报告 URI 吗？

插件没有实现 HPKP 的 `report-uri` 报告。可以启用 `logSecurityEvents: true`，并将生成的日志条目转发到您的监控系统。

### 证书固定能保护更新包完整性吗？

证书固定限制应用接受哪些 TLS 公钥来建立更新连接，但不能证明服务器或存储服务提供的就是您预期的更新包。校验和可检测相对于更新元数据的字节变化；如果配置了签名验证，使用应用信任密钥验证的签名可认证更新包的字节内容。

### 强制门户网络会使固定值检查失败吗？

会。强制门户会拦截连接，因此固定值检查失败。用户需要先在浏览器中完成门户登录并重新连接，再检查更新。在重试逻辑中，可将门户导致的 `INVALID_CERTIFICATE` 与 `NETWORK_ERROR` 同样处理。

---

<div className="nu-author-card">
本参考内容依据插件仓库截至 <strong>2026-05-11</strong> 的 <code>src/definitions.ts</code> 核对。由 Native Update 团队编写。
</div>
