---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Native Update 4.3.0 发布说明：每次更新检查都会说明自己的 SDK 及其版本，服务器只提供该 SDK 能够运行的更新包。"
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 于 2026 年 11 月 19 日发布到 npm。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [4.3.0] - 2026-11-19

更新协议开始识别发起请求的 SDK，为共用许可证和后端的原生 Android、Flutter 与 React Native SDK 奠定基础（`docs/protocol/CLIENT-PROTOCOL.md`）。

### 新增

- Web、Android 和 iOS 每次更新检查都会发送 `X-Client-Sdk: capacitor` 和 `X-Sdk-Version`；服务器据此只下发插件可运行的构建。
- 更新检查响应新增 `payloadType`（服务器字段；Capacitor 应用只会收到 `web_bundle`）。
- CLI `deploy --payload-type <web_bundle|assets>`，默认 `web_bundle`；管理 API 上传新增相应 `payload_type` 字段（OpenAPI 1.2.0）。

### 服务器

- 构建带有 `payload_type`。`assets` 不会下发给 Capacitor 或 React Native，网页更新包也不会下发给原生 Android、Flutter 或 iOS SDK（`PAYLOAD_NOT_SUPPORTED`）。缺少新请求头的旧客户端按 Capacitor 处理，因此现有应用仍能收到网页更新包。
- 设备记录保存报告的 SDK 及其版本。
