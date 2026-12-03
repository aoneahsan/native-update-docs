---
sidebar_position: 4
title: bundle create — 将 Web 构建打包为 OTA 更新包
description: native-update bundle create 将已构建的 Web 目录压缩为带版本的 ZIP，并生成包含 SHA-256 校验和、渠道和发布说明的 JSON 元数据。
keywords: [native-update bundle create, ota 更新包 zip, capacitor 实时更新包, native-update sha256, ota 更新包元数据]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — 将 Web 构建打包为 OTA 更新包

**`native-update bundle create <webDir>` 会把已构建的 Web 目录（例如 `./dist` 或 `./www`）压缩为带版本号的 `.zip`，并在旁边写入包含 SHA-256 校验和的 `.json` 元数据文件。**每次发布都从构建、打包、签名开始，然后上传。

命令只处理本地文件，**不发出网络请求**。上传方式取决于后端，例如控制台、S3、Drive 或 CI 流水线。

## 用法

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

## 参数

| 参数 | 必填 | 说明 |
|---|---|---|
| `<webDir>` | 是 | 已构建 Web 目录的路径。目录必须存在并包含 `index.html`，不能直接指向项目根目录。 |

## 选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | ZIP 和 JSON 的输出目录；不存在时创建。 |
| `-v, --version <version>` | 读取最近的 `package.json` 中的 `version`；否则使用 `YYYY.MM.DD` 格式的当天日期。 | 更新包版本，写入元数据。建议使用 SemVer。 |
| `-c, --channel <channel>` | `production` | 发布渠道，常见值有 `production`、`staging`、`beta` 和 `canary`。 |
| `-m, --metadata <json>` | `{}` | JSON 字符串形式的额外元数据，与 `version`、`channel`、`created`、`platform`、`checksum`、`size`、`filename` 一起写入文件。 |
| `-h, --help` | — | 打印帮助并退出。 |

## 示例

### 打包默认构建目录

```bash
npx native-update bundle create ./www
```

写入 `./update-bundles/bundle-<version>-<epoch>.zip` 和相邻的 `.json`。

### 为预发布版本指定版本和渠道

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### 使用 `--metadata` 附加发布说明

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

传入的字段会合并进更新包元数据。即使您传入保留字段 `version`、`channel`、`created`、`platform`、`checksum`、`size` 或 `filename`，CLI 也会覆盖它们；请只传入自己的字段。

### 在 CI 中从 `package.json` 读取版本

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

不指定 `--version` 时，CLI 会从项目的 `package.json` 读取。找不到版本时（通常很少见），则使用类似 `2026.05.11` 的日期版本。

## 更新包内容

ZIP 将 `<webDir>` 中的所有文件放在归档根目录：`<webDir>/index.html` 对应归档中的 `index.html`。压缩器使用 zlib 等级 9。

相邻的 JSON 元数据文件如下，另含您传给 `--metadata` 的字段：

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` 是 ZIP 文件的 SHA-256 十六进制值。SDK 下载时用它检测篡改，也可据此识别磁盘上已有的同一更新包。

## 安全检查：拒绝打包的目录

如果目录顶层包含以下任何内容，`bundle create` 会拒绝打包，避免把源码或机密发送到设备：

- `node_modules`
- `.git`
- `.env`、`.env.local`、`.env.production`

出现该错误通常是误把项目根目录当成构建产物；请指向 `./dist`、`./www` 或实际构建输出目录。此检查不可关闭。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `<webDir> is not a directory` | 路径不存在或指向文件。 | 指向构建输出目录。 |
| `No index.html found in <webDir>` | 目录顶层没有 `index.html`。 | 确认打包器把它输出到根目录，而非子目录。 |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | 指向了项目根目录而非构建产物。 | 使用 `./dist` 或 `./www`，不要使用 `.`。 |
| `Invalid JSON in --metadata: <reason>` | `--metadata` 不是有效 JSON。 | 字段和字符串使用双引号，必要时转义 shell 中的引号。 |
| `Failed to create bundle: EACCES …` | 输出目录或 Web 目录权限不足。 | 修复权限或选择可写的 `--output`。 |

上述错误的退出码为 `1`；成功为 `0`。

## 成功时的输出

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## 其他说明

- **流式 SHA-256。**校验和通过 Node 的 `crypto.createHash` 流式读取 ZIP 计算；即使更新包超过 100 MB，也不会整体载入内存。
- **更新包 ID 格式。**`bundle-<version>-<epoch_ms>`；毫秒时间戳让短时间内重复打包同一版本也能得到不同名称。
- **构建可复现性。**对同一源码目录两次运行 `bundle create` 会得到**不同**的校验和，因为内嵌 `created` 时间戳和 `archiver` 排序可能变化。创建后应将每个包视为不可修改的产物。
- **不自动去重。**CLI 不检查该版本是否已经发布。后端应拒绝重复的版本与渠道组合；托管服务会这样做。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
