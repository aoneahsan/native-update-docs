---
sidebar_position: 3
title: 设置白标部署
description: 从付款到客户首次发布的步骤：许可邮件、域名与 DNS、品牌配置、部署和许可文件。
keywords: [white label setup, native update deployment, custom domain ota server, white label onboarding]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# 设置白标部署

1. **在价格页面付款。** 按准确金额通过 Wise 银行转账，并把转账参考号发给我们。确认到账后，您会收到包含许可密钥和证书的邮件。感谢页面显示订单进度；邮件是正式记录。
2. **确认部署资料。** 我们会与您确认域名、标志、产品名称和颜色。如有 SVG 标志，请发送 SVG 文件。
3. **配置 DNS。** 我们提供控制台域名和更新域名所需的记录。DNS 仍由您管理。
4. **由我们部署。** 部署包含您的许可密钥，并在两个域名上提供[许可文件](./verify.md)。随后我们会交付控制台地址。
5. **客户开始发布。** 客户安装 `native-update`，把 `serverUrl` 设为您的更新域名，然后上传首个已签名更新包。[快速开始](../getting-started/quick-start.md)的步骤不变，只需换成您的服务器。

包含的更新期从付款日开始计算，不从部署上线日计算。
