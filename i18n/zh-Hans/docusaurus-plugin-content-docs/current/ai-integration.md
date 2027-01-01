---
title: AI 集成指南
description: 供 AI 开发代理接入 native-update 的快速参考。
sidebar_position: 9
mdx:
  format: md
---

本页供 Claude Code、Cursor、Copilot 等 AI 开发代理在 Capacitor 项目中接入 `native-update` 时快速查阅。

## 安装

```bash
yarn add native-update
```

## 核心概念

Native Update 提供五项主要功能：

1. **Live Update（OTA）**：无需等待应用商店审核即可交付 JS、HTML、CSS 更新。
2. **App Update**：管理 Google Play 和 App Store 中的原生应用更新。
3. **App Review**：请求应用内评价。
4. **Background Update**：通过原生定时任务检查更新是否可用，并可选择通知用户。
5. **Update Floor**：每个平台仍接受的最低版本；低于它时应用先自行更新，再显示提示，拦截模式下显示全屏拦截界面。

## 快速开始

### 基本设置

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID issued by the dashboard; not the native package ID
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### Live Update（OTA）

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### 应用商店更新

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

在 Android 上，先监听 `appUpdateReady`，再开始下载。更新准备就绪后提示用户重启；只有用户确认时才调用 `completeFlexibleUpdate()`。在 iOS 上打开 App Store 页面。

### 应用评价

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### 最低版本（第 3 层）

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

最低版本在服务器上按应用和平台设置（`npx native-update floor set <app> --platform android --min-version 1.16.0`）。Web 始终得到 `allow`。低于最低版本时，插件会自行运行 Play 的即时更新和 OTA 检查，首次运行时最多等待 `firstRunWaitMinutes`（10）分钟，然后报告 `notice` 和 `startsLeft`；计入的启动达到 `graceStarts`（3）次时，`mode: 'block'` 会报告 `block`。对于 Tauri 窗口或浏览器扩展，请从 `native-update/update-floor` 导入 `createUpdateFloor`（不导入 Capacitor），并搭配 `tauriUpdateStep` / `extensionUpdateStep`；扩展按 `extensionGraceDays`（7）天计算，而不是启动次数。通信格式：`docs/protocol/CLIENT-PROTOCOL.md` 第 6 节。

**显示什么**。`opensLeft` 是应用在被阻止之前还能打开的次数。在从不阻止的观察模式下它是 `null`：只说需要更新，不要给出次数。`startsLeft` 在观察模式下也会计数，它的最后一次启动就是被阻止的那一次。对于扩展，只有 `mode` 为 `block` 时才显示 `daysLeft`。

**扩展和 Tauri 窗口**。安装 [`native-update-client`](https://www.npmjs.com/package/native-update-client)（`/tauri` 或 `/extension`）：它会在合适的时刻读取，并告诉您该显示什么。如果想用本包自己控制，请把您自己的页面作为第三个参数传入：`extensionUpdateNow(browser.runtime, openUrl, listingUrl)` 或 `tauriUpdateNow(updater, openUrl, downloadUrl)`。服务器没有商店链接时会打开它；两者都没有时，Update Now 就没有可打开的页面。

## API 参考

### Live Update 方法

| 方法 | 说明 | 返回值 |
|---|---|---|
| `sync(options?)` | 在 Android 和 iOS 上检查更新；下载和应用应分别调用专用方法 | `Promise<SyncResult>` |
| `download(options)` | 下载指定版本 | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | 将更新包设为应用资源：`'now'` 默认立即切换；`'next-start'` 自 4.4.5 起可暂存到下次冷启动 | `Promise<void>` |
| `reload()` | 使用当前更新包重新加载应用 | `Promise<void>` |
| `reset()` | 恢复到原始资源 | `Promise<void>` |
| `current()` | 获取当前更新包信息 | `Promise<BundleInfo>` |
| `list()` | 列出全部已下载更新包 | `Promise<BundleInfo[]>` |
| `delete(options)` | 删除更新包 | `Promise<void>` |
| `notifyAppReady()` | 确认更新包运行正常 | `Promise<void>` |
| `getLatest()` | 查询最新版本 | `Promise<LatestVersion>` |
| `setChannel(channel)` | 切换更新渠道 | `Promise<void>` |
| `setUpdateUrl(url)` | 已弃用且不起作用；改用重置后重新初始化 | `Promise<void>` |

### App Update 方法

| 方法 | 说明 | 返回值 |
|---|---|---|
| `getAppUpdateInfo()` | 获取应用商店更新信息 | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | 请求立即更新 | `Promise<void>` |
| `startFlexibleUpdate()` | 开始后台下载 | `Promise<void>` |
| `completeFlexibleUpdate()` | 安装已下载更新 | `Promise<void>` |
| `openAppStore(options?)` | 打开应用商店页面 | `Promise<void>` |

### App Review 方法

| 方法 | 说明 | 返回值 |
|---|---|---|
| `requestReview()` | 请求应用内评价 | `Promise<ReviewResult>` |
| `canRequestReview()` | 检查是否符合请求条件 | `Promise<CanRequestReviewResult>` |

### 最低版本方法

| 方法 | 说明 | 返回值 |
|---|---|---|
| `checkUpdateFloor({ trigger })` | 读取最低版本并作出判断；`trigger` 为 `cold-start` 或 `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | 上一次的判断结果，不发出请求 | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | 隐藏提示直到下次启动（不会隐藏拦截界面） | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | 打开商店页面进行更新 | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | 清除已保存的最低版本状态（用于测试） | `Promise<void>` |

## 配置选项

`configure()` 接收嵌套的 `UpdateConfig`，各功能区域均为可选：

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

每个配置块的完整字段列表见 `src/definitions.ts` 或[配置指南](https://docs.nativeupdate.com/reference/sdk/core/config/)。

## 事件监听

可用事件如下，载荷类型见 `src/definitions.ts`：

| 事件 | 触发时机 |
|---|---|
| `downloadProgress` | OTA 更新包下载进度变化，载荷包括 `percent`、`bytesDownloaded`、`totalBytes`、`bundleId` |
| `updateStateChanged` | OTA 更新包状态变化：待处理 → 下载中 → 就绪 → 已激活或失败 |
| `backgroundUpdateProgress` | 后台更新进入下一个阶段 |
| `backgroundUpdateNotification` | 后台更新通知显示或被点击 |
| `appUpdateStateChanged` / `appUpdateProgress` | 原生应用商店更新状态或进度变化 |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | 应用商店更新生命周期事件 |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | 用户操作应用更新通知 |
| `updateFloorChanged` | 最低版本重新作出判断（`UpdateFloorStatus`：`verdict`、`opensLeft`、`startsLeft`、`daysLeft`、`noticeDismissed` 等） |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## 更新渠道

| 渠道 | 常见用途 |
|---|---|
| `development` | 内部构建与测试更新包 |
| `staging` | 发布前验证 |
| `production` | 正式用户 |

渠道名称不会自动设定检查间隔或安装策略。原生应用自行决定何时调用 `checkForUpdate()`、`downloadUpdate()` 和 `applyUpdate()`。

## 后端要求

最简单的接入方式是使用 [nativeupdate.com](https://nativeupdate.com) 托管后端：在免费控制台注册应用、上传更新包，并获取 `serverUrl` 和 API 密钥。如果运行自建服务器，则必须实现以下契约；完整说明见[服务器要求](https://docs.nativeupdate.com/backend/overview/)。

### GET {serverUrl}/v1/updates/check?channel={channel}

插件发送的请求头包括 `X-API-Key`、`X-Device-ID`、`X-Current-Version`、`X-Platform`，以及已知时的 `X-App-Version`。原生构建还会发送客户端身份请求头（`X-Android-Package`、`X-Android-Cert-Sha256` / `-Sha1`、`X-Ios-Bundle-Id`）；见下文“将 API 密钥限制为指定客户端”。

无更新时返回带有 `available: false` 的 `200`；有更新时返回带有以下正文的 `200`：

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` 必须是返回更新包 ZIP 的 HTTPS URL。

最低版本功能使用同一密钥，新增三个设备路由：`GET /v1/update-floor?platform=` 返回 `{"floor": {...}}` 或 `{"floor": null}`，另有 `POST /v1/update-floor/reports` 和 `/v1/update-floor/recovered`。没有这些路由的服务器会让所有应用保持 `allow`。数据格式：`docs/protocol/CLIENT-PROTOCOL.md` 第 6 节。

## 将 API 密钥限制为指定客户端

`nu_app_…` API 密钥原本就要**放入应用**；无须仅为了隐藏它而搭建自己的后端。控制台的**应用 → API 密钥 → 限制**中，可指定每个密钥允许的客户端：

- **Web**：允许的来源，支持精确值 `https://app.example.com` 或通配符 `https://*.example.com`。浏览器会附带 `Origin` 请求头，因此 Web 应用可以直接访问更新 API。非浏览器客户端可伪造该请求头；来源限制可以约束普通浏览器使用，但不能证明调用者身份。`/v1/*` API 允许 CORS；每个密钥的限制仍由服务器检查。
- **Android**：按包名及签名证书 SHA-256/SHA-1 限制应用。可使用 `keytool -list -printcert` 查询；同时添加上传密钥证书和 Play App Signing 证书。
- **iOS**：按 Bundle ID 限制应用。

没有任何限制的密钥默认可从任意位置使用。客户端不满足限制时，服务器返回 `403 { error: { code: "API_KEY_RESTRICTED", … } }`。

原生更新检查会由插件自动发送所需请求头。如果自行发起 **fetch**，先读取应用身份并添加相应请求头：

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**适用条件与边界**：Android/iOS 限制只对使用 **native-update 3.2.0 或更新版本**构建的应用生效。旧版应用不发送身份信息，因此会被 Android/iOS 限制拒绝；Web 限制适用于任意版本。原生身份请求头由**客户端自行声明**，类似 Google Maps API 密钥的应用限制：它们可以阻止跨站或随意复用密钥及滥用额度，但不能抵挡手工重放请求头的攻击者。浏览器中的 Web `Origin` 由浏览器控制，浏览器外则可以伪造。

## CLI 工具

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

生成的更新包可通过控制台、公共管理 API 或下文 `deploy` 命令上传。

## 公共管理 API（访问令牌）

控制台中的操作也可以通过 HTTP API 完成：创建和配置应用、创建和轮换 API 密钥、管理签名密钥、备份密钥库、上传和发布更新包、推广到其他渠道、调整发布比例等。CI、脚本或代理可以据此管理应用的完整生命周期。

**有两类令牌，不能互换。**

| 令牌 | 前缀 | 使用方 | 可存放位置 |
|---|---|---|---|
| 应用 API 密钥 | `nu_app_…` | 应用中的插件，访问 `/api/v1/updates/check` | 随应用发布；用客户端限制收紧使用范围。 |
| **访问令牌** | `nu_pat_…` | **您、CI 或代理**，访问 `/api/public/v1/*` | **只能存于服务器或 CI 密钥管理器；绝不放入浏览器或仓库。** |

访问令牌是用户级密钥，不受来源限制。持有者可管理该令牌所绑定的应用，因此应像密码一样保管。

**创建方式**：控制台 → **访问令牌** → *新建令牌*。选择允许管理的应用，或启用**全部应用**，覆盖现有及未来创建的所有应用。仅在确有需要时授予构建、应用或密钥删除权限。创建后可随时从该页面复制令牌。

**访问令牌只能在控制台管理**。没有创建、轮换或删除令牌的 API；泄露的令牌无法再创建其他令牌或扩大权限。`GET /token` 会报告 `all_apps` 和令牌的应用列表。

### 认证

```
Authorization: Bearer nu_pat_…
```

基础 URL：`https://api.nativeupdate.com/api/public/v1`。如果传输层占用了 `Authorization`，也可使用 `X-Access-Token: nu_pat_…`。

**先从这里开始。**`GET /token` 告知代理自身身份和可管理的应用，无须猜测应用 ID：

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### 端点

`{app}` 接受数字 ID，或服务器生成的 UUID 字符串 `app_id`，例如 `550e8400-e29b-41d4-a716-446655440000`。

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/token` | 查询令牌身份、`all_apps` 标志及可管理应用 |
| GET · POST | `/apps` | 列出应用；**创建应用**，并自动附加到限定应用范围的令牌 |
| GET · PATCH · DELETE | `/apps/{app}` | 查看、编辑名称/平台/描述；删除需 `apps.delete` 且会级联 |
| GET · POST | `/apps/{app}/api-keys` | 列出安全字段；创建密钥，返回一次 `plaintext_key`，最多 3 个有效密钥 |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | 查看密钥；删除需 `keys.delete` |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | 生成新密钥；重新读取明文，旧密钥可能返回 409 `PLAINTEXT_UNAVAILABLE` |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | 设置来源、Android 和 iOS 限制；空正文清除限制 |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | 立即停用；或标记为待退役 |
| GET · POST | `/apps/{app}/signing-key` | 查看公钥与指纹（无密钥时 `{configured:false}`）；创建，已存在时 409 `SIGNING_KEY_EXISTS` |
| POST | `/apps/{app}/signing-key/rotate` | 轮换；无有效密钥时 409 `NO_ACTIVE_SIGNING_KEY` |
| GET · POST · DELETE | `/apps/{app}/keystore` | 备份元数据；上传或替换不超过 10 MB 的私有 `.zip`；删除 |
| GET | `/apps/{app}/keystore/download` | 将 `.zip` 作为 `application/zip` 流式返回，不提供公开 URL |
| GET | `/apps/{app}/builds` | 列出构建，可按 `?channel=`、`?status=` 筛选 |
| GET | `/apps/{app}/builds/{build}` | 构建详情 |
| POST | `/apps/{app}/builds` | **上传更新包；进入队列，返回 202**，支持 `mandatory` 标志 |
| PATCH | `/apps/{app}/builds/{build}` | 修改 `status`、`release_notes`、`mandatory`；未就绪时设为 active 会返回 422 `BUILD_NOT_READY` |
| POST | `/apps/{app}/builds/{build}/promote` | 通过 `target_channel` 复制到另一渠道 |
| PATCH | `/apps/{app}/builds/{build}/rollout` | 修改 `rollout_percentage`（0 停止）或 `enabled`（暂停/恢复） |
| DELETE | `/apps/{app}/builds/{build}` | 删除；需要 `builds.delete` 权限 |
| GET · PUT | `/apps/{app}/update-floor` | 每个平台的最低版本及其未达标设备 · 设置一个平台（`platform` 加上 `min_version`、`min_version_code`、`mode`、`first_run_wait_minutes`、`grace_starts`、`extension_grace_days`、`store_url` 中的任意项；省略则保留，`null` 则清除） |
| GET | `/jobs/{jobId}` | 查询队列任务状态 |

机器可读的 OpenAPI 3.1 规范：<https://docs.nativeupdate.com/openapi/public-api.json>

**供代理读取的原始 Markdown**。公共 API、AI 集成及更新日志页面也以去掉 frontmatter 的形式提供于 `/raw/<name>.md`，索引位于 <https://docs.nativeupdate.com/raw/manifest.json>。实现 API 时可读取这些文件，无须抓取渲染后的 HTML。

### 上传：立即返回 202，随后上线

签名和存储更新包不能长期占用请求，因此上传**始终进入队列**。先取得任务 ID，再读取任务，直到它报告 `completed` 或 `failed`。任务响应中的 `live` 块指明服务在哪里公布每次变化，因此客户端只需监听，无须定时读取。

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**代理必须等待 `completed`，不能直接假定上线**。202 只表示*已接受*，不是*已上线*。任务报告 `completed` 前，构建会保持 `processing`，设备看不到它。若任务 `failed`，应读取 `error`；构建不会上线，所有者也会收到邮件。`live` 是一个 Supabase Realtime Broadcast 频道：用可发布密钥 `key` 加入 `realtime:<topic>`，加入后读取一次任务，之后每收到一条 `kind` 为 `jobs` 的 `signal` 就再读取一次。消息只是提醒，真正的答案是读取到的任务。若令牌属于其他账户，或服务器不发送信号，`live` 为 `null`：这时请以逐渐加大的间隔读取（2 秒、4 秒……30 秒）。正常处理通常不到一分钟，`npx native-update jobs status <id> --wait` 会替您完成这一切。

### 对应的 CLI 命令

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### 错误

所有错误都使用同一信封结构：

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| 状态 | 代码 | 含义 |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`、`INVALID_ACCESS_TOKEN_FORMAT`、`ACCESS_TOKEN_NOT_FOUND`、`ACCESS_TOKEN_INVALID` | 未提供、格式错误、未知、撤销或过期的令牌 |
| 403 | `TOKEN_PERMISSION_DENIED` | 令牌缺少可选删除权限（`builds.delete`、`apps.delete`、`keys.delete`）；见 `details.required_permission` |
| 404 | `APP_NOT_FOUND`、`BUILD_NOT_FOUND`、`KEY_NOT_FOUND`、`KEYSTORE_NOT_FOUND`、`JOB_NOT_FOUND` | 资源不存在，或不属于此令牌允许的应用；两种情况刻意无法区分 |
| 409 | `VERSION_ALREADY_EXISTS`、`BUNDLE_ID_TAKEN`、`SIGNING_KEY_EXISTS`、`NO_ACTIVE_SIGNING_KEY`、`PLAINTEXT_UNAVAILABLE` | 前置条件冲突或缺失 |
| 422 | `VERSION_NOT_NEWER`、`ALREADY_IN_CHANNEL`、`APP_LIMIT_REACHED`、`MAX_KEYS_REACHED`、`BUILD_NOT_READY`、`KEYSTORE_MUST_BE_ZIP` | 业务语义上被拒绝；可能需要提高版本、释放额度或压缩密钥库 |
| 429 | `KEY_ACTION_RATE_LIMITED` 等 | 超出频率限制：每分钟 120 个请求、每小时 30 次上传，或单个密钥操作限制；见 `Retry-After` |

**404 不一定表示资源已删除**。应用范围不匹配时也刻意返回 404，防止外部探测有哪些应用。如果您认为某应用 ID 正确却得到 404，请先调用 `GET /token` 核对令牌的应用列表。

## 平台专用设置

### Android

插件的 Gradle 配置已包含 Google Play App Update 和 Play Review 库；不要再加入旧版 `com.google.android.play:core` 组件。后台检查所需的合并权限和工作任务设置见 [Android 指南](https://docs.nativeupdate.com/platforms/android/)。

### iOS

商店跳转和评价提示使用原生 API。后台检查要求宿主应用设置 `BGTaskSchedulerPermittedIdentifiers` 并启用后台获取能力；见 [iOS 指南](https://docs.nativeupdate.com/platforms/ios/)。

### Web

Web 实现可以检查 Service Worker 注册项是否有更新，也提供更新包下载 API。`applyUpdate()` 会记录已验证更新包并重新加载当前页面，但不会向原生 WebView 安装资源，也不会替换网站已部署的文件。Android Play 和 iOS App Store 流程应只在相应原生平台使用。

## 安全建议

1. 更新 URL 始终使用 **HTTPS**。
2. 保持 RSA 签名验证启用（`RSA-SHA256`、PKCS#1 v1.5）。
3. 使用校验和验证更新包完整性。
4. 生产发布前测试回滚场景。
5. 调用 `notifyAppReady()`，避免正常更新包被自动回滚。

## 常见模式

### 应用启动时检查

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### 完成任务后请求评价

```typescript
async function handleTaskComplete() {
  // Call only after the user finishes an ordinary task in your app.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## 故障排查

| 问题 | 解决方式 |
|---|---|
| 更新未应用 | 成功更新后调用 `notifyAppReady()` |
| 重启后回滚 | 上次更新可能导致崩溃；检查错误日志 |
| 下载失败 | 检查网络和服务器响应格式 |
| 签名无效 | 重新生成密钥并签名更新包 |

## 链接

- [完整文档](https://docs.nativeupdate.com/)
- [API 参考](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [示例应用](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [CLI 参考](https://docs.nativeupdate.com/reference/cli/overview/)
- [安全指南](https://docs.nativeupdate.com/concepts/security-model/)
