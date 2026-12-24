---
sidebar_position: 9
title: "Move to the new API address"
description: "The Native Update server is now at api.nativeupdate.com. The old address still answers. What to change in your app, your scripts and your AI apps, and when."
keywords: [native-update api address, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# Move to the new API address

On 24 December 2026 our server moved to `https://api.nativeupdate.com`. The one before it, `https://nativeupdatebe.aoneahsan.com`, still answers every request, so an app you shipped last year keeps getting its updates today.

We do want to switch the old one off one day. That happens only after a full month in which nobody has called it, and your dashboard tells you if something of yours still does.

## What changes, and what doesn't

| Where you set it | Old | New |
|---|---|---|
| `serverUrl` in your app | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, if you use it | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` or `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| Management API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| AI apps (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

App IDs, API keys, access tokens and signing keys stay as they are. So do your webhooks: we call you, and the signature is made the same way.

## Your app

Change `serverUrl`. If you set `allowedHosts`, change it in the same release, because bundles download from the address your app calls.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

Ship it with your next store release, or send it as a live update. For a live update, let it apply on the next start rather than mid-session: the configuration is locked once `initialize()` has run.

People who don't update stay on the old address, and it keeps working for them.

## Scripts and the CLI

If you never set a server, update `native-update` and you're done: the CLI's default is the new address. If you did set one, change `NATIVE_UPDATE_SERVER` or `--server`. The CLI prints one line to stderr while it still points at the old address, so output you parse doesn't change.

## AI apps

Remove Native Update from Claude, ChatGPT or Cursor, then add it again with the new address. [Connect an AI app](../developers/assistants.md) has the steps for each.

## How can I tell it worked?

Every answer from the old address carries a `Deprecation` header and a `Link` to the same path on the new one. The new address sends neither.
