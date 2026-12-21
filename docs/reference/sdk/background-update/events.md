---
sidebar_position: 4
title: Background Update — Events
description: "The events native-update emits when a scheduled background check finishes, and when an update notification is shown, tapped or dismissed by the user."
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update background events]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — Events

The native background workers check availability. They do not download, stage, or apply a Live Update bundle. These events are observations from the native code; a JavaScript listener is only available while the app's WebView and bridge are running. A worker can run while the app is closed, so **do not use an event listener as the only record of a background result**. Check again when the app opens.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

The type includes `checking`, `downloading`, and `installing` statuses, but the current Android and iOS background workers only emit a terminal `completed` or `failed` status. They send `percent: 100` with that event; it is not download progress.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

Subscribe while the app is running if you need diagnostics:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

The worker may run without a mounted WebView. A listener registered at a previous launch is not recreated inside a closed app. For an immediate foreground result, use `checkForUpdate()`; for scheduled work, use the native notification and inspect status when the app resumes.

## `backgroundUpdateNotification`

The native notification manager emits `shown` when it posts an update-available notification. A notification action may emit `tapped` or `dismissed` when the app bridge is active. The event does not mean a bundle was downloaded.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

On that screen, check availability again and run your explicit foreground download and apply flow. `applyUpdate()` requires a selected downloaded bundle; calling it without a bundle after a background check is not a valid install flow. The OS can deliver a notification without delivering an event to a closed WebView, so handle app launch and resume independently of this listener.

<div className="nu-author-card">
Event shapes are defined in <code>src/definitions.ts</code>; native behavior was checked against the Android and iOS workers on <strong>2026-12-02</strong>.
</div>
