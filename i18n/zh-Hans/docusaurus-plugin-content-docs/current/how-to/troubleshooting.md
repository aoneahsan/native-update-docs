---
sidebar_position: 7
title: 排查更新问题
description: 使用真实的 SDK 方法，排查未检测到更新、下载失败、安装被拒、崩溃回滚和控制台数据不一致。
keywords: [native-update 故障排查, capacitor ota 无法更新, 未检测到更新, 下载失败, 更新后回滚, native-update 调试]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# 操作指南：排查更新问题

从上到下逐项检查。多数「更新不工作」报告由渠道或应用 ID 不匹配引起，并非插件缺陷。

## 未检测到更新

1. **渠道须与上传目标一致。**设备一次只检测一个渠道，构建必须在同一渠道中处于有效状态。

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **应用 ID 和 API 密钥须属于控制台中的同一个应用。**使用其他应用的密钥会导致没有更新，或返回 401。
3. **新包版本必须高于**设备报告的版本。相同或更低版本不会提供。
4. **灰度比例：**分阶段发布时，不在当前比例内的设备正确地收到 `UP_TO_DATE`。可在控制台提高比例，将设备纳入范围。
5. **直接检查网络请求。**SDK 以 `X-API-Key`、`X-Device-ID`、`X-Current-Version` 和 `X-Platform` 标头请求 `GET {serverUrl}/v1/updates/check?channel=…`：

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   如果响应是 `{"available": false}`，说明后端在该渠道没有更新的版本；应检查上传记录，而非应用代码。

## 下载失败

1. **观察进度和状态事件。**与下载相关的事件只有以下两种：

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **校验和不匹配会按设计中止安装。**重新创建并上传更新包，不要反复重试同一份产物。
3. **生产环境强制要求 HTTPS。**普通 `http` 的 `downloadUrl` 会被拒绝；请通过 HTTPS 提供更新包。
4. **网络不稳定：**下载失败后按退避间隔重试，不要不断重新检测服务器：

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## 安装失败或被拒绝

1. **排查签名或校验和问题时，明确验证更新包：**

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **签名验证：**`liveUpdate.publicKey` 中配置的公钥必须与签名私钥匹配。若正在轮换密钥，参见[轮换签名密钥](/how-to/rotate-signing-keys)。
3. **`minNativeVersion` 门槛：**如果设备原生二进制文件低于更新包要求，后端不会提供该包。应先发布商店更新。

## 更新后崩溃与回滚

1. **每次成功启动都要调用 `notifyAppReady()`。**否则插件会认定新包有问题并自动回滚：

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **手动恢复：**`await NativeUpdate.reset()` 将设备恢复到应用自带的原始包；`NativeUpdate.list()` 加 `NativeUpdate.set(bundle)` 可重新启用指定的已下载包。
3. 完整策略（自动、服务器端和单设备）参见[回滚有问题的更新包](/how-to/roll-back-bundle)。

## 控制台检查

- **构建一直显示「处理中」：**上传尚未完成暂存；如果始终未变为「有效」，可重新上传。
- **构建未到达设备：**依次确认渠道、应用 ID、有效状态和灰度比例。
- **登录问题：**控制台使用 Google 登录；可清除控制台域名的 Cookie，或试用隐私窗口。

## 调试日志

开发时可在插件初始化配置中启用详细 SDK 日志：

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

然后用实际的状态检查方法查看：

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## 平台提示

- **iOS 评价提示**受 Apple 的展示次数限制。请在设备上测试 `requestReview()`；`result.shown`（或兼容字段 `displayed`）只表示请求流程已完成，不表示评价界面确实出现。
- **Android Play 应用内更新**（`getAppUpdateInfo()`、`performImmediateUpdate()` 等）要求应用从 Play Store 安装，并在具备 Play 服务的设备上运行。
- **iOS 后台更新**需要启用「后台 App 刷新」，并在 Xcode 中开启对应后台能力。

## 仍有问题？

请收集插件版本、平台和操作系统版本、`sync()` 返回的状态，以及 `updateStateChanged` 事件，然后通过[联系页面](https://nativeupdate.aoneahsan.com/contact)发给我们。
