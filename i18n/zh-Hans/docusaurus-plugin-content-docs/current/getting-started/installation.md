---
sidebar_position: 1
title: 安装
description: 在新的或现有的 Capacitor 9 项目中安装 native-update 插件，完成原生平台同步并验证安装。
keywords: [native-update 安装, capacitor 插件安装, native-update 配置, OTA 安装]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# 安装

本指南在现有 Capacitor 9 项目中安装 `native-update`。如果您还没有 Capacitor 项目，请先参照 [Capacitor 官方文档](https://capacitorjs.com/docs/getting-started)创建。v5 的最低要求是 Node.js 24.16、Capacitor 9、iOS 16 和 Android API 26。

## 准备工作

| 要求 | 最低版本 | 说明 |
|---|---|---|
| Node.js | 24.16.0 | 软件包声明此下限，并在 CI 中验证。 |
| Yarn | 4.x（建议） | 本仓库使用 Yarn 4.18.1；使用方也可沿用应用项目的包管理器。 |
| Capacitor | `@capacitor/core ^9.0.0` | 插件的同级依赖；v5 不支持更早的主版本。 |
| Xcode | 15+ | 仅构建 iOS 时需要；支持 Apple Silicon Mac。 |
| Android Studio | Hedgehog（2023.1）或更新版本 | 仅构建 Android 时需要。 |
| JDK | 21 | Android 构建和 CI 使用。 |
| Android | API 26+ | 插件按 API 37 编译；宿主应用自行决定目标 SDK。 |

## 第 1 步 — 添加软件包

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

安装内容包括：

- TypeScript SDK（`dist/esm/`）；
- CLI（`cli/index.js`，命令名为 `native-update`）；
- Android 源码（`android/src/main/`，由 Capacitor Gradle 插件自动发现）；
- iOS 源码（`ios/Plugin/`，由 `NativeUpdate.podspec` 引用）。

## 第 2 步 — 同步原生项目

```bash
npx cap sync
```

该命令会：

- 注册插件的 Android 模块，使其清单合并进应用构建；
- 将插件加入 `android/app/capacitor.build.gradle`；
- 将 Pod 条目加入 `ios/App/Podfile`；
- 如果已安装 Xcode，在 iOS 上运行 `pod install`。

只同步一个平台时，可运行 `npx cap sync ios` 或 `npx cap sync android`。

## 第 3 步 — iOS 专项设置

`cap sync` 后，打开一次 iOS 工作区：

```bash
cd ios/App && open App.xcworkspace
```

此时 Pod 已加入项目。Live Update 一般不需要修改 `Info.plist`，但**后台更新**需要下列能力和键；详见 [iOS 平台指南](/platforms/ios)：

- 能力：**Background Modes** → **Background fetch**。当前实现注册的是 `BGAppRefreshTask`，不是 `BGProcessingTask`。
- Info.plist：`BGTaskSchedulerPermittedIdentifiers` 数组，其中包含插件任务标识符。

## 第 4 步 — Android 专项设置

`npx cap sync` 会注册插件模块。完成 Android 构建后，请检查合并后的清单。如果启用带操作按钮的后台通知，请检查宿主应用的 `android/manifest-additions.xml` 中的接收器条目。插件声明：

- `INTERNET`：始终授予；
- `ACCESS_NETWORK_STATE`：供识别网络状态的后台更新使用；
- `POST_NOTIFICATIONS`：Android 13+ 上启用后台更新通知时需要；
- `FOREGROUND_SERVICE`：由插件清单声明。当前后台工作任务只检查更新可用性，不下载更新包，也不启动前台服务；请根据应用实际行为审查合并后的清单。

构建后，在 `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml` 检查结果。完整权限审计见 [Android 平台指南](/platforms/android)。

## 第 5 步 — 验证安装

在应用入口加入简单检查：

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

运行应用：

```bash
npx cap run ios     # or: npx cap run android
```

安装成功时日志为 `[native-update] initialized? false`。这里的 `false` 是正常的，因为您还没有调用 `initialize()`；下一篇[快速开始](/getting-started/quick-start)会完成初始化。如果看到「Plugin not implemented on android/ios」，说明原生源码未被纳入构建；请重新运行 `npx cap sync`，再清理原生构建（Android 使用 `./gradlew clean`，iOS 使用 **Product → Clean Build Folder**）。

## 第 6 步 — 可选：全局安装 CLI

CLI 已包含在 `native-update` 软件包中；完成第 1 步后，就能直接运行 `npx native-update <command>`。若希望全局使用：

```bash
npm install -g native-update

native-update --help
```

后续[快速开始](/getting-started/quick-start)会使用 CLI 生成签名密钥并创建第一个更新包。

---

## 常见安装错误

### 「Plugin not implemented on android」

运行 `npx cap sync android`，然后在 Android Studio 执行 **Build → Clean Project** 和 **Build → Rebuild Project**。如果仍失败，打开 `android/app/build.gradle`，确认包含 `implementation project(':native-update')`；Capacitor Gradle 插件通常会自动添加。

### 「Plugin not implemented on ios」

运行 `cd ios/App && pod install --repo-update`。如果在 Apple Silicon 上因架构问题导致安装失败，可加上 `arch -x86_64` 前缀重试。

### 「Cannot find module 'native-update' or its corresponding type declarations」

重启 TypeScript 服务器。在 VS Code 中按 Cmd+Shift+P，选择 **TypeScript: Restart TS Server**。软件包通过 `package.json` 的 `types` 字段提供 `dist/esm/index.d.ts`，但编辑器缓存可能未及时更新。

### 安装时出现 `peerDependencies` 警告

`native-update` v5 要求 `@capacitor/core ^9.0.0`。如果项目使用旧主版本，请先运行 `npx @capacitor/cli@latest migrate` 升级原生外壳。

### 更新包体积问题

请查看应用正式构建中实际安装的版本大小；此软件包没有独立的「轻量版」。

---

## 后续步骤

- **[快速开始](/getting-started/quick-start)**：完成首次 OTA 更新。
- **[CLI 参考](/reference/cli/overview)**：了解 `keys generate`、`bundle create` 和 `bundle sign`。
- **[后端概览](/backend/overview)**：了解托管服务和自有服务器。

---

<div className="nu-author-card">
由 Native Update 团队维护。发现问题或有步骤不清楚？<a href="https://nativeupdate.aoneahsan.com/contact">请告诉我们</a>。
</div>
