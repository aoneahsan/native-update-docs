---
title: AI Integration Guide
description: "A quick reference for AI coding agents integrating native-update into an app: install, configure, the update flow, signing and the calls that matter most."
sidebar_position: 9
mdx:
  format: md
---


Quick reference for AI development agents (Claude Code, Cursor, Copilot, etc.) to integrate native-update into Capacitor projects.

## Installation

```bash
yarn add native-update
```

## Core Concepts

Native Update provides five main feature areas:
1. **Live Updates (OTA)** - Deploy JS/HTML/CSS updates without app store approval
2. **App Updates** - Native app store update management (Google Play, App Store)
3. **App Reviews** - In-app review prompts
4. **Background Update** - Scheduled native availability checks and optional notifications
5. **Update Floor** - The lowest version each platform still accepts; below it the app updates itself, then shows a notice, and in block mode a full-screen block

## Quick Start

### Basic Setup

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID issued by the dashboard; not the native package ID
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### Live Updates (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### App Store Updates

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

### App Reviews

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### Update Floor (layer 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: name no limit
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

The floor is set per app and platform on the server (`npx native-update floor set <app> --platform android --min-version 1.16.0`). Web always gets `allow`. Below the floor the plugin runs Play's immediate update and an OTA check by itself, waits up to `firstRunWaitMinutes` (10) on the first run, then reports `notice`; at `graceStarts` (3) counted starts `mode: 'block'` reports `block`. For a Tauri window or a browser extension, import `createUpdateFloor` from `native-update/update-floor` (no Capacitor import) with `tauriUpdateStep` / `extensionUpdateStep`; extensions count `extensionGraceDays` (7) instead of starts. Wire format: `docs/protocol/CLIENT-PROTOCOL.md` section 6.

**What to print.** `opensLeft` is how many more times the app opens before it blocks. It is `null` in observe mode, which never blocks: say that an update is due and name no limit. `startsLeft` also counts in observe mode, and its last start is the one that blocks. For an extension, name `daysLeft` only when `mode` is `block`.

**Extensions and Tauri windows.** Install [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` or `/extension`): it reads at the right moments and hands you what to draw. To drive the client yourself from this package, pass your own page as the third argument, `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` or `tauriUpdateNow(updater, openUrl, downloadUrl)`. It opens when the server has no store link; without either, Update Now has nothing to open.

**Content-Security-Policy.** A `Content-Security-Policy` tag inside your built `index.html` applies in the installed app too. When its `connect-src` leaves out your `serverUrl` host, the floor can't be read and nobody sees a notice, while OTA updates keep working because they go through native code. Check the build with `npx native-update floor check-policy dist` (add `--server-url` when you host the server yourself).

## API Reference

### Live Update Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `sync(options?)` | Check for updates on Android and iOS; use explicit download and apply methods | `Promise<SyncResult>` |
| `download(options)` | Download specific version | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | Make a bundle the app's bundle: `'now'` (default) switches at once, `'next-start'` (4.4.5+) stages it for the next cold start | `Promise<void>` |
| `reload()` | Reload app with current bundle | `Promise<void>` |
| `reset()` | Reset to original bundle | `Promise<void>` |
| `current()` | Get current bundle info | `Promise<BundleInfo>` |
| `list()` | List all downloaded bundles | `Promise<BundleInfo[]>` |
| `delete(options)` | Delete bundles | `Promise<void>` |
| `notifyAppReady()` | Mark update as stable | `Promise<void>` |
| `getLatest()` | Check for latest version | `Promise<LatestVersion>` |
| `setChannel(channel)` | Switch update channel | `Promise<void>` |
| `setUpdateUrl(url)` | Deprecated no-op; use reset + reinitialize | `Promise<void>` |

### App Update Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `getAppUpdateInfo()` | Get app store update info | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | Force immediate update | `Promise<void>` |
| `startFlexibleUpdate()` | Start background download | `Promise<void>` |
| `completeFlexibleUpdate()` | Install downloaded update | `Promise<void>` |
| `openAppStore(options?)` | Open app store page | `Promise<void>` |

### App Review Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `requestReview()` | Request in-app review | `Promise<ReviewResult>` |
| `canRequestReview()` | Check review eligibility | `Promise<CanRequestReviewResult>` |

### Update Floor Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `checkUpdateFloor({ trigger })` | Read the floor and decide; `trigger` is `cold-start` or `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | The last decision, without a request | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | Hide the notice until the next start (never the block) | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | Open the store page for the update | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | Forget the stored floor state (testing) | `Promise<void>` |

## Configuration Options

`configure()` takes a nested `UpdateConfig` — one optional section per feature:

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

See the full field list for every section in `src/definitions.ts` or the
[Configuration Guide](https://docs.nativeupdate.com/reference/sdk/core/config/).

## Event Listeners

Available events (see `src/definitions.ts` for payload types):

| Event | Fires when |
|-------|------------|
| `downloadProgress` | OTA bundle download progresses (`{ percent, bytesDownloaded, totalBytes, bundleId }`) |
| `updateStateChanged` | An OTA bundle changes state (pending → downloading → ready → active/failed) |
| `backgroundUpdateProgress` | A background update advances through its phases |
| `backgroundUpdateNotification` | A background-update notification is shown/tapped |
| `appUpdateStateChanged` / `appUpdateProgress` | Native app-store update state/progress changes |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | App-store update lifecycle |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | User interacted with an app-update notification |
| `updateFloorChanged` | The update floor decided again (`UpdateFloorStatus`: `verdict`, `opensLeft`, `startsLeft`, `daysLeft`, `noticeDismissed`, …) |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## Update Channels

| Channel | Typical use |
|---------|-------------|
| `development` | Internal builds and test bundles |
| `staging` | Release validation |
| `production` | Live users |

Channel names do not set an automatic check interval or install policy. The native app chooses when to call `checkForUpdate()`, `downloadUpdate()`, and `applyUpdate()`.

## Backend Requirements

Easiest path: use the hosted backend at [nativeupdate.com](https://nativeupdate.com)
(free dashboard — register the app, upload bundles, get the `serverUrl` + API key).
Running your own server instead? It must implement this contract
(full spec: [server requirements](https://docs.nativeupdate.com/backend/overview/)):

### GET {serverUrl}/v1/updates/check?channel={channel}

Request headers sent by the plugin: `X-API-Key`, `X-Device-ID`,
`X-Current-Version`, `X-Platform` (and `X-App-Version` when known). Native
builds also send client-identity headers (`X-Android-Package`,
`X-Android-Cert-Sha256`/`-Sha1`, `X-Ios-Bundle-Id`) — see "Lock your API key to
your clients" below.

Response — `200` with `available: false` when there is no update, `200` with:

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` must be an HTTPS URL that returns the bundle zip.

The update floor adds three device routes on the same key: `GET /v1/update-floor?platform=` answering `{"floor": {...}}` or `{"floor": null}`, and `POST /v1/update-floor/reports` and `/v1/update-floor/recovered`. A server without them leaves every app at `allow`. Shapes: `docs/protocol/CLIENT-PROTOCOL.md` section 6.

## Lock your API key to your clients (restrictions)

The `nu_app_…` API key is meant to ship **inside** your app — you do not need
your own backend just to hide it. In the dashboard (**Apps → API Keys →
Restrictions**) you can lock each key to the clients that may use it:

- **Web** — allowed origins (exact `https://app.example.com` or a
  `https://*.example.com` wildcard). Browsers attach an `Origin` header, so
  your web app can call the update API directly. A non-browser client can forge
  that header; an origin restriction limits ordinary browser use but is not
  proof of a caller's identity. The `/v1/*` API permits CORS; the per-key
  restriction performs the server-side check.
- **Android** — allowed apps by package name + signing-cert SHA-256/SHA-1
  (`keytool -list -printcert`; add both your upload key and the Play App
  Signing cert).
- **iOS** — allowed apps by bundle identifier.

A key with **no** restrictions works from anywhere (default). A restricted key
that a client doesn't satisfy gets `403 { error: { code:
"API_KEY_RESTRICTED", … } }`.

The plugin sends the needed headers automatically on native update checks. If
you run your **own** fetch, read the identity first and attach the headers:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**Requirements & honesty:** Android/iOS restrictions only take effect for apps
built with **native-update ≥ 3.2.0** (older builds send no identity and are
blocked by an Android/iOS restriction — web restrictions work with any version).
The native identity headers are **client-attested** (parity with Google Maps
API-key app restrictions): they stop cross-site/casual key reuse and quota
abuse, not a determined attacker replaying headers by hand. Only the web
`Origin` header is browser-controlled in browsers, but can be forged outside
them.

## CLI Tools

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

Upload the resulting bundle through the dashboard, the public management API, or
the `deploy` command below.

## Public Management API (access tokens)

Everything the dashboard does — create and configure apps, mint and rotate API
keys, manage a signing key, back up a keystore, upload a bundle, publish,
promote, adjust rollout — is also an HTTP API. Use it to run an app's whole
lifecycle from CI, a script, or an agent.

**Two token families. They are not interchangeable.**

| Token | Prefix | Used by | Where it may live |
|---|---|---|---|
| App API key | `nu_app_…` | The plugin in your app (`/api/v1/updates/check`) | Ships in the app. Lock it down with client restrictions. |
| **Access token** | `nu_pat_…` | **You / CI / an agent** (`/api/public/v1/*`) | **Server or CI secret only — NEVER a browser or a repo.** |

An access token is a user-level secret with no origin restrictions. Anyone
holding it can manage the apps it is scoped to. Treat it like a password.

**Create one:** dashboard → **Access Tokens** → *New token*. Tick the specific
apps it may manage, or turn on **All apps** to cover every app you own (existing
and any created later). Grant the delete permissions (builds, apps, keys) only
if you need them. Copy the token anytime from that page.

**Access tokens are dashboard-only.** There is no endpoint to create, rotate, or
delete a token — a leaked token can never mint another token or widen its reach.
`GET /token` reports `all_apps` and the token's app list.

### Authenticate

```
Authorization: Bearer nu_pat_…
```

Base URL: `https://api.nativeupdate.com/api/public/v1`
(`X-Access-Token: nu_pat_…` also works if your transport owns `Authorization`.)

**Start here.** `GET /token` tells an agent who it is and what it may touch, so
it never has to guess an app id:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### Endpoints

`{app}` accepts the numeric id **or** the string `app_id` (a server-generated UUID, for example `550e8400-e29b-41d4-a716-446655440000`).

| Method | Path | Does |
|---|---|---|
| GET | `/token` | What this token is, its `all_apps` flag, and which apps it manages |
| GET · POST | `/apps` | List apps · **create an app** (auto-attached to a scoped token) |
| GET · PATCH · DELETE | `/apps/{app}` | App details · edit (name/platform/description) · delete (needs `apps.delete`, cascades) |
| GET · POST | `/apps/{app}/api-keys` | List keys (safe fields) · mint a key (returns `plaintext_key` once; max 3 active) |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | Key details · delete (needs `keys.delete`) |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | New secret · re-read plaintext (409 `PLAINTEXT_UNAVAILABLE` for legacy keys) |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Set origins/android/ios; empty body clears (unrestricted) |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | Disable now · mark for retirement |
| GET · POST | `/apps/{app}/signing-key` | Public key + fingerprint (`{configured:false}` if none) · create (409 `SIGNING_KEY_EXISTS`) |
| POST | `/apps/{app}/signing-key/rotate` | Rotate (409 `NO_ACTIVE_SIGNING_KEY` if none) |
| GET · POST · DELETE | `/apps/{app}/keystore` | Backup metadata · upload/replace a `.zip` (≤10 MB, private) · delete |
| GET | `/apps/{app}/keystore/download` | Stream the `.zip` back (`application/zip`, never a public URL) |
| GET | `/apps/{app}/builds` | Builds; filter `?channel=` `?status=` |
| GET | `/apps/{app}/builds/{build}` | Build details |
| POST | `/apps/{app}/builds` | **Upload a bundle — queued, returns 202** (`mandatory` flag supported) |
| PATCH | `/apps/{app}/builds/{build}` | Set `status`, `release_notes`, `mandatory` (→active on a not-ready build = 422 `BUILD_NOT_READY`) |
| POST | `/apps/{app}/builds/{build}/promote` | Copy into another channel (`target_channel`) |
| PATCH | `/apps/{app}/builds/{build}/rollout` | Set `rollout_percentage` (0 halts) and/or `enabled` (pause/resume) |
| DELETE | `/apps/{app}/builds/{build}` | Delete — needs the `builds.delete` permission |
| GET · PUT | `/apps/{app}/update-floor` | Every platform's floor with its stuck devices · set one platform (`platform` + any of `min_version`, `min_version_code`, `mode`, `first_run_wait_minutes`, `grace_starts`, `extension_grace_days`, `store_url`; left out keeps, `null` clears) |
| GET | `/jobs/{jobId}` | Status of queued work |

Machine-readable spec (OpenAPI 3.1):
<https://docs.nativeupdate.com/openapi/public-api.json>

**Raw Markdown for agents.** The public-API, AI-integration, and changelog pages
are also served front-matter-stripped at `/raw/<name>.md`, indexed by
<https://docs.nativeupdate.com/raw/manifest.json> — fetch those to
implement against the API without scraping rendered HTML.

### Upload: 202 now, live in a moment

Signing and storing a bundle takes too long to hold a request open, so an upload
is **always queued**. You get a job id; read the job until it reports `completed` or `failed`. The
job answer's `live` block names where the service announces each move, so a client listens instead of
reading on a timer.

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**Agents: wait for `completed`, don't assume.** A 202 means *accepted*, not *live*. The
build stays `processing` and devices never see it until the job reports `completed`.
On `failed`, read `error` — the build never goes live and the owner is emailed.
`live` is a Supabase Realtime Broadcast channel: join `realtime:<topic>` with the
publishable `key`, read the job once after joining and again on each `signal` whose
`kind` is `jobs`. The message is only a nudge; the job read is the answer. `live` is
`null` for a token of another account or a server without signals: then read at
widening gaps (2 s, 4 s … 30 s). Processing normally finishes in well under a minute,
and `npx native-update jobs status <id> --wait` does all of this for you.

### CLI equivalents

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### Errors

Every error uses one envelope:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| Status | Code | Meaning |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | No, malformed, unknown, revoked, or expired token |
| 403 | `TOKEN_PERMISSION_DENIED` | The token lacks an opt-in delete permission (`builds.delete` / `apps.delete` / `keys.delete`; see `details.required_permission`) |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Absent **or** outside this token's apps — the two are deliberately indistinguishable |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | A conflicting or missing precondition |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Semantically refused (bump the version, free a slot, zip the keystore, …) |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | Rate limited: 120 requests/min; uploads 30/hour; a per-key action cap (`Retry-After`) |

**A 404 does not always mean "gone".** Scoping errors answer 404 on purpose, so
the API cannot be used to discover which apps exist. If an app id you believe in
returns 404, check the token's app list with `GET /token` before concluding the
app is missing.

## Platform-Specific Setup

### Android

The plugin's Gradle config includes the Google Play App Update and Play Review
libraries (do not add the legacy `com.google.android.play:core` artifact). For
background checks, review the merged permissions and worker setup in the
[Android guide](https://docs.nativeupdate.com/platforms/android/).

### iOS

Store redirects and review prompts use native APIs. Background checks require
the host app's `BGTaskSchedulerPermittedIdentifiers` entry and Background fetch
capability; see the [iOS guide](https://docs.nativeupdate.com/platforms/ios/).

### Web

The web implementation can check service-worker registrations for updates and
offers bundle download APIs. Its `applyUpdate()` records a verified bundle and
reloads the current page; it does not install assets into a native WebView or
replace the site's deployed files. Keep Android Play and iOS App Store flows on
the corresponding native platform.

## Security Best Practices

1. **Always use HTTPS** for update URLs
2. **Keep signature verification enabled** with an RSA key (`RSA-SHA256`, PKCS#1 v1.5)
3. **Use checksums** to verify bundle integrity
4. **Test rollback** scenarios before production
5. **Implement `notifyAppReady()`** to prevent auto-rollback on stable updates

## Common Patterns

### Check on App Start

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### Review After a Completed Task

```typescript
async function handleTaskComplete() {
  // Call only after the user finishes an ordinary task in your app.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Update not applying | Call `notifyAppReady()` after successful update |
| Rollback on restart | Previous update crashed; check error logs |
| Download fails | Verify network, check server response format |
| Signature invalid | Regenerate keys, re-sign bundle |

## Links

- [Full Documentation](https://docs.nativeupdate.com/)
- [API Reference](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [Example Apps](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [CLI Reference](https://docs.nativeupdate.com/reference/cli/overview/)
- [Security Guide](https://docs.nativeupdate.com/concepts/security-model/)
