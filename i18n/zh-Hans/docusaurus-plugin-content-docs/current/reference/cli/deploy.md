---
sidebar_position: 10
title: CLI — deploy 与远程命令
description: 使用访问令牌从 CI 或终端部署更新包，并管理应用、构建、灰度、作业和令牌信息。
keywords: [native-update deploy, ota ci 部署, native-update cli 访问令牌, cli 推广构建, cli 灰度发布]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` 与远程命令

这些命令使用访问令牌调用[公共管理 API](/public-api/overview)，让您从 CI 或终端发布版本。它们与只处理本地文件、无需令牌的 `bundle create` 和 `bundle sign` 不同。

## 认证

在控制台的**访问令牌**页面创建令牌，然后设置：

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

建议使用环境变量，而非 `--token`：命令行参数会进入 shell 历史和进程列表，也可能被 CI 日志采集。

| 设置 | 环境变量 | 参数 | 默认值 |
|---|---|---|---|
| 令牌 | `NATIVE_UPDATE_TOKEN` | `-t, --token` | —（必填） |
| 后端 | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

只有运行自有服务器时才设置 `NATIVE_UPDATE_SERVER`。

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

传入**目录**时，命令会自动压缩；也可以传入预先构建的 `.zip`。

```bash
# The common CI case
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Staged rollout with notes
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| 选项 | 默认值 | 说明 |
|---|---|---|
| `-a, --app <app>` | 必填 | 控制台中的数字 ID 或托管 `app_id` UUID，例如 `550e8400-e29b-41d4-a716-446655440000` |
| `-v, --version <v>` | `./package.json` 的版本 | 严格的 semver，必须高于渠道当前最新版本 |
| `-c, --channel <c>` | `production` | `production`、`staging` 或 `development` |
| `-n, --notes <text>` | — | 发布说明 |
| `-r, --rollout <n>` | 100 | 初始灰度比例 |
| `--min-native <v>` | —；使用 `--ota-tag` 时为 `android/app/build.gradle` 中的 `versionName` | 最低原生应用版本 |
| `--payload-type <type>` | `web_bundle` | `web_bundle`（Capacitor、React Native）、`assets`（原生 Android 或 Flutter 应用读取的文件）、`dart_aot`（由 [`bundle flutter-patch`](./bundle-flutter-patch.md) 生成的 Flutter 代码补丁） |
| `--runtime-keys <keys>` | 相邻的 `.runtime-keys` 文件 | 仅供 `dart_aot` 使用：补丁可运行的引擎哈希，以逗号分隔 |
| `--signature <file>` | 相邻的 `.sig` 文件 | 由 [`bundle sign`](./bundle-sign.md) 生成的分离式签名；没有签名时由服务器使用应用保存的密钥签署 |
| `-w, --wait` | 关闭 | 等待到版本上线 |
| `--ota-tag <prefix>` | — | 发布为 `<version>-<prefix><N>`；参见 [OTA 版本标签](#ota-version-tags) |
| `--native-version <v>` | `android/app/build.gradle` 中的 `versionName` | 使用 `--ota-tag` 时设备运行的二进制版本 |
| `--dry-run` | 关闭 | 只打印版本、渠道和最低原生版本，不上传 |

### OTA 版本标签 {#ota-version-tags}

`--ota-tag nu` 会在 `package.json` 的版本后加计数：`1.16.1-nu1`，同一版本的下次修复为 `1.16.1-nu2`，升到新版本后为 `1.16.2-nu1`。如果应用显示 `NativeUpdate.current()`，用户和团队便能知道正在运行的构建来自 OTA，并且后续仍应发布商店版本。

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run   # prints 1.16.1-nu3
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000                               # prints the tag only
```

标签版本排序**低于**其正式版本（`1.16.1-nu3` 小于 `1.16.1`），因此商店发布 `1.16.1` 后会取代它的所有 OTA 构建。这也是为何标签版本必须高于设备当前的 `versionName`：运行 `1.16.0` 的手机不会收到 `1.16.0-nu1`。不指定 `--version` 时，如果 `package.json` 版本不高于原生版本，CLI 会使用该 `versionName` 的下一个补丁版本（例如原生 `1.3.0` 对应 `1.3.1-nu1`，即下一次商店发布应采用的版本）；明确指定过低的 `--version` 则会被拒绝。最低原生版本默认是该 `versionName`，避免包到达缺少所需插件的旧二进制文件。标签上传要求服务器标记至少为 `2026.11.20.3`。如果自行签名，请先运行 `ota-tag`，让 `bundle create --version` 与 `deploy --version` 使用同一标签。

### CI 中始终使用 `--wait`

上传会进入队列。如果不加 `--wait`，服务器一**接收**更新包，命令便退出；后续处理失败也可能让构建显示成功。加上 `--wait` 后，命令会监听作业，处理失败时以退出码 **1** 结束。

```yaml
# .github/workflows/release.yml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

想知道当前身份及可管理的应用？遇到 404 时先运行：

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

只列出令牌作用范围内的应用。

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

删除操作需要 `--yes`，因为删除构建是永久性的。

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

显示上传作业。`--wait` 会一直等待到作业结束，失败时退出码为 1；适用于此前没有使用 `--wait` 的部署。

## 退出码

| 代码 | 含义 |
|---|---|
| 0 | 成功 |
| 1 | API 返回错误、作业失败或输入被拒绝 |

错误会打印 API 的 `code` 和 `message`，其中会指出解决方法：

```
Error (TOKEN_PERMISSION_DENIED): This access token does not have the
'builds.delete' permission. Grant it in the dashboard (Access Tokens), or
use a token that has it.
```

`404 APP_NOT_FOUND` 通常表示令牌没有该应用的访问权限，而非应用不存在；请运行 `token info` 检查。
