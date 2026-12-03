---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Native Update 4.0.0 发布说明：真正的差分交付、Capacitor 8 与新版工具链要求、RSA-SHA256 签名和锁定的配置。"
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0 于 2026 年 8 月 5 日发布到 npm。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [4.0.0] - 2026-08-05

### 新增

- **真正的差分交付。** 标准后端从最近三个兼容的有效构建生成确定性的 `NUDELTA/1` 复制／字面量补丁，只保存小于目标完整归档 85% 的补丁，并在现有更新检查响应中告知设备。Web、Android 和 iOS 会验证补丁校验和、源包校验和、操作边界、目标大小和最终目标校验和；任一检查失败，都回退到已签名的完整更新包。
- 为插件、网站、Laravel 后端、Android、iOS、CLI、示例、依赖审计、发布产物检查和禁用 source map 策略加入 GitHub Actions 检查。
- 增加聚焦的 TypeScript 差分测试，以及 Laravel 重建和签名下载测试。后端测试当时为 426 项通过、1,253 次断言，另有 83 项 Android 插件测试。

### 变更

- 要求 Capacitor 8、Node.js 24.16 以上、Java 21、Android API 26 以上、Android 编译与目标 SDK 36、Gradle 8.14.5，以及 monorepo 各单元受支持的新版依赖。
- 传输协议与所有验证器统一使用 `RSA-SHA256`（RSASSA-PKCS1-v1_5 加 SHA-256），与后端签名器一致；删除错误的 RSA-PSS／ECDSA 回退说明。
- 初始化后配置不可变。`setUpdateUrl()` 仍保留为已弃用的空操作；更改锁定配置须先 `reset()`，再调用 `initialize()` 或 `configure()`。
- Android 敏感配置改用不可导出的 Android Keystore AES-256-GCM 密钥，不再使用已弃用的 EncryptedSharedPreferences；iOS Keychain 条目仅供本设备使用。
- 可重新显示 API／访问令牌机密的端点只接受 POST，受速率限制并留下审计记录，且发送 no-store 响应头。替换密钥库时先检查 ZIP 结构并上传新的私有对象，再删除旧对象。

### 修复

- 修复原生桥接的返回值与参数形状不一致、遗漏的 iOS 桥接方法、初始化重复响应、未实际工作的后台辅助实例、虚假的 worker 响应、下载取消跟踪、启动时误删已签名 ZIP，以及 HTTPS、主机和路径检查不一致。
- PayPal 订阅方案变更现在调用供应商支持的 revise 操作。
- 已发布示例与营销代码片段改用真实包名、v4 配置形状、签名清单字段、支持差分的下载辅助方法和 Capacitor 8 API。

### 后端需要部署

- 应用 `2026_08_05_000001_create_delta_patches_table.php` 迁移，重建 Laravel 缓存，必要时为 OPcache 重启 PHP-FPM，并确认 `/api/version` 返回 `2026.08.05.1`。
