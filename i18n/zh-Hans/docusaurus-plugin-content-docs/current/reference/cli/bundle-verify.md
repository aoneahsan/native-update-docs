---
sidebar_position: 6
title: bundle verify — 使用公钥验证签名更新包
description: native-update bundle verify 使用公钥确认 OTA 更新包的 RSA-SHA256 签名；上传前可将其用作 CI 检查，签名无效时退出码为 1。
keywords: [native-update bundle verify, ota 签名验证, capacitor 更新包完整性, native-update ci 检查]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — 使用公钥验证签名更新包

**`native-update bundle verify <bundlePath> --key <public-key>` 会用与设备端 SDK 相同的方式，重新验证更新包的 RSA-SHA256 签名。**上传前可将其作为 CI 检查。设备会拒绝无效签名，因此在构建机器上提前发现问题能省去设备调试。

此命令完全处理本地文件，**不会发出网络请求**。

## 用法

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## 参数

| 参数 | 必填 | 说明 |
|---|---|---|
| `<bundlePath>` | 是 | 更新包 ZIP 的路径。命令会自动从同名 `.sig` 附属文件读取签名。 |

## 选项

| 选项 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `-k, --key <path>` | **是** | — | PEM 格式**公钥**的路径（SPKI，即 `keys generate` 写出的格式）。 |
| `-h, --help` | — | — | 打印帮助并退出。 |

## 签名文件的查找方式

命令将 `<bundlePath>` 中的 `.zip` 替换为 `.sig`，并在对应位置查找签名：

| 更新包路径 | 预期签名路径 |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

如果附属文件缺失，命令会以退出码 `1` 和 `No signature file found at <path>` 结束。没有覆盖查找位置的选项；请将附属文件改为与更新包匹配的名称。

## 示例

### 验证刚签署的更新包

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

签名有效时会显示：

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

签名无效时会显示：

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

然后以退出码 `1` 结束。

### 作为 CI 发布检查

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

这能在更新包到达设备前发现三类实际问题：

1. 私钥和公钥不匹配（签名密钥与应用内置的公钥不同）。
2. 签名到上传之间，更新包文件被意外修改。
3. 签名附属文件缺失，或对应的是另一个更新包。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `No signature file found at <path>` | 更新包旁没有 `.sig` 附属文件。 | 运行 `bundle sign` 生成，或将现有文件改为与更新包匹配的名称。 |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | 更新包路径有误。 | 使用 `bundle create` 或 `bundle sign` 输出的准确路径。 |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | `--key` 指向的文件不是 PEM，或误传了私钥。 | 使用 `keys generate` 生成的匹配 `public-*.pem`。 |
| `Failed to verify bundle: <other>` | 文件系统或 OpenSSL 错误。 | 阅读错误信息，通常是路径或权限问题。 |
| `Bundle signature is INVALID`（退出码 1） | 给定公钥无法验证该包字节的签名。 | 用**匹配的**私钥重新签名，或检查签名后包字节是否改变。 |

## 验证过程

1. 将 `<bundlePath>` 作为原始字节读入内存。
2. 读取对应的 `.sig` 文件并解析 JSON，取出经 base64 编码的 RSA-SHA256 `signature`。
3. 将 `--key` 作为 PEM 格式公钥读取。
4. 对更新包字节执行 `crypto.createVerify('RSA-SHA256')`，再调用 `.verify(publicKey, signature, 'base64')`。
5. 打印结果；有效时退出码为 `0`，无效时为 `1`。

设备端 SDK 会对设备文件系统中的更新包以及应用内置公钥执行相应验证。不过，设备并不读取本地 `.sig` 文件：CLI 上传时会提交签名值，后端把它放在更新检测元数据中。若 `bundle verify` 用应用内置的同一把公钥返回 `0`，设备端签名检查也会接受该包。

## 说明与限制

- **公钥必须与签名私钥匹配。**密钥不匹配是最常见的 `INVALID` 原因，请核对文件名时间戳（`private-X.pem` 与 `public-X.pem`）。
- **不支持部分或流式验证。**命令将完整更新包读入内存。对于超过 100 MB 的包，构建机器通常能处理，但仍需留意。
- **不支持对分块内容的分离式签名。**签名覆盖整个 ZIP。如果超大更新包需要分块验证，请提交问题报告。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
