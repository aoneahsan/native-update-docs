---
sidebar_position: 7
title: server start — 运行本地开发更新服务器
description: native-update server start 运行本地 Express 服务，用于检查生成的更新包元数据和文件；它不实现 v5 设备更新检测契约。
keywords: [native-update server start, 本地 ota 开发服务器, capacitor 更新测试服务器, native-update express 开发]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `server start` — 运行本地开发更新服务器

**`native-update server start` 会运行一个小型 Express 服务器，用于检查生成的更新包及其元数据。**`/api/latest` 和 `/bundles/<filename>` 是 CLI 检查端点。v5 SDK 调用的是 `/v1/updates/check`，需要应用 API 密钥，并对原生下载强制要求 HTTPS，因此不能把此服务器设为设备更新流程的 `serverUrl`。

这是一个**开发工具**，没有认证、限流、持久化或灰度发布逻辑。除本地检查外，请使用托管服务或真正的生产服务器。

## 用法

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## 选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `-p, --port <port>` | `3000` | 监听端口，请避免与其他服务冲突。 |
| `-d, --dir <dir>` | `./update-bundles` | 保存更新包 ZIP 及 JSON 元数据的目录；`bundle create` 默认写入这里。 |
| `--cors` | `true` | 启用宽松 CORS（`Access-Control-Allow-Origin: *`）。默认已启用；传入 `--no-cors` 可关闭。 |
| `-h, --help` | — | 打印帮助并退出。 |

## 示例

### 默认端口和目录

```bash
npx native-update server start
```

命令会显示：

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### 指定端口和更新包目录

```bash
npx native-update server start --port 8765 --dir ./releases
```

### 检查本地更新包

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## 端点

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | 返回指定渠道最新更新包的元数据。`channel` 默认为 `production`。响应会增加指向同一主机 `/bundles/<filename>` 的 `downloadUrl`。该渠道没有更新包时返回 **404**。 |
| `GET` | `/api/bundles` | 返回 `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`，即目录中 `.zip` 文件的列表。 |
| `GET` | `/bundles/<filename>` | 使用 `express.static` 提供原始 ZIP 下载；没有签名检查或认证。 |
| `GET` | `/health` | 返回 `{ "status": "ok", "server": "native-update-dev" }`。 |

### `/api/latest` 的响应结构

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

该结构与 `bundle create` 生成的 JSON 元数据文件一致。`downloadUrl` 在请求时添加。

## 设备更新测试

请使用托管服务，或实现 [v5 API 契约](/backend/api-contract)、提供 HTTPS 和签名更新包元数据的自托管服务器。本地检查服务器不符合该契约。移动设备也无法通过自己的 `localhost` 地址访问您的开发机器。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | 端口 3000 已占用。 | 使用 `--port <free port>` 或停止冲突服务。 |
| `Error: ENOENT, no such file or directory '<dir>'`（首次请求时） | `--dir` 不存在。 | 先运行 `bundle create`，或指向实际输出目录。 |
| `404 {"error":"No bundles found"}`（客户端响应） | `--dir` 中没有指定渠道的元数据 JSON。 | 使用与 SDK 配置一致的 `--channel <channel>` 创建包。 |

## 开发服务器不会做什么

- **不验证签名。**目录中有什么 ZIP 就提供什么；它也不提供设备更新所需的 v5 签名检测响应。
- **不提供认证。**网络中任何人都可能访问 `http://<your-ip>:3000`；不要将其暴露到可信局域网之外。
- **不限流。**很容易被请求淹没。
- **不支持灰度发布。**始终提供渠道中最新的包。分阶段发布请使用托管服务。
- **不提供分析。**如需下载统计，请对真实后端使用 [`monitor`](./monitor)。
- **不提供 HTTPS。**只有普通 HTTP；单加 TLS 代理也无法补上缺失的 v5 更新检测端点。
- **不提供磁盘文件之外的持久化。**重启不会清除文件；删除更新包目录则会删除全部内容。

## 停止服务器

按 `Ctrl+C`。Express 会正常处理 `SIGINT`。与 `monitor` 不同，CLI 不会为该命令安装自定义信号处理器。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
