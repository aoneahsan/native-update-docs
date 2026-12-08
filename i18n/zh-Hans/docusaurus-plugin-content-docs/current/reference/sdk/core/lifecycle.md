---
sidebar_position: 1
title: 核心 — 生命周期
description: native-update 的 initialize、isInitialized、configure、reset 和 cleanup 方法、调用时机及顺序规则。
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update 生命周期, 插件生命周期]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# 核心 — 生命周期

`NativeUpdatePlugin` 的五个方法管理插件本身的生命周期。其他功能区的所有方法都依赖 `initialize()` 已完成。

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| 方法 | 调用时机 |
|---|---|
| [`initialize(config)`](#initialize) | 应用启动时调用一次，先于其他插件方法 |
| [`isInitialized()`](#isinitialized) | 防御性检查、测试或调试页面 |
| [`configure(config)`](#configure) | 另一种首次配置形式；初始化后锁定 |
| [`reset()`](#reset) | 清除已下载包和配置，再允许重新初始化 |
| [`cleanup()`](#cleanup) | 取消活动下载，清理过期包 |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

首次调用会设置存储、验证配置，并在插件准备就绪后完成。后台调度另通过 `enableBackgroundUpdates()` 配置。

**参数：**`PluginInitConfig` 的所有字段见[核心 — 配置](./config.md)。

**可能抛出：**`INVALID_CONFIG`（必填字段缺失或超出范围）、`STORAGE_ERROR`（无法访问应用沙盒）。

**重复调用：**初始化完成后的调用会被忽略，即使参数不同。要修改锁定配置，请先调用 `reset()`，再重新 `initialize()`。

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning 调用位置
应在应用入口（如 `src/main.ts`、`src/main.tsx` 或 `App.vue`）挂载界面**之前**调用 `initialize()`。如果在深层组件中初始化，插件状态会取决于哪个组件先渲染。
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

异步检查，`initialize()` 完成后返回 `true`，适合防御性代码和测试。

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

使用两种受支持的参数形式之一配置并初始化插件。它只在初始化前有效；初始化后，更新服务器和信任设置在本次会话中不可更改，因此会以 `INVALID_CONFIG` 拒绝。

```typescript
// Style A — pass a complete UpdateConfig directly:
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Style B — pass a full PluginInitConfig wrapped in { config: ... }:
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

新代码建议使用 `initialize()`。运行时渠道偏好仍应通过 `setChannel()` 修改。若要更改服务器 URL、API 密钥、公钥、允许的主机或签名策略，应先 `reset()` 再初始化。`setUpdateUrl()` 已弃用，且不执行操作。

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

取消活动下载、删除已下载 OTA 包及缓存版本、移除监听器、恢复默认配置，并将插件标记为未初始化。应用返回二进制文件自带的 Web 包。之后必须重新调用 `initialize()` 才能使用更新方法。

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

取消进行中的下载并清理过期包，但不会重置配置，也不会把插件标记为未初始化。可在测试清理或结束更新会话时调用：

- 测试结束时；
- 应用不再需要活动下载时。

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

若需要清除存储的包，并使用其他信任或服务器设置重新初始化，请用 `reset()`。

---

## 调用顺序

```mermaid
stateDiagram-v2
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: 其他插件调用
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

实际规则：

- `initialize()` 完成前不要调用功能方法，否则会得到 `NOT_CONFIGURED`。
- `initialize()` 可重复调用，也可从多个启动路径调用。
- `configure()` 只在初始化前接受。
- `cleanup()` 保留初始化状态；`reset()` 后需要重新初始化。

---

## 插件管理器（高级导出） {#plugin-manager-power-user-export}

对于自定义测试框架或将 SDK 嵌入其他框架生命周期等高级场景，插件直接导出 `PluginManager`：

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` 暴露上述易用接口包装的底层生命周期钩子。多数应用不需要它；这里仅为完整性列出。

---

<div className="nu-author-card">
生命周期参考已于 <strong>2026-05-11</strong> 对照插件仓库中的 <code>src/definitions.ts</code> 核查，由 Native Update 团队编写。
</div>
