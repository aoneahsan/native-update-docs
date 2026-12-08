---
sidebar_position: 8
title: monitor — Read deployment stats once
description: native-update monitor reads the /api/stats route of a backend you run, prints the current version, channel, downloads, active installs and recent activity once, and exits.
keywords: [native-update monitor, ota deployment stats, capacitor update stats cli, native-update self-hosted backend]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — Read deployment stats from your own backend

**`native-update monitor` reads the `/api/stats` route of a backend you run, prints the current version, channel, total and today's downloads, active installs and recent activity, and exits.** Run it again for fresh numbers.

The route is yours to serve, in the shape below. The hosted service, `native-update server start` and the `backend create` templates have no `/api/stats` route; on the hosted service the dashboard shows these numbers and updates itself as builds and jobs move.

The command is read-only: one HTTP `GET`, output to your terminal, exit code `0` on success and `1` on any failure.

## Synopsis

```bash
npx native-update monitor --server <url> [options]
```

## Flags

| Flag | Required | Default | Description |
|---|---|---|---|
| `-s, --server <url>` | **Yes** | — | Backend base URL. The command appends `/api/stats`. |
| `-k, --key <key>` | No | — | API key, sent as `Authorization: Bearer <key>`. Needed when your backend protects `/api/stats`. |
| `-h, --help` | — | — | Print help and exit. |

## Examples

### A backend on your machine

```bash
npx native-update monitor --server http://localhost:3000
```

### A protected production backend

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

The `Authorization: Bearer …` header is sent only when `--key` is passed.

## What it prints

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

The numbers, channel and activity are whatever your backend returns. The recent-activity block appears only when the list has entries.

## The `/api/stats` response shape

Every field is optional: a missing version prints `N/A`, a missing channel `production`, a missing count `0`.

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

## Why it reads once

Until version 5.0.3, `monitor` asked again every five seconds. A timer is late by up to its interval and costs every open terminal all day, so from 5.0.4 the command reads once. When you want numbers that change as releases happen, the hosted dashboard re-reads the moment the service announces a change.

## Common errors

| Error | Cause | Fix |
|---|---|---|
| `Error: --server URL is required` | `--server` is missing. | Pass it: `--server https://your-backend.example.com`. |
| `<url> has no /api/stats route.` | The backend answered 404. The hosted service, `server start` and the `backend create` templates have no such route. | Serve the route from your backend, or use the hosted dashboard. |
| `Could not read the statistics: fetch failed` | Network error, DNS failure, unreachable server or a TLS failure. | Check the URL; `curl` it from the same machine. |
| `Could not read the statistics: the server answered 401` | The backend wants a key and `--key` is missing or wrong. | Pass `--key <api-key>`. |
| `Could not read the statistics: the server answered 500` | Backend error. | Read the backend's logs. |

## Notes and limitations

- **One route.** The CLI reads `/api/stats` only; no flag changes the path.
- **No filtering.** Numbers per channel need your backend to accept a filter such as `/api/stats?channel=staging`; the CLI has no `--channel` flag.
- **Colour.** Set `NO_COLOR=1` to print without colours.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
