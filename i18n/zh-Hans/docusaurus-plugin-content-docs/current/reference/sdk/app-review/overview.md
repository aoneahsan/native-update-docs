---
sidebar_position: 1
title: App Review — 概览
description: App Review 封装 Google Play In-App Review 和 Apple SKStoreReviewController，并提供本地请求节流；评价界面是否显示由平台决定。
keywords: [native-update 应用内评价, capacitor 应用内评价, SKStoreReviewController, play 应用内评价, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — 概览

**`native-update` 的 App Review API 在 Android 上请求 Google Play 应用内评价，在 iOS 上请求 `SKStoreReviewController`。**插件先检查本地请求限制，再由商店决定提示是否真正出现。应在应用流程的合适时机请求，不要根据用户的评分或情绪筛选。

本页介绍工作方式；完整参考见：

- [方法](./methods.md)：`requestReview()` 和 `canRequestReview()`；
- [配置](./config.md)：`AppReviewConfig` 各字段。

## 何时使用 App Review

| 您希望…… | 是否适合 | 说明 |
|---|---|---|
| 在应用内邀请用户评价 | ✅ 适合 | 标准用途，使用原生界面，无需跳转浏览器。 |
| 引导用户到商店页面撰写评价 | ⚠️ 有时适合 | 原生提示不可用时，可通过[配置](./config.md)中的 `webReviewUrl` 后备链接处理。 |
| 启动应用时索要五星评价 | ❌ 不适合 | 应邀请用户诚实评价，而非指定分数；默认的安装天数和启动次数门槛也会生效。 |
| 每次更新后都请求评价 | ❌ 不适合 | 插件和平台可能抑制重复请求。 |
| 完成任务后请求评价 | ✅ 适合 | 使用对所有用户一致的中性里程碑，不按先前的好评或问卷答案筛选。 |

## 平台行为

| 项目 | Android（Play In-App Review） | iOS（`SKStoreReviewController`） |
|---|---|---|
| 原生提示界面 | 有，覆盖在应用内 | 有，应用内模态界面 |
| 平台限制 | Google 决定是否显示，API 不公开配额次数。 | iOS 决定是否显示，插件也限制本地请求。 |
| 能否知道提示实际显示 | **不能**，Play API 不告诉应用用户是否看到 | 同样不能，Apple API 不提供此信号 |
| 开发时测试 | 真实设备上的 Play 分发测试构建 | 真实设备上的开发构建；仍由系统控制展示 |
| Web 后备方式 | 新标签页打开 `webReviewUrl` | 新标签页打开 `webReviewUrl` |

「是否真的显示」是最常见的疑问。两个平台都隐藏这一结果。原生响应的 `shown`（`displayed` 是兼容别名）仅表示平台请求已完成，不能证明评价界面出现。

## 请求次数限制

原生插件记录自身请求，在 365 天内最多允许三次。平台可独立抑制请求，而其 API 不会告知应用界面是否出现。因此，插件计数是请求次数，不是实际展示次数。

在完成任务等中性里程碑后调用 `requestReview()`。无论用户表达的是正面还是负面反馈，都应采用相同的资格规则。

## 额外默认节流

即使平台自身有限制，插件仍提供可通过[配置](./config.md)覆盖的节流：

| 条件 | 默认值 | 作用 |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | 使用一段时间后再请求评价。 |
| `minimumDaysSinceLastPrompt` | `90` | 拉开插件请求之间的间隔。 |
| `minimumLaunchCount` | `3` | 避免向安装后很少使用的用户提示。 |

原生门槛未满足时，[`canRequestReview()`](./methods.md#canrequestreview) 返回 `allowed: false` 和 `canRequest: false`。调用 `requestReview()` 前先检查。

## 流程图

```mermaid
sequenceDiagram
    participant App as 您的 Capacitor 应用
    participant SDK as native-update SDK
    participant Plat as Play / iOS
    Note over App: 用户完成一项中性任务
    App->>SDK: canRequestReview()
    alt 所有条件满足
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: 请求原生评价提示
        Plat-->>SDK: 不透明的「OK」（无展示信号）
        SDK-->>App: { shown: true, displayed: true }
    else 请求被节流
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## 每个评价流程都需要

1. **中性触发点。**不要在每次启动、路由变化或定时器触发时请求。应在完成任务后请求，不按情绪或评分筛选用户。
2. **先调用 `canRequestReview()`。**检查 `allowed`（或兼容别名 `canRequest`），为 `false` 时跳过原生调用。
3. **Web 后备链接 `webReviewUrl`。**供 Web、自助终端、没有 Play 服务等原生提示不可用的场景使用。

## 常见问题

### 开发时如何测试？

**Android：**在真实设备上使用通过 Play 分发的测试构建。**iOS：**在真实设备上使用开发构建；请求成功仍不代表界面已显示。[配置](./config.md)中的 `debugMode: true` 只跳过开发时插件自身的节流，不会绕过平台规则。

### 为什么设备没有出现提示？

常见原因：

1. 安装未满 7 天（默认 `minimumDaysSinceInstall`）。
2. 插件本地请求上限已到，或平台抑制了界面。
3. 设备没有 Play 服务，例如无 GMS 的 Android 模拟器、Huawei 或 F-Droid 安装。
4. 用户在设备设置中关闭了应用内评价。

即使原生调用成功，插件可能返回 `shown: true`，但无法判断界面是否出现。

### 可以先显示自定义评分界面吗？

可以另行收集反馈，但不要根据点赞、NPS 分数或其他情绪答案决定谁能收到原生评价请求。所有用户应遵守相同的中性资格规则。

### 会影响商店页面的评价数量吗？

原生提示就是提交到商店页面的评价入口。用户若通过它提交评价，评价会进入应用的商店页面。

### 与 App Update API 有什么关系？

两者独立。App Review 邀请用户**评价**当前二进制版本；App Update 邀请用户**升级**到更新版本。合适时它们可以在同一会话中使用，但不共享状态。

### 能本地化系统提示吗？

原生提示由操作系统按设备主要语言本地化，无需您自行翻译。

---

<div className="nu-author-card">
参考页由 Native Update 团队编写；源码依据是插件仓库中的 <code>src/definitions.ts</code>。
</div>
