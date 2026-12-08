---
sidebar_position: 2
title: コア — 設定（PluginInitConfig）
description: アプリ起動時の NativeUpdate.initialize() に渡す PluginInitConfig の全フィールドと、サーバー、セキュリティ、更新、レビューの設定を説明します。
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update 設定, Capacitor OTA, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# コア — 設定（`PluginInitConfig`）

`PluginInitConfig` は [`NativeUpdate.initialize()`](./lifecycle.md#initialize) に渡すフラットな設定オブジェクトです。サーバー接続、セキュリティ、Live Update、アプリ更新、レビューの代替経路を設定します。TypeScript 上のフィールドは任意ですが、ホスト型更新を動かすには `appId`、`serverUrl`、`apiKey`、署名用 `publicKey` が必要です。

```typescript
import type { PluginInitConfig } from 'native-update';
```

機能別の `LiveUpdateConfig`、`AppUpdateConfig`、`AppReviewConfig`、`BackgroundUpdateConfig`、`SecurityConfig` はそれぞれのリファレンスを参照してください。`initialize()` はフラットなフィールドを受け取り、`configure()` は初期化前に別形式の `UpdateConfig` を変換できます。

Android 版 5.0.1 以降は、`capacitor.config.ts` の `plugins.NativeUpdate` も読み込みます。ネイティブ設定が必要項目を満たしていれば、JavaScript の実行前にプラグインを初期化します。その後の `initialize()` は、指定したフィールドだけを上書きします。この設定はアプリに組み込まれるため、アプリ API キーは Android のパッケージ名と署名証明書に制限してください。Web 版は `initialize()` に渡した値を使います。

---

## サーバーと接続

### `appId`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | **はい** | — |

Native Update サーバーが発行するアプリの UUID です。`capacitor.config.ts` のネイティブアプリ ID とは異なり、端末が取得できるバンドルを限定します。

### `serverUrl`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | 本番環境では必要 | — |

更新サーバーの HTTPS オリジンです。平文 HTTP は起動時に拒否されます。

### `baseUrl`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | いいえ | `serverUrl` を使用 |

更新サーバー URL の従来の別名です。現行 SDK では `serverUrl` を使ってください。バンドルのダウンロード URL は更新応答から受け取り、`allowedHosts` を設定していれば照合されます。

### `apiKey`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | ホスト型サービス、またはキーを要求する自前のサーバーで必要 | — |

Native Update ダッシュボード、または自前のサーバーが発行するアプリに紐付いた API キーです。バックエンドへのリクエストでは `X-API-Key` ヘッダーで送ります。

:::warning 別途保存されません
プラグインは API キーを自身の設定領域に保存しません。Web 版では起動のたびに渡すか、Android 版では Capacitor の設定に含めてください。クライアント用の認証情報として扱い、ダッシュボードで利用先を制限してください。
:::

### `allowedHosts`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string[]` | いいえ | `[]`（すべての HTTPS ホスト） |

バンドルと差分パッチのダウンロードを許すホスト名のリストです。空でなければ各 URL を照合し、一致しない場合は `INSECURE_URL` を返します。初期化後にサーバー設定は固定され、`setUpdateUrl()` は非推奨で何もしません。

---

## Live Update の動作

これらは `initialize()` に渡すフラットなフィールドです。別形式の [`LiveUpdateConfig`](../live-update/config.md) は、初期化前に `configure({ liveUpdate: ... })` から渡せます。

### `channel`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | いいえ | `'production'`（サーバー側の慣例） |

端末が追跡するリリースチャンネルです。

### `autoCheck`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

互換性のためのフラグです。ネイティブの `sync()` は定期的な確認を予約しません。起動時や復帰時に結果が必要なら、アプリから `checkForUpdate()` を呼んでください。

### `autoUpdate`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

従来の設定との互換性のために残っています。Android と iOS の `sync()` は確認結果を返すだけで、ダウンロードしません。プラットフォーム共通のインストール処理には `downloadUpdate()` と `applyUpdate()` を使います。

### `updateStrategy`

| 型 | 必須 | 既定値 |
|---|---|---|
| `UpdateStrategy` | いいえ | `'background'` |

互換性のための設定です。ネイティブの `sync()` は更新の有無だけを確認します。ダウンロードと選択したバンドルの適用はアプリが明示的に行います。

### `requireSignature`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

署名付き更新が既定です。無効にするには `allowUnsignedDevelopmentUpdates: true` も必要ですが、ネイティブのリリースビルドはその開発用の抜け道を無視します。[`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature)も参照してください。

### `checksumAlgorithm`

| 型 | 必須 | 既定値 |
|---|---|---|
| `ChecksumAlgorithm` | いいえ | `'SHA-256'` |

詳細は [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm) を参照してください。

### `publicKey`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string`（PEM） | `requireSignature: true` の場合 | — |

バンドル署名の検証に使う公開鍵です。

### `checkInterval`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（**ミリ秒**） | いいえ | `86400000`（共有設定では 24 時間） |

:::warning 確認のスケジュール
`PluginInitConfig.checkInterval` と `LiveUpdateConfig.checkInterval` は共有設定ではミリ秒単位です。どちらもネイティブの Live Update 確認を予約しません。`BackgroundUpdateConfig.checkInterval` は別のスケジューラー設定です。フォアグラウンドで確実に確認するには、起動時や復帰時に `checkForUpdate()` を呼びます。
:::

---

## ダウンロードの調整

### `maxBundleSize`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（バイト） | いいえ | `100 * 1024 * 1024`（100 MB） |

バンドルサイズの上限です。超えると `SIZE_LIMIT_EXCEEDED` を返します。

### `maxUncompressedBundleSize`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（バイト） | いいえ | `500 * 1024 * 1024`（500 MB） |

ZIP 展開後の合計サイズを制限し、zip bomb による膨張を防ぎます。

### `enableDeltaUpdates`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

検証済み `NUDELTA/1` パッチを受け付けます。適用できなければ署名済みの完全バンドルへ戻ります。

### `downloadTimeout`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | いいえ | `30_000`（30 秒） |

個々のダウンロードリクエストのタイムアウトです。

### `retryAttempts`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number` | いいえ | `3` |

ダウンロードに失敗した場合の再試行回数です。

### `retryDelay`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | いいえ | `1_000`（1 秒） |

再試行までの待ち時間です。

### `cacheExpiration`

| 型 | 必須 | 既定値 |
|---|---|---|
| `number`（ミリ秒） | いいえ | `86_400_000`（24 時間） |

ダウンロード済みで未適用のバンドルを端末に保持する期間です。期限後に整理の対象になります。

---

## セキュリティと検証

### `enableSignatureValidation`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `true` |

署名検証全体のスイッチです。現在は上記の `requireSignature` の使用を推奨します。このフィールドは互換性のために残っています。

### `security`

| 型 | 必須 | 既定値 |
|---|---|---|
| [`SecurityConfig`](../security/overview.md) | いいえ | `{ enforceHttps: true, validateInputs: true }` |

入れ子のセキュリティ設定です。[セキュリティ概要](../security/overview.md)を参照してください。

---

## ファイルシステムと Preferences の注入

### `filesystem`

| 型 | 必須 | 既定値 |
|---|---|---|
| `@capacitor/filesystem` の `typeof Filesystem` | いいえ | 必要時に自動で読み込み |

プラグインが使用するファイルシステムの実装を指定します。モックを使うテストなどで役立ちます。通常のアプリでは省略します。

### `preferences`

| 型 | 必須 | 既定値 |
|---|---|---|
| `@capacitor/preferences` の `typeof Preferences` | いいえ | 必要時に自動で読み込み |

`filesystem` と同様に、プラグインの状態を保存する Preferences の実装を指定します。

---

## ネイティブのアプリ更新とレビュー

### `appStoreId`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | iOS のアプリ更新・レビューで必要 | — |

iOS バイナリの数値の App Store ID です。[`AppUpdateConfig.appStoreId`](../app-update/config.md)を参照してください。

### `packageName`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | Android のアプリ更新・レビューで必要 | なし。Android のパッケージ名を指定 |

Java 形式のパッケージ名です。[`AppUpdateConfig.packageName`](../app-update/config.md)を参照してください。

### `webReviewUrl`

| 型 | 必須 | 既定値 |
|---|---|---|
| `string` | 複数プラットフォーム向けには推奨 | — |

ネイティブのレビュー API がない場合の代替 URL です。[`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl)を参照してください。

---

## ログ

### `enableLogging`

| 型 | 必須 | 既定値 |
|---|---|---|
| `boolean` | いいえ | `false` |

`true` にすると SDK は設定したロガーへ構造化されたデバッグログを出します。セキュリティ関連のイベントには `SecurityConfig.logSecurityEvents` も設定します。

```typescript
enableLogging: import.meta.env.DEV
```

---

## 本番環境向けの設定例

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
この設定リファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-12-03</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
