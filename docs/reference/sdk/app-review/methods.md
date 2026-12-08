---
sidebar_position: 2
title: App Review — Methods
description: Reference for the two App Review API methods in native-update — requestReview and canRequestReview. Includes signatures, return types (ReviewResult and CanRequestReviewResult), and a complete usage pattern.
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update app review methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Methods

Two methods, two return types. Signatures verbatim from `src/definitions.ts`.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

Cheap pre-flight check. Returns whether the plugin's own throttles ([config](./config.md)) currently allow a review request. It does not ask the platform whether a sheet would actually appear.

**Returns** [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

When `canRequest` is `false`, the `reason` field tells you which gate failed:
- `'minimumDaysSinceInstall'` — too soon since first install
- `'minimumDaysSinceLastPrompt'` — too soon since the last prompt
- `'minimumLaunchCount'` — too few app launches
- `'platformNotSupported'` — the platform cannot show a native prompt (e.g. desktop web)

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

Triggers the native review sheet. Calls `SKStoreReviewController.requestReview` on iOS and `ReviewManager.launchReviewFlow` on Android. The platform decides whether the user actually sees a sheet — neither API exposes that signal.

**Returns** [`ReviewResult`](#reviewresult). On native platforms, `shown` records whether the platform call completed; `displayed` is a compatibility alias. Neither field confirms that the sheet was visible.

**Throws** `REVIEW_NOT_SUPPORTED` (Play Services missing on Android, jailbroken iOS without StoreKit), `CONDITIONS_NOT_MET` (plugin-side throttle blocked the call — same reasons `canRequestReview()` returns `false`).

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

### Recommended call site

After a neutral milestone that applies to every eligible user, such as completing a task:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// After a completed task, regardless of the user's rating or sentiment:
void maybeAskForReview().catch(() => {}); // review never blocks the task UI
```

Do not wait for a review call inside a critical user flow. Catch errors so a failed review request does not block the completed task.

---

## Return types

### `ReviewResult` {#reviewresult}

| Field | Type | Required | Description |
|---|---|---|---|
| `displayed` | `boolean` | yes | Best-effort. `true` when the platform call returned without error. **Not** a confirmation that the user saw the sheet — neither Apple nor Google exposes that signal. |
| `shown` | `boolean` | native | Native wire field with the same best-effort meaning; use this first when present. |
| `error` | `string` | no | Human-readable error if the platform call failed. |
| `reason` | `string` | no | If `displayed: false`, why. Same set of values as [`CanRequestReviewResult.reason`](#canrequestreviewresult). |

### `CanRequestReviewResult` {#canrequestreviewresult}

| Field | Type | Required | Description |
|---|---|---|---|
| `canRequest` | `boolean` | yes | `true` if all plugin-side throttles currently allow `requestReview()`. |
| `allowed` | `boolean` | native | Native wire field for the same gate; use this first when present. |
| `reason` | `string` | no | When `canRequest: false`, identifies which gate failed. |

---

## Common errors

| Code | When | What to do |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Services missing (Huawei, F-Droid, no-GMS Android), iOS without StoreKit, web without `webReviewUrl` | Fall back to opening `webReviewUrl` in a browser. |
| `CONDITIONS_NOT_MET` | Plugin-side throttle blocked the call | Skip silently; respect the throttle. |
| `QUOTA_EXCEEDED` | Some platforms surface this when their internal cap is exhausted | Skip silently; quota resets eventually. |

The full code list is in the [error code reference](../security/error-codes.md).

---

<div className="nu-author-card">
Method reference verified against <code>src/definitions.ts</code> in the plugin repo as of <strong>2026-05-10</strong>. Documented by the Native Update team.
</div>
