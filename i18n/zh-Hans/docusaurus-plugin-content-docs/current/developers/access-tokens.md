---
title: 访问令牌与应用密钥
sidebar_label: 访问令牌
description: Native Update 的两种凭证：nu_app_ 密钥随应用发布，只能检查更新；nu_pat_ 令牌用于从服务器或 CI 管理您拥有的应用。
topics: [developers, api, access tokens, app keys, security]
keywords: [nu_pat_ token, nu_app_ key, native-update access token, native-update api key, ci token capacitor ota]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 访问令牌与应用密钥

**Native Update 有两种凭证，不能互相替代。** 应用密钥（`nu_app_…`）属于单个应用，随应用发布，供插件检查更新。访问令牌（`nu_pat_…`）属于您，用于从 CI、脚本或服务器通过[公共管理 API](/developers/api)管理应用。

| 项目 | 应用密钥 | 访问令牌 |
|---|---|---|
| 格式 | `nu_app_…` | `nu_pat_…` |
| 归属 | 一个应用 | 您的账户 |
| 使用方 | 应用内的插件 | CI、脚本、您的服务器 |
| 调用范围 | `/api/v1/updates/check` 及其他设备路由 | `/api/public/v1/*` |
| 能否限制客户端 | 可以：[Web 来源、Android 包名和签名证书、iOS bundle ID](/how-to/restrict-api-keys) | 不能 |
| 能否放入应用或浏览器 | 限制后可以 | 绝不能 |

## 创建访问令牌 {#make}

1. 在控制台的开发者区域打开**访问令牌**，选择**新建令牌**。
2. 用存放位置命名，例如 `GitHub Actions — checkout app`。
3. 选择访问范围：勾选可管理的应用，或启用**所有应用**，覆盖现在和以后由您拥有的应用。
4. 除非该任务确实需要删除，否则不要开启删除权限。参见[删除权限](#delete-permissions)。
5. 将令牌复制到 CI 的机密存储。我们会发邮件通知您已创建令牌。

创建令牌会在屏幕显示机密，所以需要在最近 10 分钟内登录；启用[两步登录](/developers/two-step-sign-in)后，还要在此次登录中输入验证器应用的验证码。

## 令牌能访问什么？ {#reach}

令牌只能访问**您拥有**的应用。通过团队参与的应用不在范围内；应由所有者为它们创建令牌。范围外对象返回 `404`，而非 `403`，避免 API 泄露其他人的应用是否存在。脚本可用 `GET /token` 查询令牌的确切范围：

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

所有令牌都可以读取、创建和编辑应用，上传、发布、提升和分批交付构建，创建、轮换和限制应用密钥，管理签名密钥并备份密钥库。创建、轮换或删除访问令牌只能在控制台进行；令牌不能再创建令牌。

## 删除权限 {#delete-permissions}

以下三项权限默认关闭。CI 令牌即使泄露，也不能在未授权时删除发布记录：

| 权限 | 允许的操作 |
|---|---|
| `builds.delete` | `DELETE /apps/{app}/builds/{build}` |
| `apps.delete` | `DELETE /apps/{app}`，包括其构建和密钥 |
| `keys.delete` | `DELETE /apps/{app}/api-keys/{key}` |

没有对应权限时，删除操作返回 `403`，错误代码为 `TOKEN_PERMISSION_DENIED`；`details.required_permission` 会指出需要勾选哪一项。

## 再次显示机密：10 分钟规则 {#ten-minute-rule}

控制台可重新显示令牌或应用密钥，因此丢失副本不一定要轮换。只有同时满足以下条件才会显示：

- 您在**最近 10 分钟内**通过 Google 登录；
- 若启用了两步登录，您在此次登录中输入了验证器应用的**验证码**。

已记住浏览器不等于输入验证码，恢复代码也不够。恢复代码可以让您进入控制台，但再次显示机密仍需验证器应用的验证码。超过 10 分钟后，控制台会要求重新登录，并在完成后返回原页面。

创建或轮换令牌、添加 Webhook 地址也会显示新机密，因此遵循同样规则。可恢复存储启用前创建的令牌没有可重新显示的副本；请轮换并保存新令牌。

## 轮换、撤销或删除 {#rotate}

- **轮换：**发放新机密，旧机密立即失效。
- **撤销：**立即停用令牌，保留记录供您查看。
- **删除：**移除令牌。撤销或删除都会释放方案中的令牌名额。

在控制台或通过 `POST /apps/{app}/api-keys/{key}/rotate` 轮换应用密钥时，响应会返回新密钥，旧密钥立即失效。撤销应用密钥也会立即停止更新检查：携带旧密钥的请求得到 `401`。若要无中断地更换已发布应用使用的密钥，先创建第二个密钥，在商店版本中更新应用，再撤销第一个。
