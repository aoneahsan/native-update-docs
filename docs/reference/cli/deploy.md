---
sidebar_position: 10
title: CLI — deploy & remote commands
description: Deploy a bundle from CI or your terminal with an access token — deploy, apps list, builds list/promote/rollout/status/delete, jobs status, and token info.
keywords: [native-update deploy, ota ci deploy, native-update cli access token, promote build cli, rollout cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` and the remote commands

These commands talk to the [public management API](/public-api/overview) with an
access token, so you can ship a release from CI or your terminal.

They are distinct from `bundle create` / `bundle sign`, which work on local
files and need no token.

## Authenticate

Create a token in the dashboard → **Access Tokens**, then:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

Prefer the environment variable over `--token`: a flag lands in shell history
and in the process list, where CI logs can pick it up.

| Setting | Env | Flag | Default |
|---|---|---|---|
| Token | `NATIVE_UPDATE_TOKEN` | `-t, --token` | — (required) |
| Backend | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

Set `NATIVE_UPDATE_SERVER` only when you run your own server.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

Pass a **directory** and it gets zipped for you, or pass a prebuilt `.zip`.

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| Option | Default | Notes |
|---|---|---|
| `-a, --app <app>` | required | Numeric ID or hosted `app_id` UUID from the dashboard (for example `550e8400-e29b-41d4-a716-446655440000`) |
| `-v, --version <v>` | `./package.json` version | Strict semver; must be newer than the channel head |
| `-c, --channel <c>` | `production` | `production` · `staging` · `development` |
| `-n, --notes <text>` | — | Release notes |
| `-r, --rollout <n>` | 100 | Initial rollout percentage |
| `--min-native <v>` | — (with `--ota-tag`: `versionName` in `android/app/build.gradle`) | Minimum native app version |
| `--payload-type <type>` | `web_bundle` | `web_bundle` (Capacitor, React Native) · `assets` (files a native Android or Flutter app reads) · `dart_aot` (a Flutter code patch from [`bundle flutter-patch`](./bundle-flutter-patch.md)) |
| `--runtime-keys <keys>` | sibling `.runtime-keys` | `dart_aot` only: comma-separated engine hashes the patch runs on |
| `--signature <file>` | sibling `.sig` | Detached signature from [`bundle sign`](./bundle-sign.md); without one the server signs with the app's stored key |
| `-w, --wait` | off | Block until the release is live |
| `--ota-tag <prefix>` | — | Publish as `<version>-<prefix><N>`; see [OTA version tags](#ota-version-tags) |
| `--native-version <v>` | `versionName` in `android/app/build.gradle` | The binary version devices run, for `--ota-tag` |
| `--dry-run` | off | Print version, channel and minimum native version; upload nothing |

### OTA version tags

`--ota-tag nu` publishes the `package.json` version with a counter: `1.16.1-nu1`, then `1.16.1-nu2` for the next
fix on the same version, and `1.16.2-nu1` once the version moves. An app that shows `NativeUpdate.current()` can
tell its users (and you) that the running build came over the air and is still owed a store release.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

A tag sorts **below** its own version (`1.16.1-nu3` < `1.16.1`), so the store release of `1.16.1` supersedes every
OTA build of it. That is also why the version must be above the `versionName` your devices run: a phone on
`1.16.0` is never offered `1.16.0-nu1`. Without `--version`, a `package.json` version that is not above it moves to
that `versionName`'s next patch (native `1.3.0` → `1.3.1-nu1`, the version your next store release carries); an
explicit `--version` is refused instead. The minimum native version defaults to that `versionName`, so a bundle
never reaches an older binary missing a plugin its code calls. Tag uploads need server marker `2026.11.20.3` or later.
Use `ota-tag` when you sign bundles yourself, so `bundle create --version` and `deploy --version` get the same tag.

### Always use `--wait` in CI

Uploads are queued, so without `--wait` the command exits as soon as the bundle
is *accepted* — a failed release would look like a green build. With `--wait` it
listens for the job and exits **1** if processing fails.

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

Who am I, and which apps can I manage? Run this first when something 404s.

```bash
npx native-update token info
```

```
E2E CLI token
  Server:      https://nativeupdatebe.aoneahsan.com
  Permissions: manage
  Expires:     never

Apps this token can manage:
  ID  APP ID            NAME
  12  550e8400-e29b-41d4-a716-446655440000   Example
```

## `apps list`

```bash
npx native-update apps list
```

Lists only the apps your token was scoped to.

## `builds`

```bash
# List (filterable)
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promote between channels (zero-copy)
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Ramp a rollout
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Stop a bad release, or bring it back
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Delete — needs a token with builds.delete, and --yes
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

`delete` refuses without `--yes`, because deleting a build is permanent.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

Show a job from an upload. `--wait` blocks until it resolves and exits 1 on
failure. Handy when a `deploy` ran without `--wait`.

## Exit codes

| Code | Means |
|---|---|
| 0 | Success |
| 1 | The API returned an error, the job failed, or the input was refused |

Errors print the API's own `code` and `message`, which name the fix:

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

A `404 APP_NOT_FOUND` usually means the token was not scoped to that app rather
than that the app is missing — check `token info`.
