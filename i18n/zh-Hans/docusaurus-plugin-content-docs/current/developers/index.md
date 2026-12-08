---
title: 面向开发者的 Native Update
sidebar_label: 概览
description: 使用访问令牌和 API、Claude 或 ChatGPT 等 AI 应用，或发往您服务器的 Webhook，在控制台之外管理应用、发布和分批交付。
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [native-update api, native-update mcp, native-update webhooks, ota rollout automation, capacitor ota ci]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 面向开发者的 Native Update

**控制台中的发布操作也可以从脚本或 AI 应用执行，事件发生时还可以立即通知您自己的服务器。** 您可以从 CI 上传更新包、向 Claude 查询 4.2.1 的分批进度，或在构建检查失败时通知团队。三种入口都在控制台的**开发者区域**：**访问令牌**、**AI 连接**和 **Webhook**。

每种入口只能访问您自己账户拥有的应用。通过团队参与的应用不在其中；应由应用所有者设置这些入口。

## 三种入口 {#three-ways-in}

| 您要做什么 | 使用 | 阅读 |
|---|---|---|
| 从 CI 或脚本上传、发布、提升版本或分批交付 | 访问令牌（`nu_pat_…`）和公共管理 API | [访问令牌](/developers/access-tokens)、[API](/developers/api) |
| 查询发布状态，或通过 AI 应用调整分批比例 | 通过 MCP 建立 AI 连接，并勾选所需权限 | [AI 应用](/developers/assistants) |
| 在您的服务器接收上传、分批比例或密钥变更 | 带签名密钥的 Webhook 地址 | [Webhook](/developers/webhooks) |

## 三种入口如何受到保护？ {#guards}

- **近期登录后才能重新显示机密。** 令牌、应用密钥或 Webhook 签名密钥，仅在最近 10 分钟内完成 Google 登录后才能再次显示。启用两步登录时，还须在此次登录中输入验证器应用的验证码。[两步登录](/developers/two-step-sign-in)说明这两项要求。
- **删除权限需要主动开启。** 未勾选删除权限的访问令牌不能删除对象。AI 应用只能提出删除请求；您须在 Native Update 中确认。
- **方案限制分别计算。** 开发者区域显示访问令牌数量、每天 API 请求次数（UTC 00:00 重置）、Webhook 地址数量和 AI 连接数量。各方案限制见[价格页面](https://nativeupdate.aoneahsan.com/pricing/)。

## 机器可读资料 {#machine-readable}

- 后端根据自身路由生成的 OpenAPI 3.1 文档：[ `openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)及 Markdown 版本[ `openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)。
- MCP 发现地址：[ `/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp)和[ `/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server)。
- 改动及日期：[开发者更新记录](/developers/changelog)。
