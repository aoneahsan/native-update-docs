---
sidebar_position: 4
title: 更新与续期
description: 白标部署中哪些内容属于更新、包含多长时间的更新，以及续期如何延长服务。
keywords: [white label updates, license renewal, native update renewal, white label maintenance]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# 更新与续期

在您的部署之后发布的每个 Native Update 版本都属于更新：包括新版插件、服务器版本和控制台改动。我们会将其应用到您的部署；您的客户升级 `native-update` 包时取得新版插件。

- **包含的更新期。** 白标许可或源码买断均从付款当天起包含 6 个月更新。
- **续期。** 可续 3、6 或 12 个月，从今天与现有更新期结束日中较晚的一天开始计算。请在[更新页面](https://nativeupdate.aoneahsan.com/white-label/updates)使用许可密钥和签发时的邮箱续期。
- **未续期。** 您的部署继续运行现有版本，不会因此停用。

续期价格在更新页面显示，并从我们的许可服务读取。

## 新版本如何到达您的客户

| 部分 | 由谁更新 | 您的客户要做什么 |
| --- | --- | --- |
| 服务器和控制台 | 由我们更新到您的部署 | 无需操作 |
| 插件 | 您的客户，通过 npm | 升级 `native-update`，然后通过商店发布应用 |
| CLI | 您的客户，随插件一起 | 无需另外操作：它在同一个软件包里 |

插件包含原生代码，因此新版本不能通过实时更新送达。已安装的应用在下一次商店发布之前，会继续使用构建时的插件版本，期间仍能收到实时更新。
