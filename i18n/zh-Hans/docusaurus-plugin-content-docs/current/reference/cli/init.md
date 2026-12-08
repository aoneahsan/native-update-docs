---
sidebar_position: 2
title: init — 生成 native-update 配置
description: native-update init 通过交互式提示收集应用 ID、服务器 URL、应用 API 密钥和默认渠道，生成 native-update.config.js；可选的 --example 会写入集成示例。
keywords: [native-update init, capacitor ota 配置, native-update.config.js, native-update 设置]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — 生成 native-update 配置

**`native-update init` 是交互式初始化命令。它询问四个配置项，写入 `native-update.config.js`；加上 `--example` 还会在旁边生成可导入的集成示例。**每个项目安装插件后运行一次即可。

## 用法

```bash
npx native-update init [options]
```

## 选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `--example` | `false` | 同时创建 `native-update-example.js`，展示检测、下载和暂存流程。 |
| `--backend <type>` | `custom` | 只影响末尾的「后续步骤」列表。`express` 会加入一步：运行 `backend create express`；`custom` 不加入任何步骤。`firebase` 和 `vercel` 会显示通知，说明这些模板已在 5.0.4 中停用。 |
| `-h, --help` | — | 打印帮助并退出。 |

## 交互式提示

命令始终询问以下四个值，目前没有非交互模式。加上 `--example` 可同时写入入门集成文件。

| 提示 | 类型 | 验证及默认值 | 说明 |
|---|---|---|---|
| **应用 ID** | 文本 | 必填、非空 | 使用控制台中托管应用的 `app_id` UUID，例如 `550e8400-e29b-41d4-a716-446655440000`。写入 `config.appId`。CLI 只检查非空；ID 错误会在应用检测更新时暴露。 |
| **更新服务器 URL** | 文本 | 默认 `https://nativeupdatebe.aoneahsan.com/api` | 写入 `config.serverUrl`。自托管时使用您自己的 HTTPS 后端。 |
| **应用 API 密钥** | 文本 | 必填、非空 | 写入 `config.apiKey`。从控制台复制应用密钥，并将其限制于您的客户端。 |
| **默认更新渠道** | 选择 | `production`、`staging` 或 `development` | 写入 `config.channel`。设备默认检测此渠道。 |

## 示例

### 基本初始化

```bash
npx native-update init
```

回答上述四个问题后，命令会写入 `./native-update.config.js`。如果配置文件已存在，CLI 会在覆盖前询问；若也要生成示例文件，可以同时传入 `--example`。

### 同时生成集成示例

```bash
npx native-update init --example
```

命令会写入 `native-update.config.js` 和 `native-update-example.js`。示例展示规范顺序：初始化 → 确认当前启动 → 检测 → 下载 → 暂存到下次冷启动。

### 面向 Express 后端初始化

```bash
npx native-update init --backend express --example
```

与 `init --example` 相同，只是末尾的提示会建议运行 `npx native-update backend create express`。`--backend` 只改变提示，不会直接生成后端。

## 配置文件示例

成功运行后，`native-update.config.js` 的结构如下；具体值来自您回答的提示：

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

`publicKey` 有意保留为占位值；运行 `keys generate` 后，请填入真正的公钥。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `Initialization cancelled.` | 覆盖现有 `native-update.config.js` 时选择了 `No`。 | 重新运行 `init` 并选择 `Yes`，或先删除旧文件。 |
| `Initialization failed: <message>` | 文件写入失败，例如权限不足、只读挂载或磁盘已满。 | 从可写目录运行，并用 `ls -l` 检查当前目录。 |

## 后续步骤

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

如果传入 `--backend express`，CLI 还会建议运行 `npx native-update backend create express`，它会生成一个可运行的自托管更新服务器。配置方法见 [backend create](./backend-create.md)。

## 说明与限制

- `init` 目前**只支持交互模式**。没有 `--app-id`、`--server-url` 或 `--channel` 选项；自动化流水线应直接写入 `native-update.config.js`，无需模拟交互提示。
- 生成的配置使用 ESM（`export default { … }`）。CommonJS 项目应相应转换导出方式，或将文件放在 `"type": "module"` 软件包中。
- `init` **不会**修改 `AndroidManifest.xml`、`Info.plist` 或 `capacitor.config.ts`。平台设置请参见平台指南。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
