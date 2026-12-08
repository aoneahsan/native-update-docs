---
sidebar_position: 6
title: Live Update — 設定
description: LiveUpdateConfig の全フィールド。初期化時の更新の動作、既定値、型、本番向け設定を説明します。
keywords: [LiveUpdateConfig, native-update 設定, チャンネル, 公開鍵, Live Update]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — 設定

`LiveUpdateConfig` は、初期化前に `NativeUpdate.configure({ liveUpdate: ... })` に渡せる `UpdateConfig` の一部です。`NativeUpdate.initialize()` は代わりにフラットな `PluginInitConfig` フィールドを受け取ります。ホスト型の本番更新には、アプリ ID、HTTPS サーバー URL、アプリ API キー、署名用公開鍵が必要です。

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## 型の全体

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## フィールド

### `appId`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | **はい** | — |

Native Update サーバーが発行するアプリの UUID です。`capacitor.config.ts` のネイティブアプリ ID とは異なり、端末に提供するバンドルを絞ります。

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

### `serverUrl`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | **Live Update の使用時は必要** | — |

更新サーバーの HTTPS URL です。**平文 HTTP は起動時に拒否**されるため、開発中も HTTPS を使ってください。末尾の `/` は任意です。プラグインが `/v1/updates/check` を追加するため、ホスト型バックエンドでは次を指定します。

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

### `apiKey`

| 型 | 必須 | 導入版 | 既定値 |
|---|---|---|---|
| `string` | **ホスト型バックエンドでは必要** | v3.1.3 | — |

アプリ API キーです。Web とネイティブの更新確認で `X-API-Key` ヘッダーとして送ります。ダッシュボードの **Apps → 対象アプリ → API Keys** で作成、コピー、更新、削除できます。一つのアプリで有効にできるキーは最大 3 個で、管理操作にはレート制限があります。古い版ではフラットな `initialize({ apiKey })` でのみ指定できました。

```typescript
apiKey: 'nu_app_…'
```

### `channel`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | いいえ | `'production'`（サーバー側の慣例） |

端末が追跡するリリースチャンネルです。`production`、`staging`、`beta`、`dev` などを使えます。SDK は値の一覧を固定しません。実行中の変更には [`setChannel()`](./methods.md#setchannel) を使います。

### `autoUpdate`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

互換性のために残るフィールドです。Android と iOS の `sync()` は値にかかわらず更新の有無だけを確認します。インストールするには [`checkForUpdate()`](./methods.md#checkforupdate)、[`downloadUpdate()`](./methods.md#downloadupdateoptions)、[`applyUpdate()`](./methods.md#applyupdatebundleid) を順に呼びます。`false` のままにし、ダウンロードのタイミングをアプリで決めてください。

### `updateStrategy`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`UpdateStrategy`](./enums.md#updatestrategy) | いいえ | `'background'` |

互換性のために残る設定です。現在のネイティブ `sync()` はこの値に従って適用せず、更新の有無を確認するだけです。フォアグラウンドでダウンロードと `applyUpdate()` のタイミングを決めてください。

### `publicKey`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string`（PEM） | `requireSignature: true` の場合 | — |

RSA 公開鍵です。`npx native-update keys generate` で 2048 または 4096 ビットの鍵ペアを作れます。**公開鍵**をアプリ設定に含め、**秘密鍵**は CI または署名サーバーで保管してバイナリに含めないでください。

### `requireSignature`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

すべてのバンドルに `publicKey` で検証できる RSA-SHA256 署名を要求します。無効化には `allowUnsignedDevelopmentUpdates: true` も必要です。ネイティブのリリースビルドはその開発用設定を無視し、署名を要求し続けます。

### `checksumAlgorithm`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) | いいえ | `'SHA-256'` |

バンドルの完全性を確認するアルゴリズムです。バンドルのメタデータにあるチェックサムと一致させてください。生のZIPバイト列に対するRSA-SHA256署名は別の検証です。

### `checkInterval`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | いいえ | 共有設定では `86400000`（24 時間） |

互換性のためのミリ秒単位の設定です。Android / iOS の Live Update のダウンロードを予約するものではありません。フォアグラウンドで確認するには起動時や復帰時に `checkForUpdate()` を呼びます。別の[バックグラウンド更新 API](/reference/sdk/background-update/overview)には独自のスケジューラーがあります。

### `allowEmulator`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

`false` ではエミュレーターやシミュレーターの同期呼び出しが `PLATFORM_NOT_SUPPORTED` で失敗します。QA や CI で使う場合に `true` にします。本番ビルドでは `false` にしてください。

### `mandatoryInstallMode`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`InstallMode`](./enums.md#updatemode) | いいえ | `'immediate'` |

互換性のための設定です。現在のネイティブ `sync()` は必須更新でも強制リロードや適用をしません。アプリ側で必須更新の画面と処理を用意し、ダウンロード済みバンドルを明示的に適用します。

### `optionalInstallMode`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`InstallMode`](./enums.md#updatemode) | いいえ | `'on_next_restart'` |

互換性のための設定です。現在のネイティブ `sync()` は任意の更新をステージングも適用もしません。アプリ側でタイミングを決めます。

### `maxBundleSize`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（バイト） | いいえ | 100 MB |

ダウンロードサイズの上限です。超えるバンドルはインストール前に拒否されます。

### `maxUncompressedBundleSize`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（バイト） | いいえ | 500 MB |

ZIP 展開後の合計サイズを制限します。`maxBundleSize` とは独立しており、高圧縮の zip bomb からネイティブのインストーラーを守ります。

### `enableDeltaUpdates`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

バックエンドが現在のバンドル向けに案内した場合、検証済みの `NUDELTA/1` パッチを使います。不一致やパッチの失敗時は、署名済みの完全な ZIP に自動で切り替えます。

### `allowUnsignedDevelopmentUpdates`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | `requireSignature: false` の場合 | `false` |

開発中だけの明示的な設定です。ネイティブのリリースビルドでは無視されます。本番設定で有効にしないでください。

### `allowedHosts`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string[]` | いいえ | `[]`（すべての HTTPS ホスト） |

バンドルとパッチのダウンロードを許すホスト名です。空でなければ、リストにないホストの URL は `INSECURE_URL` で拒否されます。`setUpdateUrl()` は非推奨で何もしません。固定された設定を変えるには `reset()` の後に再初期化します。

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## 本番環境向けの設定例

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## 開発環境向けの設定例

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning 開発専用
署名なしモードは明示的なデバッグ用であり、ネイティブのリリースビルドでは無視されます。開発中でも Live Update URL には HTTPS が必要です。信頼できるローカル TLS エンドポイントまたはトンネルを使ってください。
:::

---

<div className="nu-author-card">
この設定リファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-08-05</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
