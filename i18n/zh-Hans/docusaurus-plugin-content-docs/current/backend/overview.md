---
sidebar_position: 1
title: 后端概览
description: native-update 需要提供更新包元数据和 ZIP 的后端。比较托管 Native Update 服务与实现文档契约的自有服务器。
keywords: [native-update 后端, capacitor ota 后端, 托管 ota 服务, 自定义 ota 服务器, native-update api 契约]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# 后端概览

`native-update` 需要设备端 SDK 可访问的后端。核心契约并不庞大：一个更新检测端点、一个更新包下载端点，以及少量分析事件写入。但您仍需决定服务运行在哪里、数据由谁管理。本页比较两种选择，帮助您在阅读后续内容前作出决定。

## 后端实际负责什么

设备端 SDK 不保存发布状态，只向后端询问：「有没有适合我的新包？」以及「请给我文件字节」。每个渠道当前使用哪个包、哪些设备有资格接收、由谁签名、多少设备下载等信息，都由服务器管理。

完整 HTTP 契约见 [API 契约](./api-contract.md)。后端至少需要提供：

| 端点 | 方法 | 用途 |
|---|---|---|
| `/api/v1/updates/check` | `GET` | 返回是否有更新；若有则提供签名下载 URL。 |
| `/api/v1/bundles/{id}/download` | `GET` | 向设备传输 ZIP，使用检测端点返回的签名 URL 授权。 |
| `/api/v1/analytics/mau` | `POST` | 记录设备当天活跃；托管服务用它计算月活用户计费。 |
| `/api/v1/analytics/download` | `POST` | 记录更新包下载成功或失败。 |
| `/api/v1/analytics/install` | `POST` | 记录安装成功、失败或回滚。 |
| `/api/health` | `GET` | 低成本健康检查，返回 `{status: "ok"}`。 |

控制台、签名密钥轮换、灰度比例和计费等功能取决于您选择的后端。托管 Native Update 服务包含这些功能；精简的 Node/Express 参考示例则不包含。

## 两种选择

您可以在生产环境使用托管服务，并在设备测试中使用另一台实现完整 v5 契约的 HTTPS 服务器。单独使用 CLI 检查服务器不符合要求。

### 方案 A — 托管 Native Update 服务

前往 [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com)注册并创建应用，将生成的 API 密钥填入 `native-update.config.js`，然后通过控制台或 CLI 上传更新包。您无需运维服务器；方案详见该网站的价格页。对于希望尽快启用 OTA、又不想自行维护后端的团队，这是最直接的路径。

托管服务提供控制台、签名下载、分析数据、签名密钥轮换、灰度比例、Google 控制台登录、基于角色的访问和审计日志。Native Update 团队运营服务、数据库和更新包存储。托管 API 地址为 `https://nativeupdatebe.aoneahsan.com`。

### 方案 B — 实现契约的自有服务器

设备检测路由本身较简单，但服务多个应用的后端还需要按应用隔离的认证、持久存储、灰度选择和运维控制。[Node 和 Express 参考后端](./node-express-minimal.md)为一个应用响应 v5 检测，为每次上传签名，并把索引保存在本地 JSON 文件中；[`backend create express`](/reference/cli/backend-create) 会把同一个服务器写入您的项目。

如果您希望完全控制存储、认证和可观测性，例如将 OTA 后端并入已具备用户认证及存储能力的现有服务，可以选择自有服务器。相应的代价是：签名密钥轮换、按比例灰度、分析控制台和管理界面等核心契约之外的功能，都需要自行构建。

## 如何选择

先问自己：「我愿意运维服务器吗？」

| 您的回答 | 建议选择 |
|---|---|
| 「不愿意，只想让 OTA 更新可用。」 | **托管服务**（方案 A）。 |
| 「愿意，而且能安全运行完整的设备端契约。」 | **自有服务器**，以 [API 契约](./api-contract.md)和 Express 示例为参考（方案 B）。 |
| 「需要设备集成测试。」 | 托管服务的**测试渠道**，或完整的自托管 HTTPS 后端。CLI 的 `server start` 只用于检查本地更新包。 |

切换后端需要在新的应用二进制文件中核对应用 ID、服务器 URL、应用 API 密钥、签名公钥，以及发布和渠道的对应关系。切换生产流量前，应同时验证后端选择结果和设备安装流程。

## 无论使用哪种后端都保持一致的行为

设备端 SDK 按固定格式解析响应，因此声称实现该契约的后端都应遵守同一约定。自行实现时，请准确复制下列行为：

没有可发布内容时，更新检测端点返回 `{available: false, message: "..."}`，不能返回 `404` 或 `null`。即使没有更新，HTTP 状态仍为 `200`；客户端根据响应体区分「没有更新」和「端点故障」。有更新时，响应包含 `version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`、`size`、`mandatory`、`releaseNotes`、`minNativeVersion`、`expiresAt`，以及可选的 `NUDELTA/1` 补丁元数据；完整包 URL 始终保留为后备方案。

托管服务正常使用的下载 URL 是由后端签名的路由，有效期为 30 分钟。不过，底层 FilesHub 对象的直达 URL 一旦披露，任何人都可以公开读取；因此签名路由本身不能使该对象变为私有。自有后端应按您的威胁模型设置存储访问规则；如果对象还有独立的公开 URL，仅签署后端 URL 无法保护它。

认证使用通过 `X-API-Key` 标头传递的不透明 API 密钥。托管服务将每把密钥限定于单个应用，按密钥限流（默认每 15 分钟 600 次请求），并支持逐把撤销和弃用。自有实现至少应按应用限制密钥，并提供轮换能力。

从设备角度看，分析请求只写入且不阻断主流程。分析 `POST` 失败不会阻止下载或安装；SDK 会忽略该错误并继续。只要及时响应，您的端点可返回 `202 Accepted` 或 `200 {success: true}`。

## 后续步骤

- 选择**托管服务**：跳过本节后面的内容，阅读[快速开始](/getting-started/quick-start)。
- 选择**自有服务器**：阅读 [Node + Express 参考后端](./node-express-minimal.md)了解响应结构，再阅读 [API 契约](./api-contract.md)补齐示例没有实现的部分。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
