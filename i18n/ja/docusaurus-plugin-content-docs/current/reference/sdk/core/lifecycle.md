---
sidebar_position: 1
title: コア — ライフサイクル
description: native-update の initialize、isInitialized、configure、reset、cleanup の役割、呼び出すタイミング、順序の規則を説明します。
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update ライフサイクル, プラグイン]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# コア — ライフサイクル

`NativeUpdatePlugin` の五つのメソッドがプラグインのライフサイクルを管理します。ほかの機能のメソッドは、`initialize()` が完了してから使います。

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| メソッド | 呼び出すタイミング |
|---|---|
| [`initialize(config)`](#initialize) | アプリ起動時に一度、ほかのプラグイン呼び出しより前 |
| [`isInitialized()`](#isinitialized) | 防御的な確認、テスト、デバッグ画面 |
| [`configure(config)`](#configure) | 初回設定の別形式。初期化後は使えません |
| [`reset()`](#reset) | ダウンロード済みバンドルと設定を消し、再初期化を可能にする |
| [`cleanup()`](#cleanup) | 実行中のダウンロードを中止し、期限切れのバンドルを整理する |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

最初に呼ぶメソッドです。ストレージを準備し、設定を検証し、設定でバックグラウンド更新が有効なら OS のタスク識別子を登録します。プラグインが利用可能になると Promise が完了します。

**引数** — `PluginInitConfig` の各フィールドは[コア — 設定](./config.md)を参照してください。

**エラー** — 必須フィールドの欠落や範囲外の値は `INVALID_CONFIG`、アプリの保存領域にアクセスできない場合は `STORAGE_ERROR`。

**冪等性** — 初期化後の呼び出しは、渡す値が異なっていても無視されます。固定された設定を変えるには、`reset()` の後に `initialize()` を呼び直してください。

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

:::warning 呼び出す場所
`initialize()` は UI をマウントする**前**に、アプリのエントリーファイル（`src/main.ts`、`src/main.tsx`、`App.vue` など）から呼んでください。深い階層のコンポーネントから呼ぶと、どのコンポーネントが先に描画されたかによってプラグインの状態が左右されます。
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

非同期の確認です。`initialize()` の完了後に `true` を返します。防御的なコードやテストで使えます。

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

受け付ける二つの引数形式のいずれかで設定し、初期化します。初期化**前**だけ有効です。初期化後は、更新サーバーと信頼設定がそのセッション中は固定されるため、`INVALID_CONFIG` で拒否されます。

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

新しいコードでは `initialize()` を推奨します。実行中にチャンネルの希望設定を変えるには `setChannel()` を使います。サーバー URL、API キー、公開鍵、許可ホスト、署名ポリシーを変える場合は `reset()` の後に再初期化してください。`setUpdateUrl()` は非推奨で、何もしません。

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

実行中のダウンロードを中止し、取得済み OTA バンドルとキャッシュ済みの版を削除し、リスナーと設定を初期状態に戻します。プラグインは未初期化になり、アプリはバイナリに同梱された元の Web バンドルへ戻ります。更新メソッドを再び使う前に `initialize()` を呼んでください。

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

進行中のダウンロードを中止し、期限切れのバンドルを整理します。設定はリセットされず、プラグインも未初期化にはなりません。テストの後片付けや更新セッションを終えるときに使えます。

- テストの後片付けをするとき。
- アプリが進行中のダウンロードを必要としなくなったとき。

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

保存済みバンドルを消し、別のサーバーや信頼設定で初期化し直す場合は `reset()` を使ってください。

---

## 呼び出し順序

```mermaid
stateDiagram-v2
    state "未初期化" as Uninitialised
    state "初期化済み" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: プラグインのほかの呼び出し
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

実務上の規則は次のとおりです。

- `initialize()` の完了前に機能メソッドを呼ばないでください。`NOT_CONFIGURED` が返ります。
- `initialize()` は冪等で、複数の起動経路から呼んでも問題ありません。
- `configure()` が受け付けられるのは初期化前だけです。
- `cleanup()` は初期化状態を維持します。`reset()` の後は再初期化が必要です。

---

## プラグインマネージャー（高度な利用向け） {#plugin-manager-power-user-export}

独自のテストハーネスや、別のフレームワークのライフサイクルに SDK を組み込む場合に備えて、`PluginManager` も公開されています。

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` には、上の API が包んでいる低レベルのライフサイクルフックがあります。通常のアプリで直接使う必要はありません。

---

<div className="nu-author-card">
このライフサイクルリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-11</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
