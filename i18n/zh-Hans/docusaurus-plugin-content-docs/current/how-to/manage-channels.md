---
sidebar_position: 1
title: 管理发布渠道
description: 使用 production、staging、beta 或 canary 渠道，在不重新构建应用的情况下向不同设备群组提供不同版本。
keywords: [native-update 渠道, ota 发布渠道, capacitor staging beta, native-update setChannel, ota 金丝雀发布]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 操作指南：管理发布渠道

如果您想让不同用户群组收到不同的更新包，例如工程师使用 `beta`、测试团队使用 `staging`、正式用户使用 `production`，又不想重新构建应用，就可以使用渠道。本指南假设您至少完成过一次[首次 OTA 更新](/tutorials/first-ota-update)。

## 工作方式

渠道是更新包上的字符串标签。每台设备在任一时刻都有一个已配置的渠道。`/api/v1/updates/check` 只返回该设备渠道中最新的有效更新包，不会跨渠道选择。`staging` 设备不会意外收到 `production` 包，反之亦然。

渠道名称不是内置的，常见约定如下：

| 渠道 | 设备群组 | 发布节奏 |
|---|---|---|
| `production` | 所有正式用户 | 只发布稳定版本。 |
| `staging` | 测试团队 | 发布候选版本，验证后再推广到生产。 |
| `beta` | 自愿参加测试的用户 | 每周或每项功能发布。 |
| `canary` | 工程师及内部测试人员 | 每次构建。 |

插件将渠道视为普通字符串；您可以按团队需要命名。

## 第 1 步 — 在应用中声明渠道

在控制台或自有服务器的管理界面打开应用，编辑 `channels` 字段。这是应用允许的渠道名称 JSON 数组，默认值为 `["production"]`。可增加：

```json
["production", "staging", "beta", "canary"]
```

此列表约束上传操作：控制台的「上传构建」表单根据数组填充渠道选择框。设备则可以请求任意渠道字符串；如果该渠道没有更新包，响应为 `available: false`。

## 第 2 步 — 构建时标记渠道

CLI 的 `bundle create` 接受 `--channel`，默认值为 `production`：

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

渠道会写入更新包的元数据 JSON。上传时据此将包归入正确渠道，控制台也会在该渠道的历史记录中显示。

## 第 3 步 — 运行时切换设备渠道

SDK 的 `setChannel()` 可将设备切换到其他渠道：

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // checks the new channel
```

新渠道会跨启动保存。`checkForUpdate()` 返回 `beta` 中最新且符合条件的包。如果没有更新的有效包，`update.available` 为 `false`，设备继续运行当前包。检测本身不会安装更新；请在用户预期应用重新加载时，明确下载并应用。

## 第 4 步 — 构建渠道选择界面

多数应用只向内部用户提供渠道选择。例如：

```ts
// Settings → "Developer" section, only visible to specific user roles.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // reloads the app
}
```

面向消费者的应用也可以由服务器端标志（功能标志服务或 A/B 测试框架）决定渠道，让用户看不到切换控件；但您的代码仍须根据该标志调用 `setChannel()`。

## 第 5 步 — 在渠道之间推广

推广就是将同一发布内容送入面向更广用户的渠道，主要有两种方式：

**重新上传。**从同一份源码运行 `bundle create --channel production`，签名并上传。流程简单，但元数据中的时间戳变化会使包哈希不同，审核轨迹不够直观。

**在控制台重新标记。**部分后端（包括托管服务）提供 `promote` 端点，无需重新构建即可将构建记录复制到新渠道。托管服务控制台的构建页面有「推广到生产」按钮。重新标记会保留完全相同的产物字节，更适合合规要求较高的环境。

## 常见问题

**设备留在错误渠道。**用户加入 `beta` 后又退出。调用 `setChannel('production')` 会立即切换渠道，但当前包会继续运行，直到应用其他包。如果没有符合条件的生产包，切换后可调用 `NativeUpdate.reset()`，返回应用自带的包，再检测 `production`。

**渠道与 API 密钥不匹配。**有些后端将 API 密钥限制在特定渠道，托管服务默认不这样做。如果您的后端这样限制，使用只允许生产渠道的密钥在 `staging` 检测就会失败。可为每个应用使用覆盖全部渠道的密钥；参见 [API 契约 → API 密钥要求](/backend/api-contract#api-key-requirements)。

**渠道名称拼写错误。**`Beta` 与 `beta` 不同。配置、控制台、CLI 和 SDK 都区分大小写；建议统一使用小写。

## 验证

将测试设备切换到 `staging` 后：

```bash
adb logcat | grep native-update    # Android
# or Console.app filter on the iOS device

# You should see:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

如果请求中仍显示 `channel=production`，说明 `setChannel()` 未持久保存。检查是否使用了 `await`，以及周围代码是否在写入前因错误中断。

## 相关内容

- [回滚有问题的更新包](./roll-back-bundle.md)：利用渠道隔离其他设备群组。
- [SDK 参考 → Live Update → 方法 → setChannel](/reference/sdk/live-update/methods#setchannel)：完整方法签名。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
