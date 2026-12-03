---
sidebar_position: 6
title: 发布前测试 OTA 更新包
description: 在本地验证签名更新包、查看元数据，并在测试渠道完成检测、下载和应用。
keywords: [native-update 本地测试, 更新包验证, OTA 测试渠道, Capacitor 更新包测试]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 发布前测试 OTA 更新包

先用 CLI 在本地检查签名，再借助托管测试渠道和已安装的应用验证设备端流程。`native-update server start` 是检查用服务器；它的 `/api/latest` 响应**不符合** SDK 的 `/v1/updates/check` 契约。因此，把 `serverUrl` 指向它并不能测试 OTA 安装。

## 1. 验证已签名的 ZIP

从 Web 构建产物创建并签署更新包，再用应用二进制文件中配置的公钥验证：

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

验证成功说明归档签名与该公钥匹配；这不能证明 JavaScript 可以运行、服务器会选择正确的包，或设备能够安装。

## 2. 检查本地更新包目录

如需查看 CLI 提供的目录列表和元数据路由，运行：

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

用本地 HTTP 客户端访问 `GET /health`、`GET /api/bundles`、`GET /api/latest?channel=test` 和 `GET /bundles/<filename>`。此服务器不实现 v5 的已认证更新检测，也不提供带签名、绑定设备的下载流程。请仅在 localhost 使用，不要把它当作设备更新后端。

## 3. 测试真实设备流程

将签名包发布到托管服务或其他实现当前 [API 契约](/backend/api-contract)的后端上的**测试渠道**。安装测试版应用，并配置该渠道、服务器 URL、应用 ID、API 密钥和签名公钥。更新服务器须使用 HTTPS。

在设备上依次调用前台方法：

1. 调用 `checkForUpdate()`，检查测试包是否可用。
2. 对可用的包调用 `downloadUpdate()`，然后验证下载结果。
3. 使用所选已下载包的 ID 调用 `applyUpdate()`。
4. 应用呈现新更新包后，在正常的就绪点调用 `notifyAppReady()`。

原生 `sync()` 只检查是否有更新，不会下载、暂存、应用或确认更新包。既要测试成功更新，也要测试签名错误的更新包被拒绝；不要把后者放到生产渠道。

在 Android 上查看 `adb logcat` 和应用界面；在 iOS 上使用 Xcode 查看设备日志。应用执行应用或重启后，确认正在运行的更新包版本，并在可用时核查服务器的安装记录。原生应用和回滚行为必须在设备上测试；CLI 签名检查或 Web 预览都不能证明这一点。

## 相关内容

- [CLI `server start`](/reference/cli/server-start)
- [首次 OTA 更新](/tutorials/first-ota-update)
- [Live Update 方法](/reference/sdk/live-update/methods)

## 维护者

本指南由 [Native Update 团队](/about)维护。
