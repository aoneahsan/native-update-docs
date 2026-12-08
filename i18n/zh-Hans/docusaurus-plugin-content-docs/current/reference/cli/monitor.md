---
sidebar_position: 8
title: monitor — 一次性读取统计
description: "native-update monitor 读取您自己运行的后端的 /api/stats 路由，一次性显示当前版本、渠道、下载量、活跃安装数和近期活动，然后退出。"
keywords: [native-update monitor, ota 部署统计, capacitor 更新统计 cli, native-update 自托管后端]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — 读取您自己后端的统计

**`native-update monitor` 读取您自己运行的后端的 `/api/stats` 路由，显示当前版本、渠道、总下载量、今日下载量、活跃安装数和近期活动，然后退出。**如需最新数字，请再次运行。

该路由需要由您的后端按下文格式提供。托管服务、`native-update server start` 和 `backend create` 生成的服务器都没有 `/api/stats` 路由；在托管服务中，控制台会显示这些数字，并随着构建和作业的推进自动更新。

命令只读：发出一次 HTTP `GET` 请求，把结果输出到终端，成功时退出码为 `0`，任何失败时为 `1`。

## 用法

```bash
npx native-update monitor --server <url> [options]
```

## 选项

| 选项 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `-s, --server <url>` | **是** | — | 后端基础 URL。命令会在其后追加 `/api/stats`。 |
| `-k, --key <key>` | 否 | — | API 密钥，以 `Authorization: Bearer <key>` 发送。后端保护 `/api/stats` 时需要。 |
| `-h, --help` | — | — | 显示帮助并退出。 |

## 示例

### 本机上的后端

```bash
npx native-update monitor --server http://localhost:3000
```

### 受保护的生产后端

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

仅在传入 `--key` 时才发送 `Authorization: Bearer …` 请求头。

## 输出内容

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

数字、渠道和活动都来自您的后端。近期活动部分只在列表不为空时显示。

## `/api/stats` 响应格式

所有字段都是可选的：缺少版本时显示 `N/A`，缺少渠道时显示 `production`，缺少计数时显示 `0`。

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

## 为什么只读取一次

在 5.0.3 及更早的版本中，`monitor` 每五秒重新请求一次。定时器最多会晚一个完整的间隔，而且每个打开的终端整天都在消耗资源，因此从 5.0.4 起，该命令只读取一次。如果您希望数字随发布实时变化，托管控制台会在服务公布变化的那一刻重新读取。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `Error: --server URL is required` | 忘记传入 `--server`。 | 传入 `--server https://your-backend.example.com`。 |
| `<url> has no /api/stats route.` | 后端返回 404。托管服务、`server start` 和 `backend create` 生成的服务器都没有这个路由。 | 在您的后端提供该路由，或使用托管控制台。 |
| `Could not read the statistics: fetch failed` | 网络错误、DNS 失败、服务器不可达或 TLS 失败。 | 检查 URL；在同一台机器上用 `curl` 访问它。 |
| `Could not read the statistics: the server answered 401` | 后端要求密钥，而 `--key` 缺失或错误。 | 传入 `--key <api-key>`。 |
| `Could not read the statistics: the server answered 500` | 后端出错。 | 查看后端日志。 |

## 说明与限制

- **只有一个路由。**CLI 只读取 `/api/stats`，没有选项可以修改路径。
- **不支持筛选。**如需按渠道统计，您的后端必须接受类似 `/api/stats?channel=staging` 的筛选参数；CLI 没有 `--channel` 选项。
- **颜色。**设置 `NO_COLOR=1` 可输出无颜色的文本。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
