---
sidebar_position: 3
title: App Review — Config
description: Field-by-field reference for AppReviewConfig — every option that controls App Review throttling, custom triggers, debug mode, and web fallback URL.
keywords: [AppReviewConfig, native-update review config, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Config

`AppReviewConfig` controls the plugin-side throttles that sit on top of the platform's own caps. Pass it under `appReview` when calling `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## Full type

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

## Field reference

### `minimumDaysSinceInstall`

| | |
|---|---|
| Type | `number` (days) |
| Required | no |
| Default | `7` |

The smallest gap between first install and the first review request made by the plugin. The default is seven days. Choose a different value based on your app's own usage pattern; the store still decides whether to display a sheet.

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| Type | `number` (days) |
| Required | no |
| Default | `90` |

The smallest gap between two plugin requests. The default is 90 days. It does not guarantee that Apple's separate display limit will allow a sheet to appear.

---

### `minimumLaunchCount`

| | |
|---|---|
| Type | `number` |
| Required | no |
| Default | `3` |

The smallest number of app launches before a prompt can fire. Filters out users who installed once and never came back.

---

### `customTriggers`

| | |
|---|---|
| Type | `string[]` |
| Required | no |
| Default | `[]` |

The configuration type accepts trigger names, but the current native review gate does not record or enforce them. Call `requestReview()` after a neutral completed workflow for every eligible user, without filtering by their rating or sentiment. For example:

```typescript
customTriggers: ['completed_workflow']
```

Then your code emits each trigger once at the right moment:

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

`customTriggers` alone does not make [`canRequestReview()`](./methods.md#canrequestreview) wait for those events in the current native implementation.

---

### `debugMode`

| | |
|---|---|
| Type | `boolean` |
| Required | no |
| Default | `false` |

When `true`, plugin-side throttles are bypassed entirely. The platform's own quotas (Apple's 3-per-365, Google's hidden quota) still apply — `debugMode` cannot subvert those.

Set to `true` in development builds, never in production:

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| Type | `string` |
| Required | recommended for cross-platform coverage |
| Default | — |

Fallback URL for platforms / scenarios where the native prompt is unavailable (web app, Huawei without GMS, jailbroken iOS without StoreKit, kiosk-mode devices). When [`requestReview()`](./methods.md#requestreview) cannot show the native sheet, the plugin opens this URL in a new tab / Safari View Controller.

Use the deep link to your store's review screen:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## Recommended production config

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

## Recommended development config

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning iOS controls the review sheet
`debugMode: true` only bypasses the **plugin's** throttles. Development builds can display the review sheet for testing; TestFlight requests have no effect. In production, the platform decides whether to display it. Do not treat a successful request as proof that the sheet appeared.
:::

---

<div className="nu-author-card">
Config reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-10</strong>. Documented by the Native Update team.
</div>
