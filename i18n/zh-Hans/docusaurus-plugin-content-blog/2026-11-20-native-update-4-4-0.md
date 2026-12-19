---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Native Update 4.4.0 发布说明：通过 CLI 为 Flutter 应用发布 Dart 代码补丁，仅提供给与其构建相匹配的引擎。"
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0 于 2026 年 11 月 20 日发布到 npm。截至 4.4.7 的补丁版本也列在下方。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [4.4.7] - 2026-12-04

### 修复

- Capacitor 8 插件的对等依赖现在保持在 8.x 系列。全新 npm 安装 4.4.x CLI 时，不会再选中 Capacitor 9 插件并在命令启动前失败（ISSUE-31）。

## [4.4.6] - 2026-11-21

### 变更

- README 新增“Available on”表格，列出 Native Update 已发布的 npm、网站与控制台、文档，并链接到获取页面；AI 集成指南的链接也已同步。无代码变更；随包将 `SDK_VERSION` 更新至 4.4.6。

## [4.4.5] - 2026-11-20

### 新增

- `set()` 支持 `applyOn: 'next-start'`：更新包先暂存，下次冷启动再加载，不会在用户执行任务时打断并重新加载。当前进程调用的 `notifyAppReady()` 不会再确认尚未运行的暂存包；首次实际启动才确认，连续两次未确认仍会回滚。默认值仍为 `'now'`。已于 2026-11-20 在 Growthify Android 设备验证：首次启动暂存且不重载，第二次启动运行并确认。
- iOS 的 `next-start` 不影响当前 WebView。iOS 冷启动恢复已应用更新包仍需在 Mac 设备上验证。

## [4.4.4] - 2026-11-20

### 修复

- **`deploy --ota-tag` 和 `ota-tag` 现会读取正确的 `versionName`**（ISSUE-20）。此前 CLI 取 `android/app/build.gradle` 中任意位置的首个 `versionName "…"`，因此注释（如 ClearHire 历史记录中的 `versionName "1.12.0"`）或错误消息字符串会导致错误的 `--min-native` 和标签版本。现在只读取行首、注释外的 `versionName` 语句；若使用 `versionName appVersionName`，会继续读取 `appVersionName = "3.30.0"`；只接受纯 `x.y.z` 格式。

## [4.4.3] - 2026-11-20

### 变更

- Android 使用 `NUDELTA/1` 补丁重建更新包而非完整下载时，会记录 `NativeUpdate: Built <bundle> from a <n>-byte patch`。已在真机连接线上服务器验证：326 KB 更新包使用 33 KB 和 77 KB 补丁。没有该日志则表示使用了完整下载。
- React Capacitor 示例现在会在 `configure()` 后调用 `notifyAppReady()`；此前遗漏导致每个更新包在启动两次后回滚。

## [4.4.2] - 2026-11-20

### 变更

- **`deploy --ota-tag` 和 `ota-tag` 会自行选择标签版本。**若 `package.json` 版本不高于原生 `versionName`（来自 `android/app/build.gradle` 或 `--native-version`），标签会从原生版本的下一个补丁版本开始。例如网页版本为 1.1.11、原生版本为 1.3.0 的应用将发布 `1.3.1-nu1`，也就是下次商店版本需要携带的版本。4.4.1 会拒绝这种情况。明确传入的 `--version` 若不高于原生版本，仍会被拒绝。

### 服务器（标记 `2026.11.20.3`）

- 上传接口接受最长 50 字符的 OTA 标签（如 `1.16.1-nu2`）；此前 4.4.1 的 `--ota-tag` 上传会收到 422。渠道当前版本通过 `version_compare` 选择，因此商店版本会排在其自身 OTA 标签之后。控制台上传表单也支持标签。

## [4.4.1] - 2026-11-20

引入 OTA 版本标签：网页修复可以 `<version>-nu<N>` 格式无线发布，例如 `1.16.1-nu2`，让应用表明当前运行的是 OTA 版本，且仍需后续商店版本。

### 新增

- **CLI `deploy --ota-tag nu`** 以 `<package.json version>-nu<N>` 发布。N 统计该渠道在同一版本上已有的 OTA 构建，版本变化后从 1 重新开始。`--min-native` 现在默认使用 `android/app/build.gradle` 中的 `versionName`，避免将依赖新插件的网页代码下发给旧原生安装包。不高于该 `versionName` 的版本会被拒绝并提示提高补丁版本：运行 1.16.0 的设备不会收到 `1.16.0-nu1`，因为标签排序低于其基础版本。
- **CLI `deploy --dry-run`** 只输出版本、渠道和最低原生版本，不上传文件。
- **CLI `ota-tag`** 只输出下一个标签，供本地签名脚本在 `bundle create` 时写入相同版本。
- 导出 **`compareVersions`**，供应用按插件统一的版本顺序自行比较版本。

### 修复

- **统一版本顺序**（`src/core/version-order.ts`、Android `VersionOrder.kt`）。JavaScript 曾按文本比较预发布标签，导致 `1.16.1-nu10` 排在 `1.16.1-nu9` 之前，`checkForUpdate()` 因而认为第十个 OTA 构建不是更新。若干辅助方法按点分割 `1.16.1-nu1` 并把 `1-nu1` 误读为 0。Android 忽略标签，冷启动后待切换的 `-nu2` 可能被误判为不高于运行中的 `-nu1` 并清理。服务器 PHP 的 `version_compare` 原本排序正确，无须修改。

## [4.4.0] - 2026-11-20

为 Flutter 应用加入 Dart 代码更新。Capacitor 插件本身未变；此版本包含 Flutter SDK 1.1.0（pub.dev 上的 `native_update`）所需 CLI 和协议。

### 新增

- **CLI `bundle flutter-patch <release.apk>`** 从正式版 APK 生成 Dart 代码补丁（`lib/<abi>/libapp.so`），并在旁边写入对应引擎标识 `.runtime-keys`，即 APK 中 `libflutter.so` 的 SHA-256。
- **CLI `deploy --payload-type dart_aot`** 上传补丁。`--runtime-keys` 可覆盖引擎列表；默认读取相邻的 `.runtime-keys` 文件。

### 服务器（标记 `2026.11.20.1`）

- 构建可以使用 `dart_aot` 类型。只有请求代码更新、且运行匹配引擎的 Flutter 应用会收到它；引擎不匹配时返回 `RUNTIME_MISMATCH`，其他 SDK 不会收到该类型。

### 真机与线上服务器验证

- 补丁在下次冷启动加载；若连续两次启动没有确认，会回滚且不再下发（`ROLLED_BACK`）。错误引擎标识和伪造签名均被拒绝。安装新 APK 后，即使版本字段未变，旧补丁也会被搁置。
