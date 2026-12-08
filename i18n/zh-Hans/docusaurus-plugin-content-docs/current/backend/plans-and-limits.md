---
sidebar_position: 2
title: 方案限制与更新交付
description: 托管服务账户超过应用数或月活跃设备数限制时会怎样；7 天宽限期后如何暂停交付，以及应用用户会看到什么。
keywords: [native-update plans, monthly active users limit, ota update paused, billing hold, native-update held]
last_update:
  date: 2026-10-26
  author: Native Update team
---

# 方案限制与更新交付

Native Update 托管服务有三种方案。Free 包含全部功能，限制为 30 个应用和 5,000 位每月活跃用户；Pro 和 Team 提高了限制。当前价格与额度见[价格页面](https://nativeupdate.aoneahsan.com/pricing)。每月活跃用户指当月检查过更新的不同设备。

本页只说明托管服务。您自建的服务器不会发送这里所述的限制响应。

## 账户超额时

服务每天比较一次账户用量与方案的应用数、月活跃用户数限制。

**从超额首日起：**

- 新上传、版本提升和扩大分批比例会被拒绝，返回 HTTP `402`，代码为 `PLAN_LIMIT`。仍可缩小比例或暂停发布。
- 设备继续运行已有版本，正在进行的分批发布也继续交付。
- 您会收到邮件；账单页面显示交付暂停日期。

**超额 7 天后：**更新交付暂停。设备会知道有更新，但在您升级方案或用量重新低于限制前，不会收到更新包。应用继续运行已有版本。账户恢复到方案额度内后，设备在下一次检查时恢复接收。

付费方案结束后，账户回到 Free。数据不会删除。如果此时超过 Free 限制，适用相同流程。

## 应用用户会看到什么？

从插件 4.2.0 起，`checkForUpdate()` 和 `getLatest()` 会报告暂停状态，您可以说明为何承诺的更新尚未到达：

```ts
const result = await NativeUpdate.checkForUpdate();

if (result.held) {
  // 有较新版本（result.latestVersion），但开发者账户的交付已暂停。
  showBanner(result.heldMessage);
}
```

暂停期间 `available` 保持为 `false`，因此不会下载。较旧的插件把同一响应视为“没有更新”。传输格式见 [API 契约](./api-contract.md)。
