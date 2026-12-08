---
sidebar_position: 2
title: App Review — 方法
description: native-update 中 requestReview 与 canRequestReview 的签名、返回类型和完整用法。
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update 应用内评价方法]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — 方法

这一模块有两个方法和两种返回类型。方法签名直接取自 `src/definitions.ts`。

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

这是轻量的预检查：它返回插件自身的节流条件（见[配置](./config.md)）目前是否允许请求评价。它不会询问平台评价界面是否实际出现。

**返回值：**[`CanRequestReviewResult`](#canrequestreviewresult)。

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

`canRequest` 为 `false` 时，`reason` 表明未满足哪项条件：

- `'minimumDaysSinceInstall'`：距离首次安装时间太短；
- `'minimumDaysSinceLastPrompt'`：距离上次提示时间太短；
- `'minimumLaunchCount'`：应用启动次数不足；
- `'platformNotSupported'`：平台无法显示原生评价界面，例如桌面 Web。

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

请求原生评价界面。iOS 调用 `SKStoreReviewController.requestReview`，Android 调用 `ReviewManager.launchReviewFlow`。界面是否实际展示由平台决定，两个 API 都不提供可确认展示的信号。

**返回值：**[`ReviewResult`](#reviewresult)。在原生平台上，`shown` 记录平台调用是否完成；`displayed` 是兼容别名。两者都不能确认用户实际看到了界面。

**可能抛出：**`REVIEW_NOT_SUPPORTED`（Android 缺少 Play 服务，或越狱 iOS 缺少 StoreKit）、`CONDITIONS_NOT_MET`（插件节流阻止调用，原因与 `canRequestReview()` 返回 `false` 时相同）。

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### 建议调用时机

选择适用于每位符合条件用户的中性里程碑，例如完成一项任务：

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// After a completed task, regardless of the user's rating or sentiment:
void maybeAskForReview().catch(() => {}); // review never blocks the task UI
```

不要在关键用户流程中等待评价调用。应捕获错误，使评价请求失败也不会阻止已完成的任务。

---

## 返回类型

### `ReviewResult` {#reviewresult}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `displayed` | `boolean` | 是 | 尽力提供的状态：平台调用无错误返回时为 `true`，**不**代表用户看到了界面；Apple 和 Google 都不提供该信号。 |
| `shown` | `boolean` | 原生平台 | 含义相同的原生响应字段；存在时优先使用。 |
| `error` | `string` | 否 | 平台调用失败时的人类可读错误。 |
| `reason` | `string` | 否 | `displayed: false` 的原因，取值与 [`CanRequestReviewResult.reason`](#canrequestreviewresult) 相同。 |

### `CanRequestReviewResult` {#canrequestreviewresult}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `canRequest` | `boolean` | 是 | 所有插件端节流条件均允许调用 `requestReview()` 时为 `true`。 |
| `allowed` | `boolean` | 原生平台 | 同一判断的原生响应字段；存在时优先使用。 |
| `reason` | `string` | 否 | `canRequest: false` 时指出未通过的条件。 |

---

## 常见错误

| 代码 | 触发情况 | 处理方式 |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | 缺少 Play 服务（如 Huawei、F-Droid 或无 GMS 的 Android）、iOS 缺少 StoreKit、Web 未配置 `webReviewUrl` | 在浏览器中打开 `webReviewUrl` 作为后备方案。 |
| `CONDITIONS_NOT_MET` | 插件端节流阻止调用 | 静默跳过，尊重节流规则。 |
| `QUOTA_EXCEEDED` | 某些平台在内部配额耗尽时返回 | 静默跳过，等待配额重置。 |

完整代码列表见[错误码参考](../security/error-codes.md)。

---

<div className="nu-author-card">
方法参考已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
