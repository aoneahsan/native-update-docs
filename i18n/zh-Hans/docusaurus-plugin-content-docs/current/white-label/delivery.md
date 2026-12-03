---
sidebar_position: 2
title: 白标许可交付什么
description: 可许可的控制台与更新服务器，以及客户应用中的 native-update 插件和 CLI；说明 Native Update 团队各自负责的工作。
keywords: [white label ota dashboard, white label update server, native-update plugin license, capacitor ota for agencies]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# 白标许可交付什么

许可覆盖您在[价格页面](https://nativeupdate.aoneahsan.com/white-label/pricing)选择的部分。目前有两类。

## 控制台与更新服务器

由我们托管、以您的名称运行的 Native Update 服务：

- **您的域名。** 控制台和更新 API 使用您选择的域名，例如 `releases.your-company.com` 与 `updates.your-company.com`，两者都使用 HTTPS。
- **您的名称与配色。** 控制台、登录页和发送的邮件使用您的标志、产品名称与颜色。
- **您的客户账户。** 客户登录后可创建应用、上传已签名更新包、按百分比分批发布、查看启动失败情况，并在需要时停止向新设备交付。这些应用和发布记录保存在您的部署中。已运行某个版本的设备会保留它，直到收到修复版本或在本地重置。
- **托管与版本更新。** 我们托管服务器、应用后续 Native Update 版本并监控它。

## 插件与 CLI {#plugin-and-cli}

这部分运行在客户应用中：

- 客户从 npm 安装同一个 `native-update` 包，并将其指向您的服务器：

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- CLI 从 CI 向您的服务器发布，可用 `--server` 或 `NATIVE_UPDATE_SERVER` 指定地址：

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- 我们继续以原名发布 npm 包。许可不会重命名插件，也不会发布一个复制版本。

在线更新只能改变 Web 层；原生代码变更仍须通过商店发布。换用任何品牌名称，这一限制都不变。

## 不包含的内容

- 源码。源码只随[买断](https://nativeupdate.aoneahsan.com/white-label/buyout)移交。
- 只为您制作的改动。这类[定制工作](https://nativeupdate.aoneahsan.com/white-label/custom-work)另行报价。
- 您自行选择的费用，例如域名或新增的付费服务。
