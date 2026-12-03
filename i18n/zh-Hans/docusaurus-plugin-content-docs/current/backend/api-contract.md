---
sidebar_position: 4
title: API 契约
description: 每个 native-update 后端都须遵守的 HTTP 契约：六个端点、请求和响应结构、认证、状态码、错误格式及 SDK 执行的字段语义。
keywords: [native-update api 契约, capacitor ota api 规范, native-update http 端点, native-update 签名 url, native-update api 密钥认证]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# API 契约

本页描述 v5 设备更新检测及托管服务的配套路由。自托管后端可以实现相同的设备契约，但简易 Express 示例没有托管服务的控制措施，其上传路由也不同于托管管理 API。

契约虽小，但字段必须准确。字段名不一致可能让 SDK 无法正确解析，而格式错误的响应未必带来清楚的日志。编写或审计后端前，请完整阅读本页。

:::note 本页介绍设备接口
以下端点由**应用**调用，并使用应用 API 密钥（`nu_app_…`）认证。

从 CI 或脚本上传、发布、推广及调整灰度，是托管后端的另一组接口，使用访问令牌（`nu_pat_…`）认证。详见[公共管理 API](/public-api/overview)。两种令牌不能互换。
:::

## 约定

面向设备的更新服务器和下载都使用 HTTPS。SDK 拒绝非 HTTPS 更新 URL；CLI 的本地检查服务器不是 v5 设备后端。

基础 URL 是传给 `NativeUpdate.initialize()` 的 `serverUrl`，下方设备路径均相对于它。托管服务应使用 `https://nativeupdatebe.aoneahsan.com/api`，SDK 会追加 `/v1/updates/check`。自托管服务也可像 Express 示例那样，不在源站后加 `/api`。

没有更新时，成功响应仍使用 `200 OK`。SDK 根据响应体中的 `available` 区分「无更新」和「端点故障」，不靠 HTTP 状态码。只有真正失败时才使用 `4xx` 或 `5xx`。

`expiresAt` 等可选到期字段应使用带时区的 ISO 8601 时间。

## 认证

应用 API 密钥与管理令牌用途不同：

| 路径前缀 | 认证方式 | 用途 |
|---|---|---|
| `{serverUrl}/v1/updates/check` | `X-API-Key: <key>` 标头 | 设备可用性检测。 |
| 检测响应中的签名 `downloadUrl` | 签名 URL 查询参数 | 正常的托管后端下载。底层 FilesHub 对象的直达 URL 若被披露，仍可公开读取。 |
| 托管管理 API | `nu_pat_…` 访问令牌 | CLI 发布管理；见[公共管理 API](/public-api/overview)。 |

SDK 使用应用密钥检测更新，然后访问返回的下载 URL。应用密钥不能上传或发布更新包。控制台及其认证不属于设备网络契约。

### API 密钥要求 {#api-key-requirements}

API 密钥是 SDK 通过 `X-API-Key` 发送的不透明字符串。托管服务执行以下规则：

每把密钥仅属于一个应用。中间件按密钥前 12 个字符（`key_prefix`）查找 `apps.api_keys`，再用 bcrypt 验证完整密钥与 `key_hash`。解析出的 `App` 会附加到请求；后续处理器都按 `$app->id` 查询，不信任客户端传来的应用 ID。

每把密钥有 `rate_limit`，默认每 15 分钟 600 次请求。超限时，中间件返回 `429 Too Many Requests` 和 `Retry-After`。作为额外防护，路由级 `throttle:600,15` 也先于中间件运行，使泄露的密钥仍受 IP 限额约束。

密钥可以被 `revoked`（立即拒绝）、`deprecated`（记录警告但继续可用），或因 `expires_at` 早于当前时间而过期。泄露时应立即撤销；弃用则适合轮换期间的平稳迁移。

自定义后端应实现相同原则：不要明文保存密钥，不要在生产和开发构建中使用同一把密钥，更不能让一个租户的密钥访问另一个租户的更新包。

## 端点：`GET /api/health`

低成本健康检查，无需认证，供外部监控和部署后检查使用。

**请求：**除了 URL 无其他要求。**响应：**`200 OK`。

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

自定义后端可以省略其中任意字段。SDK 不读取此端点，只有您的监控会使用；请返回有助于诊断部署故障的信息。

## 端点：`GET {serverUrl}/v1/updates/check`

每次 `sync()` 或 `checkForUpdate()` 都会调用。这是整个契约中最重要的端点。

**SDK 请求标头：**

| 标头 | 必需 | 说明 |
|---|---|---|
| `X-API-Key` | 是 | 标识应用；缺失或无效时返回 `401`。 |
| `X-Device-ID` | 是 | 稳定的不透明设备标识符；SDK 对平台设备 ID 进行哈希。用于月活和灰度；缺失时返回 `400 MISSING_DEVICE_ID`。 |
| `X-Current-Version` | 是 | 设备当前使用的更新包版本；等于最新版本时服务器可提前返回。 |
| `X-Platform` | 是 | `ios`、`android`、`web` 或 `all`，用于筛选平台。 |
| `X-App-Version` | 否 | 原生商店二进制版本，例如 `1.4.0`，用于 `minNativeVersion` 门槛。 |

**查询参数：**

| 参数 | 必需 | 说明 |
|---|---|---|
| `channel` | 否 | 默认 `production`；SDK 传入 `config.channel`。 |

**无更新响应：**`200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

SDK 不依赖 `message` 的具体文案，只检查 `available`。后端在以下情况会报告无更新：

- 渠道中没有构建；
- 设备哈希不在当前灰度比例范围内；
- 当前版本已是最新；
- 更新包的平台字段不包含该设备的平台；
- `min_native_version` 要求更高版本的商店构建。

**计费暂停响应（仅托管服务）：**`200 OK`。应用有新版本，但开发者账户超出方案限额的时间超过宽限期，因此暂不提供包。从 4.2.0 起，SDK 会显示 `held` 和 `heldMessage`；更早版本仍将其视为「无更新」。

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

自有服务器无需发送此响应。

**有更新响应：**`200 OK`

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

字段含义：

`version`（字符串，必需）：更新包的 SemVer 版本。成功安装后 SDK 将它设为 `current_version`，必须原样往返。

`bundleId`（字符串，必需）：更新包 UUID。分析端点用它关联记录。托管服务生成 UUIDv7；其他 UUID 也可用，但每包必须稳定且全局唯一。

`downloadUrl`（字符串，必需）：绝对 URL，**不能是相对路径**。SDK 会直接访问。托管后端为路由签名，通常有效期为 30 分钟，SDK 不会刷新它。自托管后端可采用自身的访问模型。托管 FilesHub 对象的直达 URL 若被披露，仍可公开读取。

`checksum`（字符串，签名验证时必需）：ZIP 的 SHA-256 小写十六进制值。SDK 会重新计算下载文件哈希，不匹配则拒绝应用。

`signature`（字符串，默认必需）：对更新包字节执行 RSA-SHA256 后的 base64 编码值。SDK 用应用内置公钥验证。未签名模式需要明确启用开发环境逃生选项，原生正式构建始终禁用。

`signatureAlgorithm`（字符串，有签名时必需）：准确值为 `RSA-SHA256`。

`size`（数字，必需）：字节数，用于下载进度百分比。

`mandatory`（布尔值，可选）：供宿主应用更新策略使用的元数据。原生 `sync()` 只检测可用性；何时下载和应用由应用决定。默认 `false`。

`releaseNotes`（字符串，可选）：供用户阅读的自由格式文本；SDK 将其原样传给应用内更新提示。

`minNativeVersion`（字符串，可选）：设置后，SDK 会与 `X-App-Version` 比较；设备商店二进制文件过旧时终止。适用于依赖新版原生代码的 JavaScript。

`expiresAt`（ISO 8601 字符串，可选）：`downloadUrl` 的到期时间。对 SDK 仅供参考；实际到期由服务器执行，SDK 不会特意重试已过期 URL。

`delta`（对象或 `null`）：针对设备当前版本的可选 `NUDELTA/1` 补丁元数据。补丁和重建后的包分别验证完整性；任何失败都会回退到 `downloadUrl`。

**错误响应：**`X-Device-ID` 为空时返回 `400 MISSING_DEVICE_ID`；API 密钥缺失、撤销或过期时，中间件返回 `401 Unauthorized`；超限时返回 `429 Too Many Requests`。各端点统一使用如下错误外层结构：

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## 端点：签名的 `GET /v1/bundles/{build}/download`

以流式方式提供 ZIP。认证通过签名查询参数 `signature=`、`expires=`，以及生成 URL 时纳入签名载荷的 `app_id`、`checksum`、`device`。

**请求标头：**除操作系统 HTTP 客户端通常发送的标头外无其他要求。响应包含 `X-Bundle-Checksum` 和 `Content-Length`，SDK 用于断点续传。

**响应：**

- `200 OK`：流式返回更新包字节；`Content-Type: application/zip`，`Content-Disposition: attachment; filename="bundle-<version>.zip"`。
- `403 Forbidden`：签名缺失、无效或过期，或 URL 中的 `app_id` 与构建不匹配，或 `checksum` 与服务器记录不符。**403 是有意的额外防护**：泄露或篡改的 URL 不应暴露其他租户的包。
- `404 Not Found`：存储后端找不到文件，例如构建已归档、底层文件已清除。

托管服务的签名 URL 有效期为 30 分钟。自有服务器若签署下载 URL，至少应保留同等时长；5 分钟的有效期曾使慢速移动网络上超过 20 MB 的下载失败。

## 端点：`POST /api/v1/analytics/mau`

无需等待结果的月活上报。SDK 在应用进入前台时调用，并有去抖处理。托管服务用它计算 MAU 方案用量。

**标头：**`X-API-Key`、`X-Device-ID`、`X-Platform`、`X-App-Version`、`X-Bundle-Version`。

**请求体：**无需提供；参考实现只读取标头。**响应：**`200 OK`。

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

`X-Device-ID` 为空时返回 `400 MISSING_DEVICE_ID`。SDK 会忽略此端点的网络错误，上报失败不阻止更新。请尽快返回 `200`；若无法在请求中持久写入，可先入队再立即确认。

## 端点：`POST /api/v1/analytics/download`

记录每次更新包下载尝试的成功或失败，SDK 在尝试后调用。

**标头：**`X-API-Key`、`X-Device-ID`、`X-Platform`、`X-App-Version`。

**请求体：**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id`（UUID，必需）：更新检测返回的 `bundleId`。
- `status`（字符串，必需）：`complete` 或 `failed`。
- `error`（最多 500 字符的字符串，可选）：仅在 `status: failed` 时使用，为 SDK 提供的自由格式错误文本。

**响应：**`200 OK` 和 `{"success": true}`；如果包 ID 不属于调用方应用或不存在，返回 `404 BUILD_NOT_FOUND`。

成功事件还会让托管服务增加 `builds.downloads_count`。自定义后端可自行决定是否统计。

## 端点：`POST /api/v1/analytics/install`

SDK 尝试应用更新包后，记录安装成功、失败或回滚。

**标头：**与 `/analytics/download` 相同。**请求体：**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id`（UUID，必需）。
- `status`（字符串，必需）：`complete`、`failed` 或 `rollback`。SDK 检测到新包启动失败并恢复上一版时发送 `rollback`。
- `error`（最多 500 字符的字符串，可选）：仅在 `status: failed` 时使用。
- `previous_version`（最多 50 字符的字符串，可选）：适用时记录回滚前的版本。

**响应：**`200 OK` 和 `{"success": true}`，或 `404 BUILD_NOT_FOUND`。

托管服务在 `complete` 时增加 `builds.installs_count`，在 `rollback` 时增加 `builds.rollbacks_count`；控制台的构建详情会显示这些数字。

## 错误结构约定

所有错误响应格式一致：

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` 是 SDK 可据以判断的稳定字符串，例如 `MISSING_DEVICE_ID`、`BUILD_NOT_FOUND`、`INVALID_API_KEY`、`RATE_LIMITED` 或 `SIGNATURE_VERIFICATION_FAILED`。`message` 供人阅读，可能随版本变化；不要解析它。

拿不准时请沿用 [SDK 参考 → 安全 → 错误码](/reference/sdk/security/error-codes)已有代码。每个后端自行发明新代码，会使 SDK 错误处理与服务器语义逐渐不一致。

## 字段命名提醒

自定义后端可能想把 `version` 改成 `latestVersion`，把 `downloadUrl` 改成 `url`，或把 `checksum` 改成 `sha256`。**不要改。**SDK 精确匹配托管服务字段名；改名会让解析失败，而且不一定产生容易搜索的错误。

请使用以下规范名称：

| 字段 | 类型 |
|---|---|
| `available` | 布尔值 |
| `version` | 字符串 |
| `bundleId` | 字符串（UUID） |
| `downloadUrl` | 字符串（绝对 URL） |
| `checksum` | 字符串（十六进制 SHA-256） |
| `signature` | 字符串（base64 RSA-SHA256） |
| `size` | 数字（字节） |
| `mandatory` | 布尔值 |
| `releaseNotes` | 字符串 |
| `minNativeVersion` | 字符串（SemVer） |
| `expiresAt` | 字符串（ISO 8601） |

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
