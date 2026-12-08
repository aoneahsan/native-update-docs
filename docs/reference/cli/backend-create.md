---
sidebar_position: 9
title: backend create — Write a self-hosted Express update server
description: native-update backend create express writes a small Express server that answers the plugin's update check, signs every bundle you upload and serves it to devices behind your HTTPS proxy.
keywords: [native-update backend create, self-hosted OTA update server, capacitor live update server, native-update express server, v1 updates check server]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — Write a self-hosted Express update server

**`native-update backend create express` writes a small Node.js server that answers the update check the plugin makes (`GET /v1/updates/check`), signs every bundle you upload with your private key, and sends the ZIP to devices.** It serves one app with one device key, keeps bundles on disk with a JSON index, and runs behind your own HTTPS reverse proxy. Since 5.0.4 it is the same code as `example-apps/node-express` in the package repository; a test fails the package build if the two ever differ.

Accounts, a dashboard, rollout percentages, delta patches and object storage are not part of it. The hosted [Native Update](/backend/overview) service has those.

## Synopsis

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## Arguments and flags

| Argument or flag | Default | Description |
|---|---|---|
| `<type>` | — | `express`, the one template. |
| `-o, --output <dir>` | `./native-update-backend` | Directory to write. If it already exists the command stops with exit code `1` and overwrites nothing. |
| `-h, --help` | — | Print help and exit. |

## What it writes

```
native-update-backend/
├── server.js        # the whole server
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # every setting the server reads
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # setup, upload and check commands
```

## Routes

| Route | Called by | What it does |
|---|---|---|
| `GET /v1/updates/check?channel=production` | the plugin | Needs `X-API-Key` and `X-Device-ID`, reads `X-Current-Version`. Offers the newest active bundle on the channel only when it is newer than the device's version. |
| `GET /v1/bundles/:id/download` | the plugin | Sends the bundle ZIP. |
| `POST /api/bundles/upload` | you, with `X-Admin-Key` | Takes one ZIP of up to 100 MB with a semantic version, computes its SHA-256 checksum and signs the exact bytes with RSA-SHA256. |
| `GET /api/bundles` | you, with `X-Admin-Key` | Lists every upload. |
| `GET /api/health` | your monitoring | Answers `{ "status": "ok" }`. |

An offer carries `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` and `releaseNotes`, the fields the [API contract](/backend/api-contract) describes.

## Set it up

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

Fill in `.env`:

| Setting | Value |
|---|---|
| `PUBLIC_BASE_URL` | The HTTPS origin of your proxy, such as `https://updates.example.com`. Download URLs are built from it. |
| `API_KEY` | A long random value. The app sends it as `X-API-Key`. |
| `ADMIN_KEY` | A different long random value, for uploads and the list. |
| `SIGNING_PRIVATE_KEY_FILE` | The `private-….pem` file that `keys generate` wrote. |
| `PORT`, `HOST` | Where the proxy reaches the process: `3000` and `127.0.0.1` by default. Set `HOST=0.0.0.0` only when the proxy runs in another container. |

Then run `npm start`. If a required value is missing, or `PUBLIC_BASE_URL` is not HTTPS, the server stops at once and names what is wrong. The plugin refuses plain HTTP, localhost included, so devices always reach the server through the proxy.

## Upload a release and check it

```bash
npx native-update bundle create ./www --version 1.1.0
# Use the "File:" path it prints, for example:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

The check answers `available: true` with the fields above. A device already on `1.1.0`, or a check on another channel, gets `available: false`.

## Point the app at it

Put the matching public key in the app and configure the plugin once. `serverUrl` is the value of `PUBLIC_BASE_URL`, and `apiKey` is `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## Responses that are not an offer

| Status | Body | When |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | A check without `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | A check with a different key. Keys are compared in constant time. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | A check without `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | An upload or list without the admin key. |
| `400` | the reason, such as `Only ZIP bundles are accepted` | An upload that is not one ZIP, or has no semantic version. |
| `413` | `Bundle exceeds the 100 MB limit` | A bundle over 100 MB. |
| `404` | `Bundle not found` | An unknown bundle ID. A known ID whose file is gone from disk answers `Not Found`. |

## Before you rely on it

- Run one instance. Two processes writing `metadata.json` at once can lose an upload.
- Back up `bundles/` and `metadata.json`. The `.gitignore` keeps them, `.env` and `keys/` out of git.
- The private key stays on the server. Anyone who holds it can sign a bundle your app will accept.
- Every device shares one `API_KEY`, and a download URL works for anyone who has it. [Node and Express reference backend](/backend/node-express-minimal) lists what a larger deployment adds.

## Before 5.0.4

Up to 5.0.3 the command wrote Express, Firebase and Vercel starting points that never answered the plugin's update check, and `--with-monitoring` and `--with-admin` added routes that returned made-up numbers. 5.0.4 replaced the Express template with the working server on this page and retired the rest:

| Retired | What it does now |
|---|---|
| `backend create firebase`, `backend create vercel` | Stops with exit code `1` and points to `backend create express` or the hosted service. |
| `--with-monitoring`, `--with-admin` | Prints a notice and changes nothing. |

## Common errors

| Message | Cause | Fix |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | The output directory exists. | Pass a new `--output`. |
| `The firebase template was retired in 5.0.4: …` | A retired type (`firebase` or `vercel`). | Use `express`, or the hosted service. |
| `Unknown backend type "<type>". The one template is express.` | Any other type. | Use `express`. |
| `Could not write the server: <message>` | A filesystem error, such as a denied permission or a full disk. | Fix the cause and run it again. |

The exit code is `1` for each of these and `0` on success.

## What it prints on success

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
