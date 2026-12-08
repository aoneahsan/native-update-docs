---
sidebar_position: 4
title: 从 CodePush 迁移
description: 从 Microsoft CodePush（App Center）迁移到 native-update 的实用指南，包括概念对照、过渡期双插件运行及常见陷阱。
keywords: [CodePush 迁移, native-update 与 CodePush, App Center 停用, Capacitor CodePush 替代方案]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 操作指南：从 CodePush 迁移

Microsoft 已于 2025 年 3 月 31 日停用 App Center。如果您曾在生产环境使用 CodePush，现在需要替换更新通道。本指南说明如何迁移到 `native-update`。大部分步骤属于机械性调整，例如替换 API 调用、连接新后端；但开始前需要了解更新包签名这一结构差异。

## 适用范围

您有一款通过 `cordova-plugin-code-push` 或 Capacitor 包装插件使用 CodePush 的 Capacitor / Cordova 应用，希望尽量平稳地保留 OTA 更新能力。使用 `react-native-code-push` 的 React Native 应用因更新包格式不同，需要另一套迁移步骤，但下文的概念对照仍有参考价值。

如果您主要依赖 CodePush 的分析或预发布部署功能，本指南不足以覆盖全部迁移细节。虽然 Native Update 有相应能力，仍建议进一步阅读后端与渠道指南。

## 概念对照

| CodePush 概念 | `native-update` 对应方式 |
|---|---|
| 部署环境（`Staging` / `Production`） | 渠道（`staging` / `production`）。 |
| 部署密钥 | API 密钥：默认每个应用一个，可用于所有渠道。 |
| `codePush.sync()` | 先调用 `NativeUpdate.checkForUpdate()`，再调用 `downloadUpdate()`，然后使用 `set({ ...bundle, applyOn: 'next-start' })` 或 `applyUpdate()`。原生 `sync()` 只检查更新。 |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`。 |
| `codePush.allowRestart()` / `disallowRestart()` | 目前没有对应接口；生命周期控制见 [SDK 参考 → 核心](/reference/sdk/core/lifecycle)。 |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`。 |
| 强制更新 | 更新包的 `mandatory` 布尔值，可在控制台或上传 API 中设置。 |
| 分批发布（部署百分比） | 每个构建的 `Rollout %` 字段。 |
| 停止有问题的发布 | 将构建的 `Rollout %` 设为 `0`，或关闭 `Is Active`，阻止继续下发。已安装的设备仍需本地回滚或接收修复版本；见[回滚有问题的更新包](./roll-back-bundle.md)。 |
| 差异包 | 差量补丁只传输变化的文件；无法应用时会回退到完整更新包。 |
| 签名（CodePush 中可选） | 支持调用方签名或服务器托管密钥；需要时以应用信任的公钥和 `requireSignature` 配置设备端验证。 |

## 第 1 步：准备后端

选择一个 `native-update` 后端（契约见[后端 → 概览](/backend/overview)）：

- 托管服务 [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) 最接近托管版 CodePush。提供 Free 和付费套餐，您无须运行服务器。
- 如果希望像自行部署 CodePush 一样掌控数据，可运行实现 [API 契约](/backend/api-contract)的自建服务器。

迁移测试请使用单独的测试渠道，无论后端是托管还是自建。CLI 本地检查服务器没有实现 v5 设备更新契约。

在托管控制台创建应用，并复制后端签发的 `app_id` UUID 和创建时显示的 API 密钥。托管应用 ID 与 `capacitor.config.ts` 中的原生包标识是两回事。

## 第 2 步：与 CodePush 并行安装 `native-update`

```bash
yarn add native-update
npx cap sync
```

首次迁移测试时，先保留 `cordova-plugin-code-push` 或原来使用的 Capacitor 包装插件。测试其中一条更新路径时，停用另一条；扩大发布范围前，在自己的应用中验证两个插件的生命周期行为。

## 第 3 步：生成签名密钥

宿主应用提供受信任公钥并启用 `requireSignature` 后，Native Update 可以验证签名。托管服务可以使用其托管密钥在服务器上签名，您也可以部署前自行签名。若采用调用方签名流程，先生成密钥对：

```bash
npx native-update keys generate --type rsa --size 4096
```

将 `keys/private-*.pem` 存入 CI 的密钥管理器。把公钥 PEM 提供给传入 `NativeUpdate.initialize()` 的应用信任配置，并为该流程启用 `requireSignature`。若使用 CLI 生成的 `native-update.config.js`，请在应用启动代码中导入；SDK 不会自动读取该文件。将 `keys/private-*.pem` 加入 `.gitignore`。

私钥必须留在应用和代码仓库之外。CLI 会写入本地 `.sig` 附属文件；`deploy` 读取其中的签名值，后端再把该值放入更新元数据。设备不会读取 `.sig` 文件。

## 第 4 步：替换调用位置

几乎每个 CodePush 集成都有以下两个调用：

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

更新生命周期有所不同：一次原生检查不会同时下载或安装。请检查每个旧 CodePush 调用位置，并决定何时下载和应用。返回对象的结构也不同，见 [SDK 参考 → Live Update → 类型](/reference/sdk/live-update/types)。

### `sync` 选项对照

| CodePush 选项 | `native-update` 对应方式 |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | 下载后调用 `applyUpdate(bundle.bundleId)`；这会重新加载应用。 |
| `installMode: InstallMode.ON_NEXT_RESTART` | 下载后调用 `set({ ...bundle, applyOn: 'next-start' })`。 |
| `installMode: InstallMode.ON_NEXT_RESUME` | 原生 `sync()` 不会自动执行；在应用恢复前台时自行应用。 |
| `mandatoryInstallMode` | 上传时设置更新包级别的 `mandatory: true`。 |
| `updateDialog` | 未提供；请在自己的 React、Vue 等界面中调用 `checkForUpdate()`，用户确认后再调用 `downloadUpdate()`。 |

## 第 5 步：构建、签名并上传第一个更新包

CodePush 的发布命令是 `code-push release ...`。Native Update 则先创建更新包，再在本地签名，最后通过管理 CLI 部署：

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

CI 示例见[集成 CI/CD（GitHub Actions）](./ci-cd-github-actions.md)，其中自动完成构建、签名与上传。

## 第 6 步：并行运行，再移除 CodePush

建议按以下顺序切换：

1. 发布同时安装 `cordova-plugin-code-push` 与 `native-update` 的版本。CodePush 仍是实际 OTA 更新路径；`native-update` 暂不检查或下载。
2. 在内部将开发和预发布用户切换到 `native-update`。这些用户通过新路径接收更新，并暂停 CodePush。
3. 观察约 1 周，将崩溃率、安装成功率和回滚率与历史 CodePush 基线比较。
4. 如果运行正常，发布使用 `checkForUpdate()`、`downloadUpdate()` 和 `set({ ...bundle, applyOn: 'next-start' })` 或 `applyUpdate()` 的应用版本。移除 CodePush 调用，但插件暂时保留在安装包中且不执行操作。
5. 再经过约 2 周，覆盖更新较慢的用户后，发布移除 CodePush 插件的版本。

切换用户群体前，请在支持的设备上测试双插件安装。插件有独立的更新 API，但应用启动、WebView 内容及回滚行为取决于您的集成方式。过渡期间请监测存储用量，并通过各插件支持的清理方式移除不再使用的更新包。

## 常见陷阱

**App Center / CodePush 部署密钥不能直接迁移。**CodePush 为每个部署环境签发不同密钥，例如 `Staging` 和 `Production`。`native-update` 默认每个应用一个密钥，可用于所有渠道。如果需要渠道专属密钥，请提交问题；数据结构支持，但控制台界面尚未接入。

**两个 `sync()` 方法执行的操作不同。**CodePush 可在一次调用中下载并应用；在 Android 和 iOS 上，`native-update.sync()` 只检查。请先调用 `checkForUpdate()`，再调用 `downloadUpdate()` 和 `set({ ...bundle, applyOn: 'next-start' })`；需要立即重新加载时可调用 `applyUpdate()`。切换期间检查每个旧 CodePush 调用位置。

**差量交付会回退到完整包。**如果服务器仍保存设备当前版本，并提供兼容的 `NUDELTA/1` 补丁，Native Update 会下载并验证补丁，再验证重建的更新包。否则下载完整 ZIP。实际节省的流量取决于版本间变化。

**强制更新需要应用界面。**CodePush 可通过 `sync({mandatoryInstallMode: IMMEDIATE})` 强制更新。Native Update 在检查结果中返回 `mandatory` 标志，由应用决定何时下载、应用，以及如何解释必须重新启动。原生 `sync()` 没有“一次调用即安装”的对应方式。

**浏览器部署有独立的发布路径。**Native Update 的 Web 目标不会安装原生应用，也不会管理网站的 Service Worker。在浏览器构建中使用前，请阅读 [Web 平台指南](/platforms/web)。

## 验证

并行阶段的第 4 步完成后：

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

测试用户群体同步时，控制台的构建视图会显示下载与安装次数增加。如果 CodePush 仍向这批用户下发更新，它会与 `native-update` 的新更新包同时存在，但只有应用代码中实际启用的路径会应用更新包。

## 相关内容

- [第一次 OTA 更新](/tutorials/first-ota-update)：为每个应用复现完整的发布流程。
- [SDK 参考 → Live Update → 方法](/reference/sdk/live-update/methods)：映射其余 CodePush 调用位置所需的完整方法列表。

## 维护团队

[Native Update 团队](/about)维护 `native-update` 与本页文档。
