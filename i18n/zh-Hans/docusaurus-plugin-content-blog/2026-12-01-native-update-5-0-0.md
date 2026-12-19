---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Native Update 5.0.0 发布说明：对等依赖改为 Capacitor 9，Android 使用 AGP 9.4.1 和编译 SDK 37，iOS 最低为 16；公共 API 不变。"
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0 于 2026 年 12 月 1 日发布到 npm。截至 5.0.4 的补丁版本也列在下方。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [5.0.4] - 2026-12-08

### 变更

- `native-update jobs status --wait` 和 `deploy --wait` 改为监听作业，不再按定时器反复询问。托管服务返回的作业信息带有 `live` 字段（Supabase Realtime，账户自己的主题）；CLI 通过 Node 内置的 WebSocket 加入该主题，在加入时和每次收到信号时重新读取作业，并像以前一样在十分钟上限处停止。如果服务器不返回这个字段，或本机连不上该套接字，CLI 会改为间隔读取：间隔从 2 秒开始，每次翻倍，最长 30 秒。
- README 和 AI 集成指南中指向文档的链接都以斜杠结尾，与文档站实际提供的地址一致，因此不会再经过重定向。
- `native-update monitor` 只读取一次自托管后端的 `/api/stats` 就退出，不再每五秒重新读取。如果服务器没有这个路由，会显示一条提示，引导您改用控制台。
- `example-apps/node-express` 中的参考服务器默认监听 `127.0.0.1`，除非 `HOST` 另有设置（以前它监听所有网络接口，日志却写着回环地址）。它以恒定时间比较密钥：缺少密钥时返回 401 `MISSING_API_KEY`，密钥不符时返回 401 `API_KEY_INVALID`，缺少 `X-Device-ID` 时返回 400 `MISSING_DEVICE_ID`。它返回的更新信息带有 `payloadType: web_bundle`。被拒绝的上传或格式错误的请求体会得到各自的状态码和说明，而不是笼统的 `Invalid upload`；磁盘上缺失的更新包文件返回 404。

### 修复

- `native-update backend create express` 生成的服务器现在能够启动，并能响应插件的更新检测。在 5.0.3 及更早的版本中，生成的 `server.js` 会导入该命令从未写出的文件，所以 `node server.js` 会因 `ERR_MODULE_NOT_FOUND` 而停止，它的路由返回的也是编造的数据。现在该命令会写出 `example-apps/node-express` 中的参考服务器，连同它的 `package.json`、`.env.example`、`.gitignore` 和 README；两份副本不一致时，`yarn test` 会失败（ISSUE-33）。

### 移除

- `backend create firebase` 和 `backend create vercel`：这两个模板都无法响应插件的更新检测。现在两者都会以退出码 1 停止，并引导您使用 `backend create express` 或托管服务。`--with-monitoring` 和 `--with-admin` 只打印一条提示，不做任何改动；它们原先添加的路由返回的是编造的数字。

- `dist/esm/web.js` 及其类型文件：一份没有任何代码导入的闲置 Web 实现副本。已注册的 Web 实现没有变化。

## [5.0.3] - 2026-12-03

### 修复

- Android 应用可设置 `nativeUpdateNotificationsEnabled=false`，在构建前台 OTA、应用更新和应用内评价功能时排除通知实现及其 Manifest 权限。在此模式下，后台更新调用会报告需要启用通知支持；默认构建仍保留后台通知。

## [5.0.2] - 2026-12-03

### 修复

- CLI 创建更新包、部署目录以及生成 Flutter 补丁时，改用流式 ZIP 写入器，移除了存在漏洞的 `archiver` 依赖链。压缩包保留空目录和 Unicode 文件名，并拒绝符号链接。

## [5.0.1] - 2026-12-03

### 修复

- Android 现在读取应用内打包的 Capacitor `plugins.NativeUpdate` 配置。随后调用 `initialize()` 时，同名字段以 JavaScript 传入值为准；原生配置不完整时则等待 JavaScript 调用。
- Play 灵活更新下载完成后会发出 `appUpdateReady`。只有用户确认重启、应用调用 `completeFlexibleUpdate()` 时才开始安装。该调用会检查更新是否已下载，并报告安装失败。
- 参考文档区分实际发出的错误码与为兼容保留的六个值，并按已发布源码修正许可、版本历史和示例。

## [5.0.0] - 2026-12-01

### 变更

- 要求 Capacitor 9 同级依赖，并使用其当前官方插件构建。公开 JavaScript API、已签名 OTA 格式、CLI 协议和服务器契约保持不变。
- Android 插件升级到 AGP 9.4.1、Gradle 9.8.2、编译 SDK 37 和最低 SDK 26。Kotlin 由 AGP 提供；AndroidX Core 改用 `androidx.core:core` 1.19.1；仍包含 R8 消费者规则。
- iOS 插件部署目标设为 16，并将 CocoaPods Capacitor 依赖限定为主版本 9。
- 同一插件以 `native-update-capacitor` 名称发布 5.0.0。宿主应用迁移步骤见 `docs/MIGRATION.md`。
