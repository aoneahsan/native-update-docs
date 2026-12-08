---
sidebar_position: 4
title: Migrate from CodePush
description: A practical migration guide from Microsoft CodePush (App Center) to native-update. Maps CodePush concepts to native-update equivalents, covers running both side-by-side during the transition, and lists the gotchas that bite real migrations.
keywords: [codepush migration, native-update vs codepush, app center retirement migration, capacitor codepush alternative, react-native-code-push migration]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# How-to: Migrate from CodePush

Microsoft retired App Center on March 31, 2025. If you were running CodePush in production, you have already needed to switch — this how-to walks through replacing it with `native-update`. The migration is mostly mechanical (rename API calls, point at a new backend) plus one structural difference around bundle signing that you should understand before starting.

## When this guide applies

You have a Capacitor or Cordova app running CodePush via `cordova-plugin-code-push` or one of the Capacitor wrappers, and you want to keep OTA updates working with minimum disruption. React Native users on `react-native-code-push` need a different migration story since the bundle format differs — but the conceptual mapping below still helps.

This guide does NOT apply if you were running CodePush primarily for its analytics or staging-deployment features — those map to `native-update`'s built-in equivalents but the migration would benefit from a deeper read of the backend / channels how-tos.

## Concept mapping

| CodePush concept | `native-update` equivalent |
|---|---|
| Deployment (`Staging` / `Production`) | Channel (`staging` / `production`). |
| Deployment key | API key (one per app, scoped to all channels). |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`, then `downloadUpdate()` and `set({ ...bundle, applyOn: 'next-start' })` or `applyUpdate()`. Native `sync()` checks only. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `codePush.allowRestart()` / `disallowRestart()` | Not currently exposed — see [SDK Reference → Core](/reference/sdk/core/lifecycle) for lifecycle control. |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| Mandatory updates | The bundle's `mandatory` boolean (in the dashboard or via the upload API). |
| Rollouts (% deployment) | `Rollout %` field on each build. |
| Stop a bad rollout | Set the build's `Rollout %` to `0` or toggle `Is Active` to prevent new delivery. Devices that already installed it need local rollback or a corrective release; see [Roll back a bad bundle](./roll-back-bundle.md). |
| Diff packages | Delta patches: only the files that changed travel, and a delta that can't apply falls back to the full bundle. |
| Signing (optional in CodePush) | Supported through a caller signature or a server-managed key; configure device verification with a trusted public key and `requireSignature` when required. |

## Step 1 — Stand up the backend

Pick a `native-update` backend deployment (see [Backend → Overview](/backend/overview) for the contract):

The hosted service at [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) is the closest analogue to CodePush-as-a-service. It has a Free plan and paid plans; you do not run the server.

Your own server that implements the [API Contract](/backend/api-contract) if you want the data ownership you would have had with on-prem CodePush.

Use a separate test channel on your hosted or self-hosted backend for migration tests. The CLI local inspection server does not implement the v5 device update contract.

Create an App in the hosted dashboard. Copy its backend-issued `app_id` UUID and the API key shown at creation. The hosted app ID is separate from the native package identifier in `capacitor.config.ts`.

## Step 2 — Install `native-update` alongside `code-push`

```bash
yarn add native-update
npx cap sync
```

Keep `cordova-plugin-code-push` (or the Capacitor wrapper you used) installed during the first migration test. Disable one update path while testing the other, and verify both plugins' lifecycle behavior in your own app before a wider rollout.

## Step 3 — Generate signing keys

Native Update can verify signatures when the host app supplies a trusted public key and enables `requireSignature`. The hosted service can sign on the server with its managed key, or you can sign locally before deployment. For a caller-signed workflow, generate a keypair:

```bash
npx native-update keys generate --type rsa --size 4096
```

Store `keys/private-*.pem` in your CI's secret manager. Supply the public PEM to the app's trusted configuration passed to `NativeUpdate.initialize()`, and enable `requireSignature` for this flow. If you use the CLI-generated `native-update.config.js`, import it into your startup code rather than assuming the SDK reads that file automatically. Add `keys/private-*.pem` to `.gitignore`.

Keep the private key outside the app and repository. The CLI writes a local `.sig` sidecar; `deploy` reads its signature value, and the backend includes that value in update metadata. The device does not read the sidecar file.

## Step 4 — Translate the call sites

The two methods that appear in every CodePush integration:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

The update lifecycle changes: a native check no longer downloads or installs in the same call. Audit each CodePush call site and choose when to download and apply. The returned object shapes also differ; see [SDK Reference → Live Update → Types](/reference/sdk/live-update/types).

### `sync` option mapping

| CodePush option | `native-update` equivalent |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | Call `applyUpdate(bundle.bundleId)` after download; this reloads the app. |
| `installMode: InstallMode.ON_NEXT_RESTART` | Call `set({ ...bundle, applyOn: 'next-start' })` after download. |
| `installMode: InstallMode.ON_NEXT_RESUME` | No automatic native `sync()` equivalent; implement an app resume handler and apply at that moment. |
| `mandatoryInstallMode` | Bundle-level `mandatory: true` set at upload time. |
| `updateDialog` | Not provided — build your own React/Vue/etc. UI calling `checkForUpdate()` then `downloadUpdate()` on confirm. |

## Step 5 — Build, sign, upload your first bundle

The CodePush workflow was `code-push release ...`. The following Native Update flow creates a bundle, signs it locally, and deploys it with the management CLI:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

For CI, see [Integrate with CI/CD (GitHub Actions)](./ci-cd-github-actions.md) — the example automates all three steps plus the upload.

## Step 6 — Run side-by-side, then remove CodePush

The safest cutover pattern:

1. Ship a release with both `cordova-plugin-code-push` and `native-update` installed. CodePush is still the active OTA path; `native-update` is dormant (no update checks or downloads).
2. Internally, switch your dev / staging cohort to `native-update` — they get updates via the new path, CodePush is paused for them.
3. Watch metrics for ~1 week. Compare crash rates, install-success rates, rollback rates against your CodePush historical baseline.
4. If healthy, ship a release where your app uses `checkForUpdate()`, `downloadUpdate()` and `set({ ...bundle, applyOn: 'next-start' })` or `applyUpdate()`. Remove the CodePush calls; its plugin remains installed but inert.
5. After another ~2 weeks (covering the slow-update tail), ship a release that removes the CodePush plugin entirely.

Test the dual-install on your supported devices before switching a cohort. The plugins have separate update APIs, but app startup, webview content, and rollback behavior depend on your integration. Measure storage during the transition and remove unused bundles through each plugin's supported cleanup path.

## Common gotchas

**App Center / CodePush deployment keys do not map directly.** CodePush issued one key per deployment (`Staging` and `Production` had different keys). `native-update`'s default model is one key per app, scoped to all channels. If you need per-channel keys, file an issue — the schema supports it but the dashboard UX is not wired up.

**The two `sync()` methods do different work.** CodePush could download and apply within one call. On Android and iOS, `native-update.sync()` checks only. Use `checkForUpdate()` followed by `downloadUpdate()` and `set({ ...bundle, applyOn: 'next-start' })`, or call `applyUpdate()` when an immediate reload is appropriate. Audit every old CodePush call site during the cutover.

**Delta delivery has a full-bundle fallback.** When the server still holds the device's current version and offers a compatible `NUDELTA/1` patch, Native Update downloads and verifies the patch, then verifies the reconstructed bundle. Otherwise it downloads the full ZIP. Size savings depend on the changes between versions.

**Mandatory updates need an app flow.** CodePush could force a mandatory update via `sync({mandatoryInstallMode: IMMEDIATE})`. Native Update returns the release's `mandatory` flag in the update check. Your app decides when to download and apply it and how to explain the required restart. There is no equivalent one-call native `sync()` install.

**Browser deployments need their own release path.** The Native Update web target does not install a native binary or manage your site's service worker. See [Web Platform Guide](/platforms/web) before using it in a browser build.

## Verification

After Step 4 of the side-by-side phase:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

The dashboard's Build view shows downloads + installs incrementing as your test cohort syncs. If CodePush is still serving updates to that cohort, the new bundle from `native-update` competes — but only the active codepath in your app actually applies a bundle.

## Related

- [Your first OTA update](/tutorials/first-ota-update) — the end-to-end happy path you are reproducing for each app.
- [SDK Reference → Live Update → Methods](/reference/sdk/live-update/methods) — full method list to map your remaining CodePush call sites.

## Maintained by

The [Native Update team](/about) maintains `native-update` and this page.
