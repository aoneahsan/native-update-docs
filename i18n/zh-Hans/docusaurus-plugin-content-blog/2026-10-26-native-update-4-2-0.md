---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Native Update 4.2.0 发布说明：更新检查会报告账单暂停状态，并附带应用可以显示的消息。"
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 于 2026 年 10 月 26 日发布到 npm。截至 4.2.4 的补丁版本也列在下方。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [4.2.4] - 2026-11-19

在真机发现并验证的 Android 原生修复。由于修改位于原生代码，使用方需要发布新的商店或侧载安装包；OTA 更新包无法携带这些修复。

### 修复

- **未填写 `maxBundleSize` 时，扁平 `configure({ config })` 无法启动 Android OTA。**可选字段原先通过缺键即抛异常的 org.json getter 读取，导致配置失败。现已对所有可选字段安全处理 null（ISSUE-14）。
- **更新检查失败被当作“无更新”。**原生检查现在记录失败原因，`checkForUpdate()` 与 Web 一样拒绝并返回 `NETWORK_ERROR`。
- **Android 的 `applyUpdate()` 找不到已下载更新包。**`list()` 原来将更新包作为字符串返回；现已恢复数组，避免无法应用及重复下载（ISSUE-15）。
- **已应用更新包再次调用自身的 `configure()` 时被锁定拒绝。**重复且相同的配置现在可以成功；更改配置仍须先 `reset()`（ISSUE-16）。
- **每次冷启动都会丢失已应用更新包。**更新包路径现在保存在 Capacitor 会恢复的位置；商店升级后，绑定旧原生安装包的更新包会退役（ISSUE-17）。
- **旧更新包一直留在设备。**健康启动后只保留当前包、回滚目标及较新的暂存下载；`delete({ keepVersions })` 不会移除当前包或回滚目标（ISSUE-18）。
- **应用内评价结果增加类型化字段**：Android 和 iOS 使用 `displayed` 与 `canRequest`；`shown` 和 `allowed` 作为兼容字段再保留一个次版本（ISSUE-11）。

## [4.2.3] - 2026-11-16

### 变更

- 发布 CLI 改用 `commander` 15，命令和选项不变。
- 使用 Node 26.13.1 LTS 上的 Rollup 4.68 重建更新包，并将依赖升级到最新稳定版。API 不变；包及 CLI 仍要求 Node 24.16 或更新版本。

## [4.2.2] - 2026-11-04

### 修复

- **每个应用中出现“Capacitor plugin App already registered”。**构建产物曾内联 `@capacitor/app` 和 `@capacitor/device`，使插件在宿主应用已有副本之外再次注册。现在将所有 `@capacitor/*` 包设为外部依赖，并把 `@capacitor/app`、`@capacitor/device` 声明为可选同级依赖。API 不变。

### 变更

- CLI 改用 `ora` 10（Node 22 门槛，低于此包自身要求），依赖升级到最新稳定版。

## [4.2.1] - 2026-10-30

### 修复

- **启用 R8 的 Android 正式版构建。**插件通过 `consumerProguardFiles` 向使用它的应用提供 R8 规则，因此启用 `minifyEnabled true` 的正式版无须自行添加规则。此前缺少 Google Play services 类路径的应用会因 Play Core 评价库引用 `com.google.android.gms.common.annotation.NoNullnessRewrite` 而构建失败。可移除宿主应用为此添加的 `-dontwarn`。API 不变。

## [4.2.0] - 2026-10-26

### 新增

- **更新检查中的账单暂停标志。**托管服务在开发者账户超出套餐额度且超过宽限期时，即使应用有较新版本，也会暂停交付。`checkForUpdate()` 和 `getLatest()` 会返回 `held: true`、被暂停的 `version` / `latestVersion` 及 `heldMessage`。`available` 保持 `false`，因此不会下载；应用可向用户显示 `heldMessage`。适用于 Web、Android 和 iOS；不发送这些字段的服务器不受影响。
