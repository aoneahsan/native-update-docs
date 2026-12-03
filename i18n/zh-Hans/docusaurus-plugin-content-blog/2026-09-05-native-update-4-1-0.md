---
slug: native-update-4-1-0
title: Native Update 4.1.0
description: "Native Update 4.1.0 发布说明：可以连同本地签名上传更新包，deploy 会读取相邻的 .sig 文件。"
tags: [release]
date: 2026-09-05
mdx:
  format: md
---

Native Update 4.1.0 于 2026 年 9 月 5 日发布到 npm。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

## [4.1.0] - 2026-09-05

### 修复

- **本地签名的更新包终于可以连同签名上传（ISSUE-08）。** 此前已有 `builds.signature` 字段，模型会返回它，`/v1/updates/check` 也会发送它，但上传验证不接受签名，两条存储路径都不读取输入中的签名。因此 `native-update bundle sign` 生成的独立 `.sig` 文件无法送到服务器；每个构建都保存为 `signature: null`。设置了 `requireSignature: true` 的应用会在**设备端**拒绝下载，表现得像没有收到更新。现在控制台和公共 API 的 `POST /apps/{app}/builds` 都接受可选的 `signature`，保存后随更新检查结果发送。

### 新增

- `native-update deploy --signature <file>`，并且会**自动读取同目录的 `.sig` 文件**，让已记录的本地签名流程无需额外标志即可完整运行。
- `bundle sign` 在 `.sig` 中记录 `bundleSha256`。`deploy` 会**拒绝**上传校验和与待发布更新包不匹配的签名。服务器没有对应公钥，无法发现这种不匹配；缺少这道检查会导致设备全部拒绝一个已发布版本。

### 说明

- 调用方提供的签名**优先于服务器签名**，不会被悄悄替换。若用服务器密钥替代客户密钥为更新包签名，服务器检查可能正常，设备却会拒绝该版本。
- 服务器刻意**不验证**调用方提供的签名，因为它没有对应的公钥。设备使用编入应用安装包的公钥验证，失败时拒绝更新。
