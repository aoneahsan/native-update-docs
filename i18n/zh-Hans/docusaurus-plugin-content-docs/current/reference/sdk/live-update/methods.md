---
sidebar_position: 2
title: Live Update — 方法
description: native-update 的 20 个 Live Update API 方法完整参考，包含 TypeScript 签名、参数、返回值、错误及示例。
keywords: [native-update 方法, Live Update API, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — 方法

本页按用途介绍 Live Update 接口的全部公开方法。方法签名取自插件仓库的 `src/definitions.ts`，与已发布的 `native-update` npm 包保持一致。

所有方法均返回 `Promise<T>`。原生桥接拒绝和 Web 错误的对象结构可能不同，因此读取错误代码前应先检查拒绝值。见[安全性 — 错误代码](../security/error-codes.md)。示例假定已导入：

```typescript
import { NativeUpdate } from 'native-update';
```

---

## 同步与检查

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

检查已配置渠道是否有更新包。在 Android 和 iOS 上，`sync()` 只返回检查结果，不会下载或应用更新包。Web 实现则检查是否有等待启用的 Service Worker 更新。若希望 OTA 流程在各平台上表现一致，请调用 `checkForUpdate()`、`downloadUpdate()`，并在用户预期应用重新加载的时机调用 `applyUpdate()`。

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `options.channel` | `string` | 已配置渠道 | 仅在本次同步时覆盖渠道，不会持久保存。 |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | 已配置的 `updateStrategy` | 为兼容性接受；Android 和 iOS 的 `sync()` 不应用更新包。 |

**返回** [`SyncResult`](./types.md#syncresult)。Android 和 iOS 返回 `UP_TO_DATE`、`UPDATE_AVAILABLE` 或 `ERROR`；不要把 `UPDATE_AVAILABLE` 当作已安装版本。

**通常抛出** `NETWORK_ERROR`、`SERVER_ERROR`、`TIMEOUT_ERROR`。验证失败则通常返回 `status: ERROR` 的 `SyncResult`，而非抛出异常。

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

---

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

只执行检查：向服务器查询已配置渠道的最新更新包并返回元数据，**不会**下载。

**返回** [`LatestVersion`](./types.md#latestversion)，包括 `available`、`version`、`url`、`mandatory`、`notes`、`size`、`checksum`、`signature`、`signatureAlgorithm` 和可选 `delta` 元数据。

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

---

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

`getLatest()` 的便捷包装方法，还会返回设备上的**当前**版本。因此无须额外调用，就能显示清晰的“1.0.3 → 1.0.5”提示。

**返回** [`CheckForUpdateResult`](./types.md#checkforupdateresult)。

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## 下载

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

提供完整控制权的底层下载方法。您提供 URL、版本、校验和及可选签名。插件在完成下载后验证，并以 `READY` 状态保存更新包。使用外部来源（CDN、自定义协议）且希望绕过 `getLatest()` 时适用。

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `options.url` | `string` | 是 | 更新包的 HTTPS URL。 |
| `options.version` | `string` | 是 | 标识更新包的 SemVer 字符串。 |
| `options.checksum` | `string` | 是 | 使用已配置 `checksumAlgorithm` 计算的十六进制摘要。 |
| `options.signature` | `string` | `requireSignature: true` 时 | 对更新包字节计算的 Base64 签名。 |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | 否 | 明确指定算法；不接受其他值。 |
| `options.delta` | `DeltaUpdateInfo` | 否 | 已验证补丁元数据；失败时自动回退到 `options.url`。 |
| `options.maxRetries` | `number` | 否 | 覆盖本次下载的默认重试次数。 |
| `options.timeout` | `number` | 否 | 覆盖默认超时时间，单位为毫秒。 |

**返回**已下载更新包的 [`BundleInfo`](./types.md#bundleinfo)。

**可能抛出** `NETWORK_ERROR`、`DOWNLOAD_ERROR`、`CHECKSUM_ERROR`、`SIGNATURE_ERROR`、`STORAGE_ERROR`、`SIZE_LIMIT_EXCEEDED`、`INSECURE_URL`。

---

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

高层下载方法。不传参数时，向服务器查询并下载已配置渠道上的最新版本。传入参数时，下载指定版本、URL 或校验和对应的更新包。

| 参数 | 类型 | 说明 |
|---|---|---|
| `options.version` | `string` | 要下载的版本，默认最新。 |
| `options.url` | `string` | 覆盖 URL，通常不需要。 |
| `options.checksum` | `string` | 覆盖 `url` 时必填。 |
| `options.signature` | `string` | `requireSignature: true` 时必填。 |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | 本次调用的进度回调，等同于仅针对本次调用监听 `downloadProgress` 事件。 |

**返回** [`BundleInfo`](./types.md#bundleinfo)。

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

---

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

按 `bundleId` 取消正在进行的下载；下载期间可从 `BundleInfo.bundleId` 获取该值。更新包状态变为 `FAILED`，未完成下载的字节会被清理。

---

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

取消所有正在进行的下载。如果应用恢复前台时不希望在按流量计费的网络上继续下载，此方法很有用。

---

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

指定更新包正在下载时返回 `true`。调用开销低，不访问网络。

---

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

返回正在进行的下载数量。可用于“当前下载结束前不再启动新下载”的界面逻辑。

---

## 应用与回滚

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

将已下载并验证的更新包设为应用使用的更新包。

- `applyOn: 'now'` 为默认值，立即切换 WebView，因此用户正在进行的操作会被重新加载。
- `applyOn: 'next-start'` 自 4.4.5 起支持，将更新包暂存。当前应用不受影响；下次冷启动加载更新包，并通过该次启动的 `notifyAppReady()` 确认。连续两次启动未确认会回滚。

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

此流程已在 Android 验证。在 iOS 上，`next-start` 会保持当前应用不变；冷启动时能否恢复更新包仍在设备上验证。

---

### `reload()`

```typescript
reload(): Promise<void>
```

重新加载 WebView。与 `set()` 配合使用（或在 `applyUpdate()` 后调用）可以切换到新更新包。

---

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

执行应用更新的调用。不传参数时，应用最近下载且处于 `READY` 状态的更新包；传入 `bundleId` 时，应用指定更新包。内部会根据当前策略调用 `set()` 和 `reload()`。

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

---

### `reset()`

```typescript
reset(): Promise<void>
```

回滚到随 App Store 或 Play Store 原生安装包发布的资源。可作为应对有问题更新包的紧急操作；生产环境中，通常由新更新包连续未调用 `notifyAppReady()` 自动触发回滚。

---

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**最需要记住的方法。**应用首次完成有意义的渲染后调用，例如路由已解析、启动画面已关闭。它表示“此更新包已成功启动”。连续两次冷启动未确认可能触发回滚到先前已验证的更新包。

调用具有幂等性，可在每次启动时安全调用。

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## 查看

### `current()`

```typescript
current(): Promise<BundleInfo>
```

返回当前激活更新包的 [`BundleInfo`](./types.md#bundleinfo)。随原生安装包发布的初始资源使用 `bundleId: 'default'`，其 `version` 与应用打包的网页版本相同。

---

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

返回设备上保存的所有更新包，包括正在使用、准备应用、正在下载和已失败的更新包。适合清理逻辑或“已下载版本”调试界面。

---

## 配置

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

持久切换 `sync()` 和 `getLatest()` 使用的渠道。常见值有 `production`、`staging`、`beta`。下次 `sync()` 将从新渠道获取信息。

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

---

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

为源码兼容保留、已弃用且不起作用的方法。初始化后更新服务器地址会被锁定，以防遭攻破的 WebView 将下载重定向到其他来源。如需修改 HTTPS `serverUrl`，请调用 `reset()` 后重新 `initialize()`。

---

## 维护

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

对已保存的更新包重新执行验证。若担心更新包在下载后、应用前被修改，尤其是在沙盒限制较弱的越狱或 Root 设备上，可使用此方法检查。

| 参数 | 类型 | 说明 |
|---|---|---|
| `options.bundlePath` | `string` | 要验证的更新包文件系统路径。 |
| `options.checksum` | `string` | 预期校验和。 |
| `options.signature` | `string` | 可选签名。 |
| `options.maxSize` | `number` | 可选大小上限。 |

**返回** [`ValidationResult`](./types.md#validationresult)，按项目列出 `checksumValid`、`signatureValid`、`sizeValid`、`versionValid`。

---

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

删除一个或多个已保存的更新包，释放磁盘空间。

| 参数 | 类型 | 说明 |
|---|---|---|
| `options.bundleId` | `string` | 删除指定更新包。 |
| `options.keepVersions` | `number` | 保留最新 N 个更新包，删除其余更新包。 |
| `options.olderThan` | `number` | 删除早于此 Unix 毫秒时间戳的更新包。 |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## 常见错误代码

以下是调用 Live Update 方法时最可能遇到的 `UpdateErrorCode`。完整列表见[枚举](./enums.md#updateerrorcode)。

| 代码 | 发生条件 | 处理方式 |
|---|---|---|
| `NETWORK_ERROR` | 无法连接 `serverUrl`、没有网络或遇到强制门户 | 使用退避策略重试；暂时无法检查更新时不阻断应用。 |
| `SERVER_ERROR` | 更新服务器返回 5xx | 重试；持续失败时发出告警。 |
| `TIMEOUT_ERROR` | 下载超时 | 检查服务器和网络时延；确有大型更新包需要时，提高 `DownloadOptions.timeout`。 |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | 校验和不匹配 | 通过 CLI 重新签名并上传；向监控系统报告。 |
| `SIGNATURE_ERROR` | 公钥无法验证签名 | 确认[配置](./config.md)中的公钥与 `bundle sign` 使用的私钥匹配。 |
| `INSECURE_URL` | 更新包或补丁使用 HTTP 而非 HTTPS URL | 使用 HTTPS；iOS 也会阻止 HTTP。 |
| `SIZE_LIMIT_EXCEEDED` | 更新包超过 `maxBundleSize` 或平台上限 | 缩小更新包；存在更小的已验证差量包时，v5 会自动使用。 |
| `STORAGE_ERROR` | 文件系统写入失败，如磁盘已满或权限问题 | 调用 `delete()` 释放空间，并提示用户存储空间不足。 |

---

<div className="nu-author-card">
本方法参考由 Native Update 团队编写。所有签名均依据插件仓库截至 <strong>2026-05-10</strong> 的 <code>src/definitions.ts</code> 核对。
</div>
