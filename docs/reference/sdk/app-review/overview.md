---
sidebar_position: 1
title: App Review — Overview
description: The App Review API wraps Google Play In-App Review and Apple SKStoreReviewController, with local request throttling and platform-controlled display.
keywords: [native-update app review, capacitor in-app review, SKStoreReviewController, play in-app review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Overview

**The App Review API of `native-update` requests Google Play's In-App Review on Android or `SKStoreReviewController` on iOS.** The plugin checks its local request limits first; each store then decides whether a prompt actually appears. Choose a suitable point in your app flow without conditioning the request on the user's rating or sentiment.

This page is the mental model. Follow the linked pages for the full reference:

- [Methods](./methods.md) — `requestReview()` + `canRequestReview()`
- [Config](./config.md) — `AppReviewConfig` field-by-field

## When to use App Review

| You want to… | App Review fits? | Notes |
|---|---|---|
| Ask the user to rate your app inside the app | ✅ Yes | The textbook use case. Fully native; no browser detour. |
| Send the user to write a review on the store page | ⚠️ Sometimes | Set `webReviewUrl` in [config](./config.md) for a fallback when the in-app prompt is unavailable. |
| Ask for a 5-star rating at app launch | ❌ No | Request an honest review rather than a particular score; the plugin's default install-age and launch-count checks also apply. |
| Ask after every update | ❌ No | Repeated requests can be suppressed by the plugin and the platform. |
| Ask after a completed task | ✅ Yes | Use a neutral milestone that applies to all users; do not filter by a prior positive rating or survey answer. |

## Platform behaviour matrix

| Aspect | Android (Play In-App Review) | iOS (`SKStoreReviewController`) |
|---|---|---|
| Native prompt UI | Yes (overlay sheet inside your app) | Yes (modal sheet inside your app) |
| Platform-enforced rate limit | Google controls whether the prompt displays; the API does not expose a quota count. | iOS controls whether the prompt displays. The plugin also applies a local request limit. |
| Whether the prompt actually displayed | **Not knowable** — Play's API never tells you whether the user saw it | Same — Apple's API doesn't surface "did it show?" either |
| Test in dev | Play-distributed test build on a real device | Development build on a real device; the OS still controls display |
| Web fallback | Open `webReviewUrl` in a new tab | Open `webReviewUrl` in a new tab |

The "did it show?" gap is the most common source of confusion. Both platforms hide whether the prompt was actually displayed. The native result's `shown` field (`displayed` is a compatibility alias) means the platform request completed; it does not prove a sheet appeared.

## Request limits

The native plugin tracks its own requests and limits them to three within a 365-day window. The platform can suppress a request independently, and its API does not tell the app whether a sheet appeared. Treat the plugin count as requests, not confirmed displays.

Call `requestReview()` after a neutral milestone, such as finishing a task. Apply the same eligibility rule regardless of whether the user expressed positive or negative feedback.

## Default throttling on top

Even with platform-enforced caps, the plugin layers its own throttling so you do not need to write it yourself. Defaults — overridable via [config](./config.md):

| Throttle | Default | Rationale |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | The native plugin waits for some use before requesting a review. |
| `minimumDaysSinceLastPrompt` | `90` | The native plugin spaces its own requests. |
| `minimumLaunchCount` | `3` | Filter out users who installed and immediately bounced. |

[`canRequestReview()`](./methods.md#canrequestreview) returns an object with `allowed: false` and `canRequest: false` if a native gate is not met. Check that result before calling `requestReview()`.

## Mental model

```mermaid
sequenceDiagram
    participant App as Your Capacitor app
    participant SDK as native-update SDK
    participant Plat as Play / iOS
    Note over App: User completes a neutral milestone
    App->>SDK: canRequestReview()
    alt All gates passed
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: launch native prompt
        Plat-->>SDK: opaque "OK" (no display signal)
        SDK-->>App: { shown: true, displayed: true }
    else Throttled
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## What every App Review flow needs

1. **A neutral trigger.** Do not call on every launch, route change or timer. Request after a completed task, without screening users by sentiment or rating.
2. **`canRequestReview()` first.** Check its `allowed` field (or `canRequest` compatibility alias) and skip the native call when it is false.
3. **A web fallback (`webReviewUrl`).** For platforms / scenarios where the in-app prompt is not available (web, kiosk apps, devices without Play Services).

## Frequently asked questions

### How do I test it in development?

**Android**: Use a Play-distributed test build on a real device. **iOS**: Use a development build on a real device; a successful request still does not confirm that a sheet was displayed. `debugMode: true` in [config](./config.md) bypasses the plugin's own throttles in development, not the platform's rules.

### Why isn't the prompt showing on my device?

Most common reasons:
1. You called it within 7 days of install (default `minimumDaysSinceInstall`).
2. The plugin's local request limit has been reached, or the platform suppresses the sheet.
3. Play Services not installed (Android emulator without GMS, Huawei, F-Droid).
4. The user has explicitly disabled in-app review in their device settings.

The plugin may return `shown: true` when the native call succeeds, but it cannot detect whether the sheet appeared.

### Can I show a custom in-app rating UI before the native prompt?

You can collect feedback separately, but do not use a thumbs-up, NPS score or other sentiment answer to decide who receives the native review request. Use the same neutral eligibility rule for everyone.

### Does this affect my App Store / Play Store listing review count?

The native prompt is the same one that posts a review to the store listing. A prompt → a 5-star tap → a review on your listing. That's the whole point.

### What's the relationship to the App Update API?

They're independent. App Review prompts the user to **rate** the current binary. App Update prompts the user to **update** to a newer binary. Both can fire in the same session if appropriate; they share no state.

### Can I localise the prompt?

The native prompt UI is localised by the OS based on the device's primary language — you do not need to provide translations.

---

<div className="nu-author-card">
Reference pages by the Native Update team. Source of truth: <code>src/definitions.ts</code> in the plugin repo.
</div>
