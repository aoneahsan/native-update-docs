---
sidebar_position: 1
title: CLI 概览
description: native-update CLI 随 npm 软件包提供，可初始化项目、生成密钥、创建并签署更新包、验证签名、部署版本、读取后端统计，以及生成自托管更新服务器。
keywords: [native-update cli, capacitor cli, ota 更新包 cli, native-update 命令, 更新包签名 cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI 概览

**`native-update` CLI 是随插件 npm 软件包提供的 Node.js 命令行工具。它可以生成配置和签名密钥、打包 Web 产物、签署并验证更新包、向托管后端部署版本、在本地提供更新包以供检查、读取后端的部署统计，以及生成自托管更新服务器。**SDK 在设备上运行；CLI 在您的机器和 CI 中运行。

无需全局安装。CLI 通过 `native-update` 软件包的 `bin` 暴露，因此项目 `package.json` 中加入依赖后，即可运行 `npx native-update <command>`。

## 何时使用 CLI

| 您想做的事 | 命令 | 说明 |
|---|---|---|
| 通过提示生成 `native-update.config.js` | [`init`](./init.md) | 交互式询问应用 ID、服务器 URL、应用 API 密钥和渠道 |
| 生成供更新包签名的 RSA 密钥对 | [`keys generate`](./keys-generate.md) | 写入带时间戳的 `private-*.pem` 和 `public-*.pem` |
| 将 `./dist` 或 `./www` 打包为 ZIP 和元数据 JSON | [`bundle create`](./bundle-create.md) | 包含 SHA-256、版本、渠道和额外元数据 |
| 使用私钥签署更新包 | [`bundle sign`](./bundle-sign.md) | RSA-SHA256，生成 `.sig` JSON 附属文件 |
| 使用公钥验证签名 | [`bundle verify`](./bundle-verify.md) | 签名无效时退出码为 1，适合 CI |
| 将签名包上传并发布到托管后端 | [`deploy`](./deploy.md) | 支持灰度比例和等待处理完成 |
| 运行提供本地更新包的小型 Express 服务器 | [`server start`](./server-start.md) | 仅供检查文件和元数据，不是 v5 设备更新后端 |
| 一次性读取实现 `/api/stats` 的后端统计 | [`monitor`](./monitor.md) | 读取一次后退出 |
| 为您自己的 HTTPS 主机生成自托管的 Express 更新服务器 | [`backend create`](./backend-create.md) | 一个应用、一个设备密钥，更新包存于磁盘 |

## 安装 CLI

CLI 包含在 `native-update` npm 软件包中，可以：

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` 会打印已安装的软件包版本。

## 全局帮助

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

CLI 也接受 `-V` 或 `--version`，用于打印当前软件包版本。

## 快速发布流程

真实项目中最常用的四个命令按以下顺序执行：

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

第 2 步后，使用 [`npx native-update deploy`](./deploy.md) 发布到托管后端，或按自有后端的流程上传签名 ZIP 与 `.sig`。发布之后由设备端 SDK 接手。

## 退出码

所有 CLI 命令遵循相同退出码，可用于 shell 脚本和 CI：

| 退出码 | 含义 |
|---|---|
| `0` | 成功。 |
| `1` | 已处理的错误，例如参数无效、文件缺失、JSON 解析失败、签名不匹配或服务器不可达。CLI 退出前会向 `stderr` 输出红色错误信息。 |

正式运行路径不会把未处理异常直接打印为堆栈；错误会被捕获并转换为可读消息，再以 `process.exit(1)` 结束。如果看到 Node 堆栈信息，说明出现了值得报告的缺陷。

## 输出约定

- **状态行**用彩色表情前缀区分：`🔨` 创建、`🔏` 签名、`🔍` 验证、`🔑` 密钥、`🚀` 服务器或初始化、`📊` 监控。
- **成功**以绿色 `✅` 行结束，通常附有「后续步骤」。
- **失败**以写向 `stderr` 的红色 `❌` 行结束；`<cmd> 2>error.log` 只会捕获错误输出。
- **持续运行的命令**：`server start` 会打印标题并持续运行，直到您按 `Ctrl+C` 停止。`monitor` 读取一次后即退出。

## 默认文件位置

| 产物 | 默认位置 | 覆盖选项 |
|---|---|---|
| 生成的配置 | `./native-update.config.js` | 不可配置 |
| 集成示例 | `./native-update-example.js`（仅使用 `--example` 时） | 不可配置 |
| 签名密钥（`private-<ts>.pem`、`public-<ts>.pem`） | `./keys/` | `keys generate --output <dir>` |
| 更新包 ZIP 与元数据 JSON | `./update-bundles/` | `bundle create --output <dir>` |
| 签名包副本与 `.sig` | 与输入包相邻 | `bundle sign --output <path>` |
| 自托管更新服务器 | `./native-update-backend/` | `backend create express --output <dir>` |

这些文件都可以重命名或移动。设备端 SDK 不关心构建机器上的原始路径，只关心提供更新包的 URL。

## CLI 不会做什么

- **`deploy` 会上传到托管后端。**它接收更新包和可选签名，然后创建发布。`bundle create`、`sign` 和 `verify` 则只在本地运行。
- **不会调用设备端 SDK。**`NativeUpdate.checkForUpdate()` 等方法只在真实设备或浏览器中运行；CLI 运行于 Node。
- **不会修改 `AndroidManifest.xml` 或 `Info.plist`。**平台设置见[平台指南](/platforms/android)；`init` 只写入 JavaScript 配置。
- **`backend create` 不会构建多应用服务。**它生成的服务器在一个进程中，用一个设备密钥为一个应用响应更新检测；账户、灰度比例和增量补丁属于托管服务。详见 [`backend create`](./backend-create.md) 页面。

## 常见问题

### 必须全局安装 CLI 吗？

不需要。项目依赖中已有 `native-update` 时，`npx native-update` 会从 `node_modules` 找到 CLI。全局安装没有功能优势，还可能造成项目间版本不一致。

### 可以并行运行两个命令吗？

只读命令（`bundle verify`、`monitor`）可以。不要同时运行向同一目录写入的命令（`bundle create`、`keys generate`）；它们按时间戳命名文件，毫秒级时间相同可能发生冲突。

### CLI 会自行联网吗？

CLI 没有遥测、分析或自动更新检测。只有您明确运行的命令才发出网络请求：`deploy` 上传到配置的托管 API；`monitor --server <url>` 只读取一次指定的 URL。`bundle create` 不联网。

### 需要哪个 Node 版本？

Node 24.16 或更新版本，与插件的 `engines.node` 一致。CLI 使用 ESM 和 `fetch`。

### 源码在哪里？

CLI 位于 [`native-update` 仓库](https://www.npmjs.com/package/native-update)的 `cli/` 目录。每个命令对应一个 `cli/commands/*.js` 文件，由 `cli/index.js` 中基于 `commander` 的入口分发。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
