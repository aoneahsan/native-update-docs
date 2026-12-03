---
sidebar_position: 5
title: 验证白标许可
description: 每个白标部署在固定地址提供许可文件。任何人都可以通过密钥或域名查询，验证由我们的许可服务执行。
keywords: [verify native update license, white label license file, well-known license json, license key check]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# 验证白标许可

将许可密钥或域名填入[验证页面](https://nativeupdate.aoneahsan.com/verify-license)。验证由我们的许可服务完成。

## 许可文件

每个白标部署在其每个域名下提供两个文件：

- `/.well-known/nativeupdate-white-label-license.json`
- `/.well-known/nativeupdate-white-label-license.pdf`，公开证书

JSON 文件包含许可信息，便于按域名查询：

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Your company",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

我们部署时会加入这两个文件，您无需自行创建。

## 验证结果

| 按密钥查询 | 含义 |
|---|---|
| 有效许可 | 密钥对应正在使用的许可 |
| 已签发，正在设置 | 已付款，部署仍在准备 |
| 已撤销 | 许可不再覆盖任何域名 |
| 未找到该密钥 | 对照许可邮件检查密钥 |

| 按域名查询 | 含义 |
|---|---|
| 已获许可的域名 | 域名提供有效许可文件 |
| 许可属于其他域名 | 文件所载许可不覆盖当前域名 |
| 无许可文件 | 固定地址没有文件 |
| 域名无响应 | 未能及时通过 HTTPS 响应 |

查询只显示公开信息：密钥、客户名称、覆盖的域名、许可范围和日期，不显示邮箱地址或价格。

## 部署内部的检查

部署在启动和重新进入前台时检查自己的密钥，不使用定时轮询。如果许可被撤销或不覆盖当前域名，控制台显示“This license is not active”并附验证页面链接；数据不会删除。若许可服务暂时无法访问，部署继续运行，并在下次启动时重试。
