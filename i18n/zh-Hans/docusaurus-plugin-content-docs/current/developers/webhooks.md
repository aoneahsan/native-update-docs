---
title: Webhook
description: Native Update 在构建、应用或应用密钥发生变化时，向您的服务器发送带签名的 POST 请求。本页说明全部事件、Node 和 PHP 签名验证、重试与暂停机制，以及不允许的地址。
topics: [开发者, Webhook, Standard Webhooks]
keywords: [native-update Webhook, OTA Webhook, 构建发布事件, Standard Webhooks Node 验签, Standard Webhooks PHP 验签]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhook

**Webhook 是 Native Update 在您选定的事件发生时向您的服务器发送的带签名 `POST` 请求**，例如更新包上传、发布比例扩大或暂停、应用密钥被撤销。您的服务器验证签名并返回 `2xx`，随后可在 `#releases` 发送消息、创建工单或更新自己的控制台。

## 添加接收地址 {#add}

1. 在控制台的开发者区域打开 **Webhooks**，选择**添加地址**。
2. 输入服务器的 `https://` 地址；还可添加备注，例如“发送到 #releases”。
3. 至少选择一个事件。
4. 将签名密钥（`whsec_…`）复制到服务器配置中。地址添加后，我们会发送确认邮件。
5. 点击**发送测试**，在投递日志中查看响应。

添加地址时会在屏幕上显示密钥，因此要求您在最近 10 分钟内登录；如果启用了[两步登录](/developers/two-step-sign-in)，还须提供身份验证器中的验证码。以后再次显示密钥也遵循相同要求。

## 请求格式 {#request}

所有请求都使用 `POST`、`content-type: application/json`、`user-agent: NativeUpdate-Webhooks/1.0`，并带有三个 [Standard Webhooks](https://www.standardwebhooks.com) 请求头：

| 请求头 | 内容 |
|---|---|
| `webhook-id` | 事件 ID，例如 `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`。每次重试和**重新发送**时保持不变，可用于去重。 |
| `webhook-timestamp` | 本次尝试的发送时间，Unix 秒。 |
| `webhook-signature` | `v1,` 加上 `id.timestamp.body` 的 Base64 HMAC-SHA256。生成新密钥后的 24 小时内会有两个签名，以空格分隔，分别对应旧密钥和新密钥。 |

正文始终由三个字段组成。`data` 只包含该类对象下方列出的字段；我们数据库新增一列，不会意外传到您的服务器。

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## 验证签名 {#verify}

解析 JSON **之前**，请用收到时的**原始**正文逐字节验证签名。时间戳若与服务器时钟相差超过 5 分钟，应拒绝请求，防止被截获的请求在之后重放。[Standard Webhooks 库](https://github.com/standard-webhooks/standard-webhooks)可以直接使用 `whsec_` 密钥；下面两个示例无需额外安装依赖。

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

使用 Express 时，在该路由读取原始正文：`app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)`，并传入 `req.body.toString('utf8')`。

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

调用时使用 `file_get_contents('php://input')` 读取正文，并将请求头转为小写：`array_change_key_case(getallheaders())`。Laravel 中可使用 `$request->getContent()` 和 `$request->header('webhook-id')`。

### 用已知结果验证代码 {#test-vector}

上面两个函数对此请求都应返回 `true`；签名由 Native Update 自身的签名器生成。密钥是 Standard Webhooks 规范中的公开测试密钥，不是真实生产密钥。由于时间戳是过去的值，Node 的 `now` 应传 `1795253400000`，PHP 则传 `1795253400`。

| | |
|---|---|
| 密钥 | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

正文必须逐字节一致：

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

只要改动正文中的一个字符，两个函数都应返回 `false`。

## 全部事件 {#events}

每个示例都是完整的请求正文。ID、日期和计数仅作示例。

### `build.uploaded` {#build-uploaded}

更新包已上传并开始检查。如果检查立即通过，随后也会发送 `build.rolled_out`。

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

更新包已通过检查，所在渠道的设备可以获取它。

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

更新包未通过检查，例如签名不匹配。

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

构建已复制到另一个渠道。`data` 是新构建；`promoted_from_id` 指向来源构建。

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

发布比例被扩大、缩小、暂停或恢复，操作可能由人执行，也可能由启动失败后的自动暂停触发。暂停时 `status` 为 `"paused"`。

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

构建已删除；`data` 保留删除前的构建信息。

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

应用已创建。

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

应用及其构建和密钥已删除。不会为这些关联对象另行发送 `build.deleted` 或密钥事件。

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

为应用创建了 `nu_app_` 密钥。Webhook 中绝不会包含密钥明文。

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

应用密钥已换成新的密钥值。旧值立即失效；`key_preview` 是新密钥的开头部分。

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

应用密钥已撤销，立即失效。

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

仅在您点击**发送测试**时发送，并只发送到选定地址。

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## 响应、重试和自动停用 {#retries}

- **投递成功**：10 秒内返回任意 `2xx` 响应。
- **投递失败**：其他任何响应，包括不会跟随的重定向。Native Update 只保存状态码和响应正文前 4 KB，不保存响应头。
- **重试**：总共最多 8 次。第一次立即发送，之后分别等待 5 秒、5 分钟、30 分钟、2 小时、5 小时、10 小时和 10 小时。每次均使用相同的 `webhook-id`。
- **`410 Gone`**：立即停用该地址。
- **连续 5 天投递失败**：停用该地址。无论哪种情况，我们都会发邮件告知您最近一次响应以及未发送的事件数。

**重新启用**时会再次检查地址，并发送新事件。停用期间发生的事件保留在投递日志中，可通过**重新发送**逐条发送，沿用原始 `webhook-id`。

## 暂停 {#pause}

**暂停**会停止发送，但不会删除地址。暂停期间的事件会在日志中标记为**已跳过**，不会自动发送；**恢复**后可以从日志中逐条重新发送。暂停或停用的地址仍计入套餐的 Webhook 地址额度。

## 更换签名密钥 {#rotate}

选择**生成新密钥**后，地址会获得新的 `whsec_…`。接下来的 24 小时内，每个请求会附带分别由旧、新密钥生成的两个签名，以便您切换服务器配置而不漏收事件。之后只使用新密钥签名。

## 被拒绝的地址 {#refused}

Native Update 在添加地址时和每次发送前都会检查地址，而且只连接已检查通过的 IP：

- 仅接受 `https://`，端口限 443 或 8443，长度不超过 2,048 个字符。
- 地址中不能包含用户名或密码；请使用签名密钥验证请求。
- 不接受本地或私有网络地址：回环、私有网段、链路本地地址（包括云元数据）、运营商级 NAT、文档保留网段、组播网段、IPv6 内嵌 IPv4，以及 `2130706433` 等数字形式主机名。如果域名解析出的任一地址属于这些范围，也会拒绝该域名。
- 不接受 Native Update 自身的主机名，以及 `localhost`、`.local` 或 `.internal` 名称。

被拒绝的发送会计为失败，系统不会从该地址读取任何内容。

## 投递日志 {#log}

**Webhooks** 页面展示最近 50 个请求。可按地址和结果（已投递、失败、等待中、已跳过）筛选；每条记录包含发送的正文、服务器返回的状态、耗时和下次尝试时间。日志保留 30 天。
