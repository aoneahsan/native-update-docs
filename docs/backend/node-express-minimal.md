---
sidebar_position: 3
title: Node and Express reference backend
description: Read the small Express example's v5 check endpoint and understand what must change before a production deployment.
keywords: [native-update Express, OTA backend example, update check contract]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Node and Express reference backend

The package repository contains `example-apps/node-express/index.js`, a small server that demonstrates the v5 device check response. It is a reference for the wire format, **not** a production service. It stores metadata in a local JSON file, serves bundle files by ID, and does not provide the hosted service's app isolation, rollout controls, signed download URLs, or operational safeguards.

## What it implements

| Method | Path | Role |
|---|---|---|
| `GET` | `/api/health` | Health response |
| `GET` | `/v1/updates/check?channel=...` | Device availability check with `X-API-Key` |
| `GET` | `/v1/bundles/:id/download` | Bundle download by ID |
| `POST` | `/api/bundles/upload` | Admin upload, guarded by `X-Admin-Key` |
| `GET` | `/api/bundles` | Admin bundle list |

The check response supplies `available`, `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory`, and `releaseNotes`. The SDK requests `GET {serverUrl}/v1/updates/check`, so the app's `serverUrl` is the HTTPS origin that forwards this route to Express. The example requires `PUBLIC_BASE_URL` to start with `https://` for generated download URLs. It is not a local HTTP device backend.

## Run it for inspection

The example requires `API_KEY`, `ADMIN_KEY`, `SIGNING_PRIVATE_KEY_FILE`, and an HTTPS `PUBLIC_BASE_URL`. Set them through your local environment or a secret store, then run the example in an isolated development environment. Keep its signing private key outside the repository. The example's local listener may be HTTP behind a trusted HTTPS reverse proxy, but the device-facing `serverUrl` and `downloadUrl` must be HTTPS.

The upload route accepts a ZIP and computes its SHA-256 checksum and RSA-SHA256 signature using the configured private key. Its `X-Admin-Key` is separate from the app API key used for device checks. The example does **not** implement the hosted management API used by `native-update deploy`; its upload route is specific to this example.

## What must change for production

- Use a real database with transactions and app-scoped authorization instead of a shared JSON file.
- Hash and scope API keys, rate-limit requests, and authorize each device or app as your threat model requires.
- Restrict download access; the example's stable bundle-ID URL can be reused by anyone who knows it.
- Validate uploads, versions, channels, signatures, rollout eligibility, and native compatibility before offering a bundle.
- Serve through HTTPS with managed certificates, durable object storage, monitoring, and a tested recovery process.

The `mandatory` response field is metadata for the host app's update policy. It does not cause native `sync()` to download or apply a bundle. The app must run its explicit foreground `checkForUpdate()`, `downloadUpdate()`, and `applyUpdate()` flow, then call `notifyAppReady()` after a successful render. For a complete hosted backend, use [Native Update](./overview); for the wire fields, use the [API contract](./api-contract).

## Maintained by

The [Native Update team](/about) maintains this reference page.
