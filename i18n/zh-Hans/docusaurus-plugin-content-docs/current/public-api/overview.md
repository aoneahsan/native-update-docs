---
sidebar_position: 1
title: 公共 API 概览
description: 使用个人访问令牌通过 HTTP 管理应用、构建和发布；可从 CI、脚本或 AI 代理执行与控制台相同的操作。
keywords: [native-update 公共 api, 访问令牌, ota 部署 api, ci 部署 capacitor, native update rest api]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# 公共管理 API

控制台的操作也有对应的 HTTP API：创建和配置应用、签发与轮换 API 密钥、管理签名密钥、上传并发布更新包、跨渠道推广、调整灰度比例，以及备份密钥库。您可以通过 CI、脚本或 AI 代理管理应用的整个生命周期。

**基础 URL：**`https://nativeupdatebe.aoneahsan.com/api/public/v1`

## 访问令牌与应用 API 密钥

平台有两种不同的令牌，分别用于认证不同操作，不能互换。

| | 应用 API 密钥 | 访问令牌 |
|---|---|---|
| 格式 | `nu_app_…` | `nu_pat_…` |
| 所属范围 | 一个应用 | 您本人 |
| 使用方 | 应用中的插件 | 您、CI、脚本或代理 |
| 接口 | `/api/v1/updates/check` | `/api/public/v1/*` |
| 能否限制客户端 | 可以；可按[源站、包名和应用标识符限制](/backend/api-contract) | 不可以 |
| 能否随应用或浏览器发布 | 限制后可以 | **绝不可以** |

访问令牌没有源站限制，持有者可以管理令牌权限范围内的应用。请将其保存在 CI 密钥或服务器环境变量中，不要提交到仓库，也不要从浏览器发送。

:::warning 公共管理接口有意不发送 CORS 标头
浏览器不能跨源调用 `/api/public/v1`。这是设计目标：访问令牌一旦进入浏览器，就已经泄露。请从服务器、CLI 或 CI 调用此 API。
:::

## 创建令牌

1. 在控制台打开**开发者**区域的**访问令牌**，然后选择**新建令牌**。
2. 根据其存放位置命名，例如 `GitHub Actions — mobile app`。
3. **确定可访问范围。**勾选它可以管理的具体应用，或启用**所有应用**，覆盖您现在及未来拥有的全部应用。限定范围的令牌无法访问列表外的应用。
4. 除非确实需要，否则不要启用构建、应用和密钥的**删除**权限。其他操作——读取、上传、发布、推广、灰度调整、签发密钥、轮换签名密钥、备份密钥库——默认允许。

登录后的 10 分钟内，可以在该页面重新显示令牌；启用两步验证时还需输入验证器应用中的验证码，详见[10 分钟规则](/developers/access-tokens#ten-minute-rule)。选择**轮换**会签发新密钥，并立即停用旧密钥。可恢复存储上线前创建的令牌没有可再次显示的副本；请轮换并保存新密钥。

:::note 此 API 始终不能管理访问令牌本身
访问令牌的创建、轮换和删除只能在控制台完成；公共管理接口没有令牌管理端点。泄露的令牌不能签发另一个令牌，也不能扩大自身访问范围。
:::

## 作用范围

令牌只能访问您勾选的应用；创建时启用**所有应用**的令牌则可访问您拥有的全部应用，包括后来创建的应用。`GET /token` 通过 `all_apps: true | false` 报告这一设置。

限定范围之外的任何资源——别人的应用、您未勾选的应用，或根本不存在的 ID——都返回 **404**，而非 403。这样做是为了避免通过 403 暴露资源是否存在，防止接口被用于探查他人的应用。因此，您确信存在的应用 ID 返回 404 时，应先检查令牌范围：

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

如果使用限定范围的令牌创建应用，新应用会**自动加入**该令牌的范围，创建者无需再到控制台授予访问。

## 权限

每个有效令牌都默认可以**管理**：读取应用、构建、密钥和签名密钥；创建和编辑应用；签发、轮换和限制 API 密钥；创建和轮换签名密钥；上传、发布、推广及灰度发布构建；上传和下载密钥库备份。这些权限无需逐项授予。

三项**删除**权限单独控制，默认关闭。这样 CI 令牌即使泄露，攻击者可以发布版本，但不能清空历史记录或删除应用：

| 权限 | 受保护操作 |
|---|---|
| `builds.delete` | `DELETE …/builds/{build}` |
| `apps.delete` | `DELETE …/apps/{app}`；会连带删除其构建和密钥 |
| `keys.delete` | `DELETE …/api-keys/{key}` |

没有对应权限时调用这些操作，会收到 `403 TOKEN_PERMISSION_DENIED`；`details.required_permission` 会指出所缺的权限。

## 响应结构

成功响应使用 `data` 外层结构。列表另含 Laravel 的 `meta` 和 `links`：

```json
{ "data": [ { "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 } }
```

列表默认每页 20 项；`?per_page=` 最多接受 50。

错误统一使用以下结构：

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

脚本应读取 `code`；向用户显示 `message`，其中会解释如何处理。

## 限流

| 范围 | 限额 |
|---|---|
| 每个端点 | 每分钟 120 次请求 |
| 上传 | 每小时 30 次 |

超过任一限制会返回 **429**，并附带 `Retry-After` 标头。

## 继续阅读

- [端点](/public-api/endpoints)：所有路由及 curl 示例。
- [队列作业](/public-api/async-jobs)：为何上传返回 202，以及如何得知作业结束。
- [OpenAPI 规范](https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json)：机器可读版本；后端也在 [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) 提供从自身路由生成的文档。
- [开发者](/developers)：访问令牌、MCP AI 应用、Webhook 和两步验证。
- [AI 集成指南](/ai-integration)：面向编程代理的精简参考。
