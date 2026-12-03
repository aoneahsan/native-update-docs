---
sidebar_position: 8
title: monitor — 查看实时部署统计
description: native-update monitor 每 5 秒轮询后端的 /api/stats 端点，在终端显示版本、渠道、下载量和近期活动。
keywords: [native-update monitor, ota 部署控制台, capacitor 更新统计 cli, native-update 终端控制台]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — 在终端查看实时部署统计

**`native-update monitor` 每 5 秒轮询后端的 `/api/stats` 端点，并在终端显示当前版本、渠道、总下载量、今日下载量、活跃安装数及近期活动。**无需打开浏览器，也能实时观察灰度发布。

命令只读，不会修改后端数据。它发出 HTTP `GET` 请求、向终端输出结果，并在按下 `Ctrl+C` 时正常退出。

## 用法

```bash
npx native-update monitor --server <url> [options]
```

## 选项

| 选项 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `-s, --server <url>` | **是** | — | 后端基础 URL。命令会附加 `/api/stats` 并每 5 秒轮询一次。 |
| `-k, --key <key>` | 否 | — | API 密钥；通过 `Authorization: Bearer <key>` 发送。后端保护 `/api/stats` 时需要。 |
| `-h, --help` | — | — | 打印帮助并退出。 |

## 示例

### 监控本地开发服务器

```bash
npx native-update monitor --server http://localhost:3000
```

注意：`native-update server start` 附带的开发服务器**不**实现 `/api/stats`；`monitor` 面向真实后端。实现该统计契约的生产后端应公开此端点。

### 使用认证监控生产后端

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

只有传入 `--key` 时，命令才发送 `Authorization: Bearer …` 标头。

## 控制台示例

每次成功更新时，终端会清屏并显示类似内容：

```
📊 Update Monitor - 14:35:22
──────────────────────────────────────────────────

Current Version:
  Latest: 1.4.0
  Channel: production

Download Statistics:
  Total Downloads: 12,847
  Downloads Today: 1,203
  Active Installs: 9,512

Recent Activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)

Press Ctrl+C to stop
⠋ Updating...
```

数字、渠道和活动内容取决于后端的 `/api/stats` 响应。

## `/api/stats` 预期响应

CLI 对字段较宽容，所有字段均可选。缺失字段显示为 `N/A` 或 `0`。JSON 结构如下：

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

实现更新契约的生产后端也应实现此统计端点。

## 轮询、重试和失败处理

- **轮询间隔：**5 秒（5000 毫秒），目前不可配置。
- **首次检测立即执行：**服务器正常时，控制台约 1 秒内出现。
- **容错：**连续失败 5 次后放弃。失败信息格式为 `Failed to fetch stats (N/5): <reason>`。
- **停止条件：**连续失败 5 次会打印 `Giving up after 5 consecutive failures.` 并以退出码 `1` 结束。任一次成功响应都会重置计数。
- **信号处理：**收到 `SIGINT`（Ctrl+C）或 `SIGTERM` 时，CLI 会清理进度指示和定时器，再以退出码 `0` 正常结束。

## 常见错误

| 错误 | 原因 | 解决方法 |
|---|---|---|
| `Error: --server URL is required` | 忘记传入 `--server`。 | 传入 `--server https://your-backend.example.com`。 |
| `Failed to fetch stats (N/5): fetch failed` | 网络、DNS、服务器连接或 TLS 握手失败。 | 核对 URL，并从同一机器用 `curl` 检查。 |
| `Failed to fetch stats (N/5): Server returned 401` | 后端要求认证，而 `--key` 缺失或无效。 | 传入 `--key <api-key>`，并核对后端密钥格式。 |
| `Failed to fetch stats (N/5): Server returned 404` | 后端未提供 `/api/stats`。 | 实现该端点，或不要对这个后端使用 `monitor`。 |
| `Failed to fetch stats (N/5): Server returned 500` | 后端发生错误。 | 查看后端日志。 |
| `Giving up after 5 consecutive failures.` | 连续失败 5 次，没有任何成功响应。 | 修复根本问题后重新运行 `monitor`。 |

## 说明与限制

- **轮询而非流式订阅。**CLI 每 5 秒请求一次，不订阅 Webhook 或 SSE；统计数据最多落后 5 秒。
- **只请求一个端点。**CLI 只获取 `/api/stats`，没有覆盖路径的选项。
- **没有筛选功能。**如需单独查看某个渠道，后端必须实现筛选；当前 CLI 没有 `--channel` 选项。
- **没有色觉辅助模式。**控制台使用 `chalk` 的默认配色；设置 `NO_COLOR=1` 可完全关闭颜色。
- **没有无界面模式。**每次更新都会调用 `console.clear()`，适合交互终端，不便于日志聚合。若要收集日志，可使用外部工具直接请求 `/api/stats`。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
