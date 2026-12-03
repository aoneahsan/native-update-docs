---
sidebar_position: 4
title: API Contract
description: The exact HTTP contract every native-update backend must satisfy. Six endpoints, full request and response shapes, authentication, status codes, error envelopes, and the field semantics the SDK enforces.
keywords: [native-update api contract, capacitor ota api spec, native-update http endpoints, native-update signed url, native-update api key auth]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# API Contract

This page describes the v5 device update check and the hosted service's companion routes. A self-hosted backend can implement the same device contract, but the small Express example omits hosted-service controls and its upload route is different from the hosted Management API.

The contract is small but exact: deviating from a field name silently breaks the SDK's parsing, and the SDK does not log helpful errors for malformed responses. Read this page in full before writing or auditing a backend.

:::note This page is the DEVICE plane
These are the endpoints your **app** calls, authenticated with an app API key (`nu_app_…`).

Managing releases — uploading a bundle, publishing, promoting, adjusting a rollout from CI or a script — is a separate plane on the hosted backend, authenticated with an access token (`nu_pat_…`). See the [Public Management API](/public-api/overview). The two token families are not interchangeable.
:::

## Conventions

Use HTTPS for the device-facing update server and bundle downloads. The SDK rejects non-HTTPS update URLs; the CLI's local inspection server is not a v5 device backend.

The base URL is the `serverUrl` passed to `NativeUpdate.initialize()`. Device paths below are relative to it. For the hosted service, use `https://nativeupdatebe.aoneahsan.com/api`; the SDK appends `/v1/updates/check`. A self-hosted server may use an origin without `/api`, as the Express example does.

Successful responses use `200 OK` even when there is no update — the SDK distinguishes "no update" from "endpoint broken" by the response body's `available` flag, not by HTTP status. Reserve `4xx` and `5xx` for actual failures.

Use ISO 8601 timestamps with a timezone for optional expiry fields such as `expiresAt`.

## Authentication

The app API key and management token have different roles:

| Path prefix | Auth | Use |
|---|---|---|
| `{serverUrl}/v1/updates/check` | `X-API-Key: <key>` header | Device availability check. |
| Signed `downloadUrl` from the check response | Signed URL query string | Normal hosted bundle download through the backend. The underlying FilesHub object is public if its direct URL is disclosed. |
| Hosted Management API | `nu_pat_…` access token | CLI release management; see [Public Management API](/public-api/overview). |

The SDK checks for updates with the app API key and follows the returned download URL. The app key cannot upload or publish bundles. The hosted dashboard and its authentication are outside the device wire contract.

### API key requirements

An API key is an opaque string the SDK sends as `X-API-Key`. The hosted service enforces:

A key is scoped to exactly one app. The middleware looks up `apps.api_keys` by the key's first 12 characters (`key_prefix`), then bcrypt-verifies the full key against `key_hash`. The resolved `App` is attached to the request — every downstream handler queries by `$app->id`, never trusting client-supplied app IDs.

A key has a `rate_limit` (default 600 requests / 15 minutes). When exceeded, the middleware returns `429 Too Many Requests` with a `Retry-After` header. Defense-in-depth: route-level `throttle:600,15` runs before the middleware too, so a leaked key still hits the per-IP ceiling.

A key can be `revoked` (immediate reject) or `deprecated` (logged warning + still works) or expired (`expires_at` < now). Revocation is the panic button when a key leaks; deprecation is the soft-migration tool when you rotate keys.

Custom backends should match this behaviour. Don't store keys in plaintext; don't ship the same key with `production` and `development` builds; don't let one tenant's key authenticate against another tenant's bundles.

## Endpoint: `GET /api/health`

The cheap uptime check. No auth. Used by external uptime monitors and post-deploy smoke tests.

**Request:** none beyond the URL.

**Response:** `200 OK`

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

All four fields are optional in custom backends — the SDK never reads this endpoint, only your monitoring does. Return whatever helps you debug a wedged deploy.

## Endpoint: `GET {serverUrl}/v1/updates/check`

The endpoint the SDK calls on every `sync()` or `checkForUpdate()`. The most important endpoint in the whole contract.

**Headers (required from the SDK):**

| Header | Required | Notes |
|---|---|---|
| `X-API-Key` | Yes | Identifies the app. Returns `401` if missing or invalid. |
| `X-Device-ID` | Yes | An opaque, stable device identifier (the SDK hashes the platform device ID). Used for MAU + rollout. Returns `400 MISSING_DEVICE_ID` if missing. |
| `X-Current-Version` | Yes | The bundle version currently active on the device. The server short-circuits when `current_version == latest.version`. |
| `X-Platform` | Yes | `ios` / `android` / `web` / `all`. Used for platform-filtered builds. |
| `X-App-Version` | No | The native app-store binary version (e.g. `1.4.0`). Drives the `minNativeVersion` gate. |

**Query string:**

| Param | Required | Notes |
|---|---|---|
| `channel` | No | Defaults to `production`. The SDK passes the channel from `config.channel`. |

**Response (no update):** `200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

The SDK accepts any of these `message` values; it only checks `available`. Reasons the server emits a "no update" response:

- No build for the channel.
- The device hash is not in the rollout percentage.
- The current version already matches the latest.
- The bundle's platform field doesn't include the device's platform.
- The `min_native_version` requires a newer store build.

**Response (billing hold, hosted service only):** `200 OK`. A newer release exists, but the developer account
has been over its plan limits for longer than the grace period, so no bundle is served. From 4.2.0 the SDK
surfaces it as `held` / `heldMessage`; older SDKs read it as "no update".

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

A server you run yourself never needs to send it.

**Response (update available):** `200 OK`

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

Field semantics:

`version` (string, required) — the bundle's SemVer string. The SDK uses it to set `current_version` after a successful install, so it must round-trip identically.

`bundleId` (string, required) — the bundle's UUID. The analytics endpoints key off this. The hosted service generates UUIDv7 — any UUID works, but it must be stable per bundle and unique across all bundles.

`downloadUrl` (string, required) — absolute URL. **Cannot be a relative path.** The SDK opens it directly. The hosted backend signs this route with a configurable lifetime, normally 30 minutes; the SDK does not refresh it. A self-hosted backend may implement its own access model. The underlying hosted FilesHub object remains public if its direct URL is disclosed.

`checksum` (string, required for signature verification) — SHA-256 of the bundle ZIP, hex-encoded lowercase. The SDK re-hashes the downloaded ZIP and refuses to apply if the hashes don't match.

`signature` (string, required by default) — RSA-SHA256 over the bundle bytes, base64-encoded. The SDK verifies against the public key compiled into the app. Unsigned mode requires an explicit development escape hatch and remains disabled in native release builds.

`signatureAlgorithm` (string, required when `signature` is present) — exactly `RSA-SHA256`.

`size` (number, required) — bytes. Drives the download progress callback's percentage.

`mandatory` (boolean, optional) — metadata for the host app's update policy. Native `sync()` only checks availability; the app must decide when to download and apply the bundle. Default `false`.

`releaseNotes` (string, optional) — human-readable string. Free-form; the SDK passes it through to your in-app update prompt as-is.

`minNativeVersion` (string, optional) — when set, the SDK compares it against `X-App-Version` and aborts if the device's store binary is older. Lets you ship JS that depends on native code from a newer store release.

`expiresAt` (string, ISO 8601, optional) — the `downloadUrl` expiry timestamp. Purely informational from the SDK's side — the server enforces expiry, the SDK just doesn't bother retrying expired URLs.

`delta` (object or `null`) — optional `NUDELTA/1` patch metadata for the device's current version. Patch and
reconstructed-bundle integrity are verified independently; any failure falls back to `downloadUrl`.

**Response (errors):**

`400 Bad Request` with `MISSING_DEVICE_ID` when `X-Device-ID` is empty. `401 Unauthorized` from middleware when the API key is missing / revoked / expired. `429 Too Many Requests` when the rate limit is exceeded.

Error envelope (consistent across all endpoints):

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## Endpoint: signed `GET /v1/bundles/{build}/download`

Streams the bundle ZIP. Auth is via a signed query string — `signature=`, `expires=`, plus the payload (`app_id`, `checksum`, `device`) baked in at URL generation time.

**Headers:** none beyond what the OS HTTP client sends. `X-Bundle-Checksum` and `Content-Length` come back on the response — the SDK uses both for resumable downloads.

**Response:**

`200 OK` with the bundle bytes streamed. `Content-Type: application/zip`. `Content-Disposition: attachment; filename="bundle-<version>.zip"`.

`403 Forbidden` if the signature is missing / invalid / expired, or if the embedded `app_id` doesn't match the build's `app_id`, or if the embedded `checksum` doesn't match the server-side build record. **The 403 path is intentional defense-in-depth** — a leaked or tampered URL produces 403 instead of leaking another tenant's bundle.

`404 Not Found` if the storage backend cannot find the file (e.g. the bundle was archived and the underlying file was purged).

The hosted service's signed URLs last 30 minutes. If your own server signs download URLs, keep them valid at least that long: a 5-minute lifetime broke 20 MB+ downloads on slow mobile connections.

## Endpoint: `POST /api/v1/analytics/mau`

Fire-and-forget MAU ping. Called by the SDK whenever the app comes to the foreground (subject to debouncing). Drives MAU billing on the SaaS.

**Headers:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`, `X-Bundle-Version`.

**Request body:** none required. The reference implementation reads only headers.

**Response:** `200 OK`

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

**Error:** `400 MISSING_DEVICE_ID` when `X-Device-ID` is empty.

The SDK swallows network errors on this endpoint — a failed MAU ping never blocks an update. Return `200` quickly; if you can't write durably in the request path, write to a queue and ack immediately.

## Endpoint: `POST /api/v1/analytics/download`

Records that a bundle download completed or failed. Called by the SDK after each download attempt.

**Headers:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`.

**Request body:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id` (UUID, required) — the `bundleId` returned by `/updates/check`.
- `status` (string, required) — `complete` or `failed`.
- `error` (string ≤500 chars, optional) — only when `status: failed`. Free-form error text from the SDK.

**Response:** `200 OK` `{"success": true}` or `404 BUILD_NOT_FOUND` if the bundle ID is unknown for the caller's app.

The hosted service also increments `builds.downloads_count` on a successful event. Custom backends can skip the counter or maintain their own.

## Endpoint: `POST /api/v1/analytics/install`

Records install success, failure, or rollback after the SDK has tried to apply a bundle.

**Headers:** same as `/analytics/download`.

**Request body:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id` (UUID, required).
- `status` (string, required) — `complete`, `failed`, or `rollback`. The `rollback` case fires when the SDK detected a startup failure on the new bundle and reverted to the previous one.
- `error` (string ≤500 chars, optional) — only when `status: failed`.
- `previous_version` (string ≤50 chars, optional) — the version the SDK rolled back from, when applicable.

**Response:** `200 OK` `{"success": true}` or `404 BUILD_NOT_FOUND`.

The hosted service increments `builds.installs_count` on `complete` and `builds.rollbacks_count` on `rollback`. The dashboard surfaces these counters in the per-build view.

## Error envelope conventions

Every error response uses the same envelope:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

The `code` is a stable string the SDK can switch on (`MISSING_DEVICE_ID`, `BUILD_NOT_FOUND`, `INVALID_API_KEY`, `RATE_LIMITED`, `SIGNATURE_VERIFICATION_FAILED`, etc.). The `message` is human-readable and may change between releases — never parse it.

When in doubt, use the existing codes documented in [SDK Reference → Security → Error Codes](/reference/sdk/security/error-codes). Inventing new codes per-backend leads to drift between SDK error handling and server semantics.

## Field naming reminder

Custom backends sometimes invent field names that "feel" cleaner — `latestVersion` instead of `version`, `url` instead of `downloadUrl`, `sha256` instead of `checksum`. **Don't.** The SDK matches the hosted service's field names exactly; renames break SDK parsing without throwing an error you can grep for.

The canonical names, repeated for emphasis:

| Field | Type |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string (UUID) |
| `downloadUrl` | string (absolute URL) |
| `checksum` | string (hex SHA-256) |
| `signature` | string (base64 RSA-SHA256) |
| `size` | number (bytes) |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string (SemVer) |
| `expiresAt` | string (ISO 8601) |

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
