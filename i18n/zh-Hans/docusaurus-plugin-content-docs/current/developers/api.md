---
title: 公共管理 API
sidebar_label: API
description: Native Update 公共管理 API 的地址、认证、限制，以及后端按路由生成的 OpenAPI 3.1 文档。
topics: [developers, api, openapi]
keywords: [native-update openapi, native-update rest api, api/public/v1, ota upload api, rollout api]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 公共管理 API

**`https://nativeupdatebe.aoneahsan.com/api/public/v1` 下的 API 可管理您自己应用在控制台中的操作：**创建和编辑应用、上传更新包、发布和提升版本、调整分批比例、建立及限制应用密钥、管理签名密钥，以及备份密钥库。每次调用都要发送[访问令牌](/developers/access-tokens)：

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

完整指南在公共 API 章节，这里不重复：

- [概览](/public-api/overview)：作用范围、响应与错误格式、速率限制。
- [端点](/public-api/endpoints)：每条路由及对应 `curl` 示例。
- [排队任务](/public-api/async-jobs)：上传为何返回 `202`，以及如何跟踪任务。

## OpenAPI 文档 {#openapi}

后端根据自己的路由列表生成 OpenAPI 3.1 文档。契约测试会在路由与文档不一致时使后端构建失败。文档公开，不需要令牌：

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)：可交给客户端代码生成器、Postman 或 AI 编码助手。
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)：相同操作的 Markdown 版本，适合阅读或放入提示词。

每项删除操作都注明所需的主动授权权限。脚本在调用前即可判断是否会收到 `403 TOKEN_PERMISSION_DENIED`。

## 限制 {#limits}

- **每分钟：**各端点 120 次请求，每小时最多上传 30 次。超出时返回 `429` 和 `Retry-After`。
- **每天：**按账户和方案计算 API 请求次数，UTC 00:00 重置。开发者区域显示当天用量；达到上限后返回 `429`，直到重置。

## 错误 {#errors}

所有操作使用同一种错误格式。脚本读取 `code`；向使用者显示 `message`，因为其中说明下一步。

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

公共 API 刻意不发送 CORS 响应头。浏览器不能直接调用它：访问令牌一旦进入浏览器，就已暴露给客户端。
