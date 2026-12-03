---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Native Update 3.4.0 发布说明：公共管理 API 覆盖完整应用生命周期，新增 all_apps 令牌范围和 CLI 命令。"
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0 于 2026 年 7 月 23 日发布到 npm。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [3.4.0] - 2026-07-23

### 新增

- **公共管理 API 覆盖完整应用生命周期。** 除构建外，`/api/public/v1` 现在可创建、编辑和删除**应用**；管理应用的 **API 密钥**（列出、创建、轮换、重新显示、限制、撤销、弃用和删除；机密只在创建、轮换或重新显示时出现）；管理**签名密钥**（查看公钥与指纹、创建、轮换；私钥不离开服务器）；保存私有的**密钥库备份**（上传和下载不超过 10 MB 的 `.zip`，以私有可见性存储，只经 API 流式返回，不提供公开 URL）。CI 或自动化客户端现在无需控制台即可从头配置并运行应用。机器可读规范：<https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json>（现为 v1.1.0）；去除 frontmatter 的 Markdown 镜像位于 `/raw/*.md`，由 `/raw/manifest.json` 索引。
- **`all_apps` 令牌范围。** 访问令牌可覆盖**您拥有的全部应用**，包括以后创建的应用，而不必仅使用固定勾选列表。以指定应用范围的令牌创建应用时，新应用会自动加入该令牌的范围。`GET /token` 会返回 `all_apps` 状态。
- **另外两项主动开启的删除权限。** 除 `builds.delete` 外，令牌还可获授 `apps.delete` 和 `keys.delete`，两者默认关闭。缺少对应权限时，删除应用或密钥返回 `403 TOKEN_PERMISSION_DENIED`。访问令牌本身仍**只能在控制台**管理；API 不能创建、轮换或删除访问令牌。
- **构建控制。** 上传和编辑时可设 `mandatory`；`BUILD_NOT_READY` 防止上传任务完成前强制将构建设为 `active`；除百分比外，还可通过 `enabled` 暂停或恢复分批交付，设为 `0` 则停止交付。
- **新增 CLI 命令。** 包括 `apps create|show|update|delete`、`apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`、`apps signing show|create|rotate` 和 `apps keystore upload|info|download|delete`。和 `deploy` 一样，使用 `NATIVE_UPDATE_TOKEN` 认证。

### 后端

- 部署要求：新增应用增删改查、API 密钥管理、签名密钥与密钥库备份的公共 API 控制器和路由；增加密钥库备份与 `all_apps` 令牌标志的迁移；重新运行权限种子数据以加入 `apps.delete` 与 `keys.delete`。423 项 PHPUnit 测试通过。
