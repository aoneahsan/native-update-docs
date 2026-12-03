---
sidebar_position: 3
title: Node 和 Express 参考后端
description: 了解简易 Express 示例的 v5 检测端点，以及投入生产前必须修改的部分。
keywords: [native-update Express, OTA 后端示例, 更新检测契约]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Node 和 Express 参考后端

软件包仓库中的 `example-apps/node-express/index.js` 是一个小型服务器，演示 v5 设备检测响应。它用于参考网络数据格式，**不能**直接作为生产服务。它把元数据保存在本地 JSON 文件中，按 ID 提供更新包文件，但没有托管服务的应用隔离、灰度控制、签名下载 URL 或运维保护措施。

## 已实现的功能

| 方法 | 路径 | 用途 |
|---|---|---|
| `GET` | `/api/health` | 健康状态响应 |
| `GET` | `/v1/updates/check?channel=...` | 使用 `X-API-Key` 进行设备可用性检测 |
| `GET` | `/v1/bundles/:id/download` | 按 ID 下载更新包 |
| `POST` | `/api/bundles/upload` | 由 `X-Admin-Key` 保护的管理员上传 |
| `GET` | `/api/bundles` | 管理员更新包列表 |

检测响应包含 `available`、`version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`、`size`、`mandatory` 和 `releaseNotes`。SDK 请求 `GET {serverUrl}/v1/updates/check`，因此应用的 `serverUrl` 应是将该路由转发到 Express 的 HTTPS 源站。示例要求 `PUBLIC_BASE_URL` 以 `https://` 开头，用于生成下载 URL；它并非供设备直接使用的本地 HTTP 后端。

## 用于检查

该示例需要 `API_KEY`、`ADMIN_KEY`、`SIGNING_PRIVATE_KEY_FILE` 以及 HTTPS 的 `PUBLIC_BASE_URL`。通过本地环境变量或密钥存储设置它们，并在隔离的开发环境中运行。签名私钥须放在仓库外。示例的本地监听器可以位于可信的 HTTPS 反向代理之后并使用 HTTP，但面向设备的 `serverUrl` 和 `downloadUrl` 必须使用 HTTPS。

上传路由接收 ZIP，并用配置的私钥计算 SHA-256 校验和与 RSA-SHA256 签名。它的 `X-Admin-Key` 与设备检测所用的应用 API 密钥不同。该示例**没有**实现 `native-update deploy` 使用的托管管理 API；上传路由仅供这个示例使用。

## 投入生产前必须修改

- 用支持事务和应用范围授权的真实数据库取代共享 JSON 文件。
- 对 API 密钥进行哈希处理并限制作用范围；按您的威胁模型限流并授权每台设备或每个应用。
- 限制下载访问；知道固定更新包 ID URL 的人都能重复使用它。
- 在提供更新包之前验证上传内容、版本、渠道、签名、灰度资格和原生版本兼容性。
- 通过 HTTPS 提供服务，配备托管证书、持久化对象存储、监控和经过测试的恢复流程。

响应中的 `mandatory` 是供宿主应用制定更新策略的元数据，不会使原生 `sync()` 自动下载或应用更新包。应用需要明确执行前台 `checkForUpdate()`、`downloadUpdate()` 和 `applyUpdate()` 流程，并在成功呈现后调用 `notifyAppReady()`。完整的托管后端请参见 [Native Update](./overview)；网络字段请参见 [API 契约](./api-contract)。

## 维护者

本参考页由 [Native Update 团队](/about)维护。
