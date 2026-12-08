---
sidebar_position: 3
title: App Review — 配置
description: AppReviewConfig 字段参考：控制评价请求节流、自定义触发器、调试模式和 Web 后备链接。
keywords: [AppReviewConfig, native-update 评价配置, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — 配置

`AppReviewConfig` 控制叠加在平台自身限制之上的插件端节流条件。调用 `NativeUpdate.initialize()` 时，将它传入 `appReview`。

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## 完整类型

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

---

## 字段说明

### `minimumDaysSinceInstall`

| | |
|---|---|
| 类型 | `number`（天） |
| 必填 | 否 |
| 默认值 | `7` |

首次安装到第一次评价提示之间的最短间隔。Apple 的[人机界面指南](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews)建议安装后第一周内不要提示；默认值遵循这一建议。使用周期很短的工具应用可调低；对习惯养成或健身应用，如果 7 天仍太早，可调高。

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| 类型 | `number`（天） |
| 必填 | 否 |
| 默认值 | `90` |

两次插件请求之间的最短间隔，默认 90 天。它不能保证 Apple 独立的展示次数限制会允许评价界面出现。

---

### `minimumLaunchCount`

| | |
|---|---|
| 类型 | `number` |
| 必填 | 否 |
| 默认值 | `3` |

请求评价前应用至少启动的次数，用于排除仅安装一次便不再使用的用户。

---

### `customTriggers`

| | |
|---|---|
| 类型 | `string[]` |
| 必填 | 否 |
| 默认值 | `[]` |

配置类型接受触发器名称，但当前原生评价门槛不会记录或执行它们。应在每位符合条件的用户完成中性的工作流程后调用 `requestReview()`，不要按评分或情绪筛选。例如：

```typescript
customTriggers: ['completed_workflow']
```

然后由您的代码在适当时机记录该触发器：

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

仅设置 `customTriggers` 不会让当前原生实现中的 [`canRequestReview()`](./methods.md#canrequestreview) 等待这些事件。

---

### `debugMode`

| | |
|---|---|
| 类型 | `boolean` |
| 必填 | 否 |
| 默认值 | `false` |

设为 `true` 时，完全跳过插件端节流。平台自己的配额（Apple 每 365 天最多 3 次、Google 不公开的配额）仍然有效；`debugMode` 无法绕过它们。

仅在开发构建中设为 `true`，生产环境不要启用：

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| 类型 | `string` |
| 必填 | 建议配置，以覆盖更多平台 |
| 默认值 | — |

原生评价提示不可用时的后备 URL，例如 Web 应用、没有 GMS 的 Huawei 设备、缺少 StoreKit 的越狱 iOS 设备或自助终端。[`requestReview()`](./methods.md#requestreview) 无法显示原生界面时，插件会在新标签页或 Safari View Controller 中打开此 URL。

使用应用商店评价页面的深层链接：

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## 建议的生产配置

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // Call after a neutral completed task for each eligible user.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## 建议的开发配置

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning iOS 决定是否显示评价面板
`debugMode: true` 只跳过**插件**的节流条件。开发构建可以显示评价面板供测试；TestFlight 中的请求不会显示面板。生产环境由平台决定是否显示。调用成功不能证明用户看到了评价面板。
:::

---

<div className="nu-author-card">
配置参考已于 <strong>2026-05-10</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
