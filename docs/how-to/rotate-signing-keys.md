---
sidebar_position: 2
title: Rotate bundle signing keys
description: "Rotate a native-update signing key safely: each installed app binary trusts a single public key, so plan the new key around the store builds in use."
keywords: [native-update key rotation, ota signing key, rotate rsa key capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Rotate bundle signing keys

Each installed app binary trusts the single RSA public key passed as `publicKey` during `NativeUpdate.initialize()`. The SDK does not accept a public-key array or fetch a new trust key from the update server. A bundle has one signature. **Changing the signing key requires a new app binary.**

## Planned rotation

1. Generate a new keypair outside the repository:

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. Keep serving bundles signed with the old private key to devices still running the old binary. Prepare a new binary configured with the new public key and release it through the app store.
3. After the new binary is available, sign bundles intended for it with the new private key. Keep old and new populations on separate app/channel/version cohorts so each receives only bundles it can verify. Confirm the backend's selection rules with test devices from both binaries before publishing.
4. Keep the old signing key secure while old binaries remain in use. Retire it only when the old cohort no longer receives OTA bundles. A device with an old binary cannot verify a new-key bundle; it needs the new binary first.

Do not publish a new-key bundle to a channel still used by old binaries. The SDK will reject it with a signature error. `min_native_version` can help separate eligible binaries, but verify the server's actual cohort and channel selection in a test environment.

## Compromised private key

Pause OTA delivery for the affected app/channel at the backend immediately. Generating a new key alone does not revoke trust on installed devices: they still hold the old public key. Protect bundle storage and upload credentials, prepare a new binary with the new public key, and resume OTA only after testing the new binary and its server selection. Older binaries will need a binary update to regain OTA service.

Do not claim a dashboard revoke button changes device trust; it cannot change a public key already shipped in a binary. Use the hosted backend's controls to stop serving affected bundles, then verify the check endpoint and a real device. Keep a record of which binary trusts which key.

## Verify both cohorts

For each app binary, sign a test bundle with its matching private key and verify it locally:

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

Then use a test channel and a device with that binary to check, download, and apply the bundle. Confirm an old binary is never offered a new-key bundle. See [Test bundles in development](./test-bundles-locally.md) and [Security overview](/reference/sdk/security/overview).

## Maintained by

The [Native Update team](/about) maintains this guide.
