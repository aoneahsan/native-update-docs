---
sidebar_position: 5
title: bundle sign — 使用私钥签署 OTA 更新包
description: native-update bundle sign 在本地 .sig JSON 附属文件中生成 RSA-SHA256 签名；CLI 上传签名值，设备从更新元数据中验证。
keywords: [native-update bundle sign, rsa sha256 ota 签名, capacitor 更新包签名, native-update sig 附属文件]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — 使用私钥签署更新包

**`native-update bundle sign <bundlePath> --key <private-key>` 对 ZIP 更新包计算 RSA-SHA256 签名，并写入本地 `.sig` JSON 附属文件。**部署时，CLI 读取该文件，把签名值与 ZIP 一起上传。后端将签名记录在构建元数据中；设备使用更新检测响应中的签名和自身可信公钥验证。

此命令只处理本地文件，**不会发出网络请求**。

## 用法

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## 参数与选项

| 参数 | 必填 | 说明 |
|---|---|---|
| `<bundlePath>` | 是 | 由 `bundle create` 生成的 ZIP 路径。 |

| 选项 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `-k, --key <path>` | **是** | — | PEM 格式**私钥**路径（PKCS#8，即 `keys generate` 生成的格式）。 |
| `-o, --output <path>` | 否 | 将 `<bundlePath>` 的 `.zip` 换成 `.signed.zip` | 签名包输出路径；`.sig` 文件放在旁边。 |
| `-h, --help` | — | — | 打印帮助并退出。 |

## 示例

### 使用默认位置中的私钥

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

命令写入：

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip`：输入包的逐字节副本；
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig`：JSON 签名附属文件。

### 自定义输出路径

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

写入 `./releases/bundle-v1.2.0.zip` 和 `./releases/bundle-v1.2.0.sig`。

### 在 CI 中签名

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## 签名附属文件内容

`.sig` 是位于签名 ZIP 旁边的普通 JSON：

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

签名对 ZIP 原始字节执行 RSA-SHA256，再编码为 base64。附属文件还记录 ZIP 校验和，CLI 据此在上传前拒绝过期或不匹配的签名。设备**不读取** `.sig`：它从更新检测响应取得签名，并用宿主应用提供的可信公钥验证下载的 ZIP。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | 包路径错误或尚未创建。 | 先运行 `bundle create`，使用成功输出中的准确路径。 |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | `--key` 文件不存在。 | 先运行 `keys generate`，或修正路径。 |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | `--key` 不是 PEM，可能文件错误、二进制密钥或 PKCS#1/PKCS#8 不匹配。 | 使用 `keys generate` 产生的 PKCS#8 PEM 私钥。 |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | 私钥文件被截断或损坏。 | 重新导出密钥，或从密钥存储恢复。 |
| `Failed to sign bundle: <other>` | 操作系统错误，例如权限不足或磁盘已满。 | 查看底层错误消息，修复权限或释放空间。 |

上述错误的退出码为 `1`，成功为 `0`。

## 成功时的输出

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI picks up the sibling .sig and uploads its signature value.
```

## 重要：将签名放入构建元数据

运行 `native-update deploy` 时，让 `.sig` 与签名 ZIP 位于同一目录；CLI 会自动读取，也接受明确的 `--signature` 路径。托管上传会把签名值保存到构建记录，再通过更新检测元数据返回。自定义后端也必须这样做，无需单独提供 `.sig` 文件。[`backend create`](./backend-create.md) 生成的服务器会自行签署每次上传，并在检测响应中返回签名。

如果强制签名验证，而更新元数据缺少有效签名，设备会拒绝更新包。

## 建议流程

签名后，使用匹配的**公钥**执行 [`bundle verify`](./bundle-verify.md)，在 CI 中提前发现公私钥不匹配：

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## 说明与限制

- **算法固定。**v5.x 仅支持 `RSA-SHA256`。支持 RSA 2048 和 4096 位密钥；CLI、后端、Web、Android 和 iOS 验证器都会拒绝 EC 密钥。
- **更新包内容不变。**签名 ZIP 是输入文件的逐字节副本；若未传 `--output` 且名称相同，也可能是输入文件本身。新产物只有签名。
- **可复现性。**同一密钥对同一更新包签名两次会得到同一结果，因为 Node `crypto` 的 RSA-SHA256 签名是确定性的。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
