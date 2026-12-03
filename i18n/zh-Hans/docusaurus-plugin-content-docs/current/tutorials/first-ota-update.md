---
sidebar_position: 1
title: 完成首次 OTA 更新
description: 将已签名的 Web 更新包发布到测试渠道，并在 Capacitor 9 设备上完成检测、下载、应用和确认。
keywords: [native-update 教程, Capacitor 9 OTA, 首次实时更新]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 完成首次 OTA 更新

本教程将一项 Web 变更通过 OTA 发布到测试版本。您需要一个可运行的 Capacitor 9 应用、一台 Android 或 iOS 测试设备，以及[托管 Native Update 服务](https://nativeupdate.aoneahsan.com)的账户。更新服务器必须使用 HTTPS。首次操作应使用测试渠道，在向用户发布前验证完整流程。

## 1. 准备应用和签名密钥

安装插件并同步原生项目：

```bash
yarn add native-update
npx cap sync
```

在仓库外生成 RSA 密钥对。私钥用于签署更新包；应用只接收公钥：

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

在托管控制台创建应用，复制后端签发的**应用 ID UUID** 和用于设备检测的**应用 API 密钥**。`capacitor.config.ts` 中的原生包标识符与它们不同。另行创建供 CLI 部署使用的**管理访问令牌**，通过 shell 或密钥存储以 `NATIVE_UPDATE_TOKEN` 提供给 CLI。不要提交私钥。

## 2. 在应用启动时初始化一次

传入平铺的 `PluginInitConfig` 字段。托管服务器 URL 包含 `/api`；SDK 会在后面追加 `/v1/updates/check`。

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // hosted dashboard app_id
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

在构建环境中为 `VITE_NATIVE_UPDATE_PUBLIC_KEY` 提供 PEM 文本。应用 API 密钥与应用绑定，应在控制台中限制可用源站或应用身份。参见[限制 API 密钥](/how-to/restrict-api-keys)。

应用成功呈现界面后调用 `notifyAppReady()`。新应用的更新包必须确认健康启动；连续未确认的冷启动可能触发回滚。

## 3. 构建、签名、验证并部署

构建 Web 应用，然后从应用项目运行 CLI：

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

管理令牌授权 `deploy`；应用 API 密钥授权设备检测。本地签名检查成功只证明密钥与归档匹配，仍需在设备上测试。

## 4. 在设备上验证流程

安装配置了 `test` 渠道的测试版二进制文件。在应用界面的安全时机明确执行前台流程：

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

新包首次成功呈现后，调用 `NativeUpdate.notifyAppReady()`。核对界面上的应用版本和托管控制台的安装记录。在 Android 上查看 `adb logcat`；在 iOS 上查看 Xcode 设备日志。原生平台上的 `sync()` 只检查可用性，不能代替上述下载和应用调用。

如果没有检测到更新，请核对应用 ID、渠道、API 密钥限制、原生版本门槛，以及更新包版本是否高于已安装版本。如果验证失败，确认二进制文件内的公钥与 `bundle sign` 使用的私钥匹配。排查期间保持测试渠道与生产渠道分离。

## 后续步骤

- [快速开始](/getting-started/quick-start)：事件监听和应用时机。
- [发布前测试更新包](/how-to/test-bundles-locally)：失败路径和回滚检查。
- [Live Update 方法](/reference/sdk/live-update/methods)：方法签名。

## 维护者

本教程由 [Native Update 团队](/about)维护。
