---
sidebar_position: 6
title: bundle flutter-patch：从 Flutter APK 制作 Dart 代码更新
description: native-update bundle flutter-patch 从 Flutter 发布版 APK 生成 dart_aot 补丁 ZIP 及匹配的引擎哈希，供侧载的 Android native_update 应用使用。
keywords: [native-update flutter-patch, flutter code push, dart_aot, flutter ota code update, libapp.so patch]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch`：从 Flutter APK 制作代码更新

**`native-update bundle flutter-patch <apk>` 读取 Flutter 发布版 APK，生成包含已编译 Dart 代码的补丁 ZIP（APK 中各架构的 `lib/<abi>/libapp.so`），以及记录适用 Flutter 引擎的 `.runtime-keys` 文件。** 使用 `--payload-type dart_aot` 发布 ZIP。只有启用了代码更新的 [`native_update` 1.1.0 及以上版本](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds)会接收；从 Google Play 安装的构建不会接收。

此命令只处理本地文件，不发起网络请求。

## 命令格式

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| 选项 | 默认值 | 说明 |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | 补丁 ZIP 的输出位置；旁边还会写入 `<file>.runtime-keys` |
| `--assets <dir>` | — | 也包含该目录中的文件，应用可通过 `NativeUpdate.file()` 读取 |

## 示例

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` 会自动读取 `patch.zip.runtime-keys`。不传 `--signature` 时，服务器使用应用存储的密钥签署补丁；若使用您自己的密钥，请先运行 [`bundle sign`](./bundle-sign.md)。

## 引擎密钥

`.runtime-keys` 保存 APK 中 `libflutter.so` 的 SHA-256。设备发送其正在运行的引擎哈希；只有匹配时服务器才提供补丁。其他安装版本得到 `RUNTIME_MISMATCH`，继续使用原有代码。制作补丁时使用与用户 APK 相同的 Flutter 版本；升级 Flutter 后，须先发布新 APK，再发布基于新版本制作的补丁。
