---
sidebar_position: 2
title: 公共 API — 端点
description: 公共管理 API 的所有路由及 curl 示例，包括令牌查询、应用与密钥管理、构建上传、推广、分批发布、删除及任务状态。
keywords: [native-update API 端点, OTA 上传 API, 创建应用 API, API 密钥管理, 签名密钥 API, 密钥库备份, 构建推广, 分批发布]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# 端点

基础 URL：`https://nativeupdatebe.aoneahsan.com/api/public/v1`
每个请求都需要认证头：`Authorization: Bearer nu_pat_…`

以下示例假定已设置：

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` 接受数字 ID，或 Native Update 在创建应用时生成的 `app_id`（例如 `07a6b603-fefc-4d0d-941e-8989a59ca780`）。CI 中建议使用 `app_id`：它在应用生命周期内保持稳定。新应用会获得新的 `app_id`。`com.example.app` 形式的值是应用的 `bundle_id`。

## 令牌

### `GET /token`

查询当前令牌的身份及权限。建议先调用此端点，以免代理猜测应用 ID，并确认是否允许删除。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

`all_apps: true` 表示令牌可访问您拥有的全部应用。此时 `apps` 只是当前快照，未来创建的应用也会被覆盖。响应绝不会返回令牌密文；请从控制台复制。

## 应用

### `GET /apps`

列出令牌可管理的应用。结果分页，默认每页 20 条，最多 50 条。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — 创建

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `name` | 是 | 显示名称 |
| `bundle_id` | 否 | 反向域名形式的包标识；全平台唯一，设置后不可修改 |
| `platform` | 否 | `ios`、`android` 或 `both`，默认 `both` |
| `description` | 否 | 自由文本 |

成功时返回 **201** 和新应用。若令牌仅绑定**指定应用**，新建的应用会自动附加到该令牌，因此可以立即管理。

| 状态 | 代码 | 原因 |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | 该 `bundle_id` 已属于另一应用 |
| 422 | `APP_LIMIT_REACHED` | 套餐中的应用额度已用完 |

### `PATCH /apps/{app}` — 编辑

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

可修改 `name`、`platform` 和 `description`。**`bundle_id` 不可修改**，此端点不接受它。成功时返回 **200** 和更新后的应用。

### `DELETE /apps/{app}`

需要令牌具有 **`apps.delete`** 权限；否则返回 403 `TOKEN_PERMISSION_DENIED`。

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

删除是永久且**级联**的：该应用的构建和 API 密钥也会删除。

## 构建

### `GET /apps/{app}/builds`

按时间从新到旧列出，可通过 `channel` 和 `status` 筛选。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| 参数 | 值 |
|---|---|
| `channel` | `production`、`staging`、`development` |
| `status` | `uploading`、`processing`、`active`、`archived`、`failed`、`paused` |
| `per_page` | 1–50，默认 20 |
| `page` | 页码 |

未知的 `channel` 或 `status` 会返回 422，不会被静默忽略。

### `GET /apps/{app}/builds/{build}`

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — 上传

始终以队列任务处理。返回 **202** 和可查询的任务；见[队列任务](/public-api/async-jobs)。

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `file` | 是 | `.zip` 更新包；默认上限 100 MB。 |
| `version` | 是 | 严格 SemVer，如 `1.2.0`，必须**高于**渠道当前版本。 |
| `channel` | 是 | `production`、`staging`、`development`。 |
| `release_notes` | 否 | 最多 5,000 个字符。 |
| `min_native_version` | 否 | 原生应用最低版本。 |
| `payload_type` | 否 | 默认 `web_bundle`：Capacitor 或 React Native 代码；`assets`：供原生 Android 或 Flutter 应用读取的文件，不包括代码。设备只会收到其 SDK 能应用的构建。 |
| `rollout_percentage` | 否 | 1–100，默认 100。 |
| `mandatory` | 否 | 在设备元数据中标记为必装。宿主应用自行执行该策略；SDK 不会自动安装。默认 `false`。 |
| `signature` | 否 | 更新包字节的 Base64 分离签名，RSA-SHA256，**4.1.0 及以上版本支持**。 |

:::tip 两种签名模式；传入 `signature` 可让您保管私钥
如果应用有**服务器端签名密钥**，服务器会代为签名，可以不传此字段。如果您在本地运行 `native-update bundle sign`，自行保管私钥并将公钥编译进原生应用，就应在此传入生成的签名。调用方提供的签名**优先于服务器端签名**，不会被替换。

CLI 的 `deploy` 会自动读取更新包旁边的 `.sig`，并且**拒绝**上传其记录校验和与当前更新包不符的文件。

服务器**不会**验证调用方签名，因为它没有您的公钥。验证由设备使用编译进应用的公钥完成；签名错误时会拒绝更新。在 4.1.0 之前无法提交调用方签名，因此本地签名模式无法满足 `requireSignature: true`。
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

以下两种情况在创建任务前立即拒绝：

| 状态 | 代码 | 原因 |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | 渠道中已存在该版本 |
| 422 | `VERSION_NOT_NEWER` | 版本没有高于渠道当前有效版本 |

版本单调递增规则可阻止线上渠道降级，既能避免误操作，也可防止再次下发已修复的旧版本。

### `PATCH /apps/{app}/builds/{build}` — 暂停、恢复、归档

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| 字段 | 值 |
|---|---|
| `status` | `active`、`paused`、`archived` |
| `release_notes` | 最多 5,000 个字符 |
| `min_native_version` | 字符串或 null |
| `mandatory` | 布尔值 |

只有 `active` 构建会下发给设备，因此暂停在设备下次检查更新时生效。

若构建仍处于 `uploading`、`processing` 或 `failed`，手动设为 `active` 会返回 **422 `BUILD_NOT_READY`**。构建只能在上传任务完成后激活。

### `POST /apps/{app}/builds/{build}/promote`

将构建复制到另一个渠道，无须重新上传；新记录指向同一个已存储更新包。

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

返回 **201** 和新构建，`promoted_from_id` 指向来源构建。推广到原渠道会返回 422 `ALREADY_IN_CHANNEL`。

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| 字段 | 值 |
|---|---|
| `rollout_percentage` | 0–100，可按 10 → 25 → 50 → 100 逐步扩大；`0` 会停止下发。 |
| `enabled` | 布尔值：`false` 暂停、`true` 恢复，不改变百分比。 |

可传任一字段，也可同时传入。暂停发布后，新设备不会获取该构建；恢复后按相同百分比继续。

### `DELETE /apps/{app}/builds/{build}`

需要令牌具有 **`builds.delete`** 权限；否则返回 403 `TOKEN_PERMISSION_DENIED`。

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

删除是永久的，存储的更新包会在后台清理。推广到其他渠道的构建仍可工作：推广记录共用同一存储对象，清理过程会考虑这一点。

## API 密钥

应用 API 密钥（`nu_app_…`）用于插件向设备更新服务进行认证。可在这里创建、轮换、查看、限制和停用。密钥明文仅在创建、轮换和查看时显示。

### `GET /apps/{app}/api-keys`

列出应用密钥，但只返回安全字段，绝不返回密钥明文。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — 创建

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

返回 **201**。`plaintext_key` 是完整密钥；它只会在这里和 `reveal` 接口出现。

| 状态 | 代码 | 原因 |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | 每个应用最多允许 **3 个有效密钥**；先轮换或停用一个。 |
| 429 | `KEY_ACTION_RATE_LIMITED` | 时间窗口内密钥操作过多；按照 `Retry-After` 响应头等待。 |

### `GET /apps/{app}/api-keys/{key}`

返回单个密钥，仅包含上述安全字段。

### `POST /apps/{app}/api-keys/{key}/rotate`

签发新密钥，旧密钥立即失效。返回 **200**。

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

重新读取可恢复密钥的明文。返回 **200**。

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

在密钥恢复功能上线前创建的密钥返回 **409 `PLAINTEXT_UNAVAILABLE`**；轮换后才能获得可复制的新密钥。

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

限制密钥可使用的客户端，或清除限制。完整模型见[限制 API 密钥](/how-to/restrict-api-keys)。

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

| 字段 | 说明 |
|---|---|
| `origins` | 允许的 Web 来源。协议和端口必须**完全匹配**；只有本地主机可使用 `http://`。支持精确主机或 `https://*.example.com` 通配符。 |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]` |
| `ios` | `[{ bundle_id, team_id? }]` |

**空请求正文会清除所有限制**，使密钥可从任意来源使用。返回 **200** 和更新后的密钥。

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` 会立即停用密钥；`deprecate` 标记密钥待退役，但暂时仍可使用。两者均返回 **200** 和更新后的密钥。

### `DELETE /apps/{app}/api-keys/{key}`

需要令牌具有 **`keys.delete`** 权限，否则返回 403 `TOKEN_PERMISSION_DENIED`。

```json
{ "data": { "deleted": true, "id": 6 } }
```

不存在的密钥返回 404 `KEY_NOT_FOUND`。

## 签名密钥

每个应用最多只有一个有效签名密钥。接口只返回**公钥**及其指纹；私钥绝不会离开服务器。

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

尚未配置密钥时返回 **200**，而不是 404：

```json
{ "data": { "configured": false } }
```

已配置时：

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — 创建

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

返回 **201**。应用已有签名密钥时返回 **409 `SIGNING_KEY_EXISTS`**；请改为轮换。

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

返回 **200** 和新公钥。没有有效密钥可供轮换时返回 **409 `NO_ACTIVE_SIGNING_KEY`**；请先创建。

## 密钥库备份

将 Android 签名密钥库压缩并备份，以便 CI 机器或新团队成员获取。`.zip` 以**私有**可见性保存，只能通过 API 流式取回，绝不提供公开 URL。

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

没有备份时：

```json
{ "data": { "configured": false } }
```

已有备份时只返回元数据：

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — 上传或替换

使用 multipart。`file` **必填**，必须是 **`.zip` 且不超过 10 MB**。再次上传会替换之前的备份。

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

返回 **201** 和上述元数据。非 ZIP 文件返回 **422 `KEYSTORE_MUST_BE_ZIP`**。

### `GET /apps/{app}/keystore/download`

以 `application/zip` 流式返回已存储的 `.zip`。内容从私有存储代理读取，不暴露公开链接。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

没有备份时返回 **404 `KEYSTORE_NOT_FOUND`**。

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## 任务

### `GET /jobs/{jobId}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

管理该任务所属应用的任何令牌都可查询任务，因此轮换令牌不会让进行中的部署失去可见性。

## 错误

| 状态 | 代码 | 含义 |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | 未发送令牌 |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | 不是 `nu_pat_…` 令牌；`nu_app_…` 属于设备端密钥 |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | 令牌被截断或输入错误 |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | 令牌未知或已撤销 |
| 401 | `ACCESS_TOKEN_INVALID` | 令牌已过期 |
| 403 | `ACCOUNT_SUSPENDED` | 令牌所属的账户已被停用 |
| 403 | `TOKEN_PERMISSION_DENIED` | 缺少可选权限（`builds.delete`、`apps.delete`、`keys.delete`）；见 `details.required_permission` |
| 404 | `APP_NOT_FOUND`、`BUILD_NOT_FOUND`、`KEY_NOT_FOUND`、`KEYSTORE_NOT_FOUND`、`JOB_NOT_FOUND` | 资源不存在，或不属于此令牌可访问的应用 |
| 409 | `VERSION_ALREADY_EXISTS`、`BUNDLE_ID_TAKEN`、`SIGNING_KEY_EXISTS`、`NO_ACTIVE_SIGNING_KEY`、`PLAINTEXT_UNAVAILABLE` | 前置条件冲突或缺失 |
| 422 | `VERSION_NOT_NEWER`、`ALREADY_IN_CHANNEL`、`APP_LIMIT_REACHED`、`MAX_KEYS_REACHED`、`BUILD_NOT_READY`、`KEYSTORE_MUST_BE_ZIP` | 请求在业务语义上被拒绝 |
| 429 | `KEY_ACTION_RATE_LIMITED` 等 | 超出频率限制：每分钟 120 次、每小时 30 次上传，或单个密钥操作上限；见 `Retry-After` 响应头 |
| 500 | `UPLOAD_FAILED` | 更新包无法进入处理流程 |
