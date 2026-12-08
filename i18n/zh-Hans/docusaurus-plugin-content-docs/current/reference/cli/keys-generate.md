---
sidebar_position: 3
title: keys generate — 生成签名密钥对
description: native-update keys generate 生成 RSA-2048 或 RSA-4096 密钥对，用于 RSA-SHA256 更新包签名；私钥权限为 600，公钥放入应用配置。
keywords: [native-update keys generate, ota 更新包签名密钥, rsa 4096 capacitor, native-update 私钥]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — 生成更新包签名密钥对

**`native-update keys generate` 会将新的 RSA 密钥对写入磁盘，供 OTA 更新包签名。**构建流水线通过 [`bundle sign`](./bundle-sign.md) 使用私钥签署每个版本。公钥随应用发布，SDK 在应用下载的更新包前用它验证签名。

项目初次设置时运行一次；需要轮换密钥时再运行。轮换注意事项见下文。

## 用法

```bash
npx native-update keys generate [options]
```

## 选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `-o, --output <dir>` | `./keys` | 输出目录；不存在时会递归创建。 |
| `-t, --type <type>` | `rsa` | 密钥算法；仅接受 `rsa`。 |
| `-s, --size <size>` | `2048` | RSA 模数位数：`2048` 或 `4096`。 |
| `-h, --help` | — | 打印帮助并退出。 |

## 输出文件

命令会写入两个 PEM 文件。文件名均包含毫秒级 Unix 时间戳，多次运行不会相互覆盖：

| 文件 | 格式 | 权限 | 用途 |
|---|---|---|---|
| `private-<timestamp>.pem` | PKCS#8 PEM | `chmod 600`（仅所有者可读写） | **机密。**供 `bundle sign --key …` 签名，**绝不提交到仓库**。 |
| `public-<timestamp>.pem` | SPKI PEM | 默认权限 | 公开。嵌入 `native-update.config.js` 并随应用发布。 |

CLI 会自动对私钥执行 `chmod 0o600`。Windows 上此操作不起作用；请使用 NTFS ACL 保护文件，或将其存入密钥管理器。

## 算法选择

| 选择 | 适用场景 | 取舍 |
|---|---|---|
| `rsa --size 4096` | **生产环境建议选择。**主流方案中安全余量更高。 | 签名约 512 字节，签名速度低于 RSA-2048。 |
| `rsa --size 2048` | 命令的默认值，适用于多数应用。 | 速度略快，但面对未来密码分析的安全余量低于 4096。 |

拿不准时使用 `rsa --size 4096`。其签名仅比 RSA-2048 多 256 字节，相对于数 MB 的 JavaScript 包几乎可以忽略。

## 示例

### 默认的 RSA 2048 位密钥对

```bash
npx native-update keys generate
```

写入 `./keys/private-1715450000000.pem` 和 `./keys/public-1715450000000.pem`（时间戳会不同）。CLI 会打印两个路径及安全检查项。

### 生产环境使用 RSA 4096 位

```bash
npx native-update keys generate --type rsa --size 4096
```

建议生产部署使用。生成可能需要数秒。

### 输出到自定义目录

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

将私钥保存在仓库外。构建版本时，让 `bundle sign --key` 指向该文件。

## 生成后安装公钥

CLI 会打印「后续步骤」提示。您需要完成两件事：

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… paste the contents of public-<timestamp>.pem here …
-----END PUBLIC KEY-----`,
};
```

若使用项目内默认的 `./keys` 目录，请将私钥加入 `.gitignore`：

```bash
echo "keys/private-*.pem" >> .gitignore
```

生产环境中的私钥保管方式由您选择。常见做法包括密钥管理器（1Password、Doppler、AWS Secrets Manager）、仅供 CI 使用的环境变量，或在执行 `bundle sign` 前才于 CI 中解密的文件。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `RSA key size must be 2048 or 4096` | 为 `--type rsa` 传入了 `--size 1024` 或其他不支持的位数。 | 使用 `2048` 或 `4096`；RSA-1024 已低于现代安全基线。 |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | 传入 `--type ec` 等其他算法。 | 使用 `--type rsa`。 |
| `Failed to generate keys: EACCES …` | 输出目录不可写。 | 选择可写的 `--output` 目录，或对现有目录执行 `chmod +w`。 |

出现上述任何错误时，命令以退出码 `1` 结束；成功时为 `0`。

## 密钥轮换

**不要仅因固定日程就仓促轮换密钥。**已安装的设备在应用中内置当前公钥；直接更换签名密钥会让它们无法验证后续更新包。以下情况才应轮换：

1. **私钥泄露。**将其作为安全事件处理：生成新密钥对，发布内置新公钥的应用商店版本，并接受旧商店版本在升级前无法接收 OTA 更新的事实。
2. **算法需要升级。**限制相同：旧二进制文件无法验证新签名，因此轮换必须配合正常的应用商店发布。

一种更平稳的轮换模式是随应用发布多个公钥，并让 SDK 接受任意一个；如果您需要此能力，而当前 `native-update` 版本尚未提供，请提交功能请求。

## 此命令不会做什么

- 不会上传公钥；您需要自行将其放入 `native-update.config.js`。
- 不会在生成后验证密钥。您可以对小型测试包运行 `bundle sign` 和 `bundle verify`，完成一次端到端检查。
- 不会用口令加密私钥。PKCS#8 文件未加密，须通过文件系统权限保护。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
