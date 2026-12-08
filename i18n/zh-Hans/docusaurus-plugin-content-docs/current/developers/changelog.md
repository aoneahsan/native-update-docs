---
title: 开发者功能更新记录
sidebar_label: 更新记录
description: Native Update 公共管理 API、MCP 服务器、Webhook 和两步登录的改动，按时间倒序排列。
topics: [developers, changelog]
keywords: [native-update api changelog, native-update mcp changelog, native-update webhooks changelog]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 开发者功能更新记录

**此处按时间倒序记录开发者功能的变化。** 插件和 SDK 的发布记录见[总更新记录](/changelog)。

## 2026-11-22 {#2026-11-22}

- 恢复代码现在只信任使用它完成的那次登录。它可以进入控制台并执行**换用新手机**；重新显示机密、生成新恢复代码和进入管理区仍需要验证器应用的验证码。
- Webhook 若因意外错误发送失败，会记录失败原因，并按正常计划重试，不再停留在零次尝试。
- MCP 授权被拒绝时，同意页面会标出 OAuth 错误。

## 2026-11-21 {#2026-11-21}

- **MCP 服务器**位于 `https://nativeupdatebe.aoneahsan.com/mcp`，供 Claude、ChatGPT、Claude Code 和 Cursor 使用：OAuth 2.1、PKCE `S256`、动态客户端注册、控制台中的同意页面、九项 Native Update 权限，以及需要您确认的删除操作。参见 [AI 应用](/developers/assistants)。
- **Webhook** 使用 Standard Webhooks 签名，涵盖构建、应用和应用密钥的 12 种事件，支持重试、暂停和交付日志，并检查地址是否指向私有网络。参见 [Webhook](/developers/webhooks)。
- **两步登录**适用于所有账户：验证器应用、10 个恢复代码、可主动选择的 7 天已记住浏览器，同时覆盖控制台和 Nova。参见[两步登录](/developers/two-step-sign-in)。
- **机密重新显示的 10 分钟规则：**令牌、应用密钥或 Webhook 签名密钥，只能在近期登录后重新显示；启用两步登录时还需验证码。参见[访问令牌](/developers/access-tokens#ten-minute-rule)。
- **公共管理 API 的 OpenAPI 3.1 文档**由后端路由生成：[ `openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)。参见 [API](/developers/api)。
- **方案限制**涵盖访问令牌、每天 API 请求次数、Webhook 地址和 AI 连接，并在开发者区域显示。
