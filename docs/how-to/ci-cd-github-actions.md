---
sidebar_position: 3
title: Prepare OTA bundles in CI
description: "Build, sign and verify a native-update OTA bundle in a CI pipeline, then publish it through an authorized release step that holds the signing key."
keywords: [native-update CI, GitHub Actions OTA, Capacitor bundle signing]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Prepare OTA bundles in CI

A CI job can build, sign, and verify a web bundle without publishing it on every commit. Keep the release step explicit: a passing build does not prove the bundle works on a device, and a production OTA release should follow a test-channel check.

This guide uses GitHub Actions terminology. The same steps work in another CI runner. Do not place a signing private key, management token, or app API key in the repository or build logs.

## Credentials and their roles

| Credential | Used by | Purpose |
|---|---|---|
| Signing private key | Trusted signing job | Signs the bundle ZIP. Never ships in the app. |
| Signing public key | App build and verify job | Verifies the ZIP and is supplied to the app at initialization. |
| `NATIVE_UPDATE_TOKEN` | Release job | Management access token for `native-update deploy`. |
| App API key | Installed app | Authorizes `/v1/updates/check`; it cannot authorize management deployment. |

Store the signing private key and management token in your CI secret store. Scope access to the release job. Keep the public key used by `bundle verify` identical to the one built into the app version you are targeting. A signing-key rotation needs a new app binary; see [Rotate signing keys](./rotate-signing-keys.md).

## Build and verify

Use the same CLI commands locally and in CI. Your web build output may be `dist/`, `build/`, or `www/`; substitute the real directory.

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

Retain the signed ZIP as a restricted build artifact. The verify step catches a key mismatch or archive change; it does not test the app's runtime behavior.

## Publish to a test channel

After the signed artifact passes the local gate, a release job with `NATIVE_UPDATE_TOKEN` can upload it:

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Install a test app binary that trusts the signing public key. On a device, run the explicit `checkForUpdate()`, `downloadUpdate()`, and `applyUpdate()` flow, then call `notifyAppReady()` after the new bundle renders. Confirm the installed version and the server's install record. A green CI job or `sync()` check alone does not prove installation.

## Release to production

Use an explicit release approval and a separately scoped production management token. Build or promote only the exact bundle that passed the test-channel device check. Confirm the target app ID, channel, version, minimum native version, signing key, and rollout before calling `deploy` for production. Stop new delivery through the hosted backend controls if a bad bundle is discovered; already installed devices need a local rollback or corrective release.

Do not use the app API key as a management credential or POST a ZIP to an old `/api/v1/bundles/upload` example endpoint. The current CLI `deploy` command uses its management API and `NATIVE_UPDATE_TOKEN`.

## Related

- [CLI deploy](/reference/cli/deploy)
- [Test bundles in development](./test-bundles-locally.md)
- [Roll back a bad bundle](./roll-back-bundle.md)

## Maintained by

The [Native Update team](/about) maintains this guide.
