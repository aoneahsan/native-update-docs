---
sidebar_position: 3
title: 回滚有问题的更新包
description: 控制有问题的 OTA 版本并恢复受影响的设备，包括启动失败后的自动回滚、暂停分发和重置到应用原始包。
keywords: [native-update 回滚, ota 回滚, capacitor 恢复更新包, native-update 问题版本, 灰度比例回滚]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# 回滚有问题的更新包

假设您发布了 1.4.0，设备开始报告启动失败。先停止向新设备提供该版本，再决定如何恢复已受影响的设备。两种操作的作用不同：修改服务器上的灰度范围，不会替换设备上已经运行的包。

## 第一层 — 自动崩溃回滚

如果问题包使应用根本无法启动，SDK 会自行回滚。其机制如下：

`NativeUpdate.notifyAppReady()` 是应用发出的「新包运行正常」信号，应在成功呈现后调用。如果新包连续两次冷启动都没有完成此调用，SDK 会认定它失败，并恢复上一个经过验证的包，或应用二进制文件自带的包。没有计时器，因此启动慢不会被误判为失败。

此机制默认启用，无需额外操作。可检查回滚后的当前包：

```ts
import { NativeUpdate } from 'native-update';

// After the rollback launch, use active.version in your recovery UI.
const active = await NativeUpdate.current();
```

连续两次冷启动未确认，会在下次启动时触发回滚。

如果应用已调用 `notifyAppReady()`，却在当前会话的稍后时间才崩溃，自动回滚不会触发，因为包已标记为已验证。此时使用下面的第二层或第三层措施。

## 第二层 — 停止分发问题包

停止分发可以防止新设备取得问题包；已安装问题包的设备仍会继续运行，直到您发布修复版本。适用于启动正常，但后来出现功能故障、回归或严重性能下降的情况。

### 方案 A — 将灰度比例设为 0%

在控制台打开**构建** → 受影响版本 → **停止分发**，其灰度比例会设为 `0%`；也可以直接将灰度滑块调到零。

后端不会再向检测更新的设备提供该构建。已经下载或安装的设备不受影响，需要明确执行本地重置、等待启动失败自动回滚，或接收更新的修复版本。

调查期间需要阻止更多设备收到问题版本时，使用此方案。

### 方案 B — 暂停发布

在同一版本页面选择**暂停**。该构建保留在历史中，状态变为 `paused`。

后续检测更新时，后端不会再提供暂停的版本。但暂停无法取消进行中的下载，也无法移除设备上已有的包。

不要尝试向已运行 1.4.0 的设备发布 1.3.9 作为更新；更新端点会拒绝降级。应将修复后的代码发布为更高版本。

## 第三层 — 恢复受影响设备

使用 `reset()` 将一台受影响设备恢复到其 App Store 或 Play Store 二进制文件自带的更新包。适合版本能正常呈现，却使特定工作流程或设备群组出错的情况：

```ts
import { NativeUpdate } from 'native-update';

async function restoreBundledVersion() {
  await NativeUpdate.reset();
  await NativeUpdate.reload();
}
```

可以在恢复页面或受控的客服流程中提供此操作，并清楚告知应用将重新加载。如果需要恢复设备上已有的、较早且经过验证的 OTA 包，而非二进制文件自带版本，可以通过 `list()` 和 `set()` 选择。

## 会记录什么

启动失败触发的自动回滚会报告给托管后端，并计入该版本的回滚数量。灰度变更或本地 `reset()` 是不同操作；不要假定它们也会增加这个计数。

SDK 报告 `status: rollback` 时，托管服务通过 `/api/v1/analytics/install` 记录回滚。自定义后端可以实现相同契约；参见 [API 契约](/backend/api-contract)。

## 回滚之后

停止继续分发后，修复代码中的问题、提高版本号，再按正常流程发布：

```bash
# Assume 1.4.0 was bad and you rolled back to 1.3.9.
# Fix the bug, then:
yarn build
npx native-update bundle create ./dist --version 1.4.1 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.1-*.zip --key ./keys/private-*.pem
# Upload 1.4.1 via the dashboard. Devices on 1.3.9 update to 1.4.1.
```

让问题版 1.4.0 保持暂停或 0% 灰度比例，以便保留发布历史供调查。

## 回滚不会做什么

**回滚原生代码。**OTA 回滚只替换 JavaScript、CSS 和资源包。如果 1.4.0 通过提高 `min_native_version` 要求使用新版商店二进制文件，回滚到 1.3.9 并不会撤回设备上的商店版本。原生代码回归必须发布新的商店二进制文件，OTA 无法解决。

**触及离线设备。**离线设备无法接收更新的修复版本。修改服务器灰度范围也不会移除设备上正在运行的包。

**撤销已经造成的影响。**如果 1.4.0 在崩溃前向后端写入了错误数据，回滚更新包不会撤销那些写入。应根据具体事件配合数据清理。

## 验证

将灰度比例设为 0% 或暂停发布后：

```bash
curl https://your-backend.example.com/api/v1/updates/check \
  -H "X-API-Key: <test-key>" \
  -H "X-Device-ID: rollback-test-device" \
  -H "X-Current-Version: 1.3.9" \
  -H "X-Platform: android"
# → {"available":false,"message":"..."} -- the bad build is no longer served
```

如果运行 1.3.9 的设备仍被提供 1.4.0，请在控制台核对版本当前状态和灰度比例，再检查后端响应。

## 相关内容

- [SDK 参考 → Live Update → 方法 → reset](/reference/sdk/live-update/methods#reset)：恢复应用二进制文件自带的包。
- [设置最低版本](./set-an-update-floor.md)
- [管理发布渠道](./manage-channels.md)：按设备群组停止分发，而不影响其他群组。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
