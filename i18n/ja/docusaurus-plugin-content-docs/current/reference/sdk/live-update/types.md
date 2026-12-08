---
sidebar_position: 3
title: Live Update — 型
description: BundleInfo、SyncOptions、SyncResult、DownloadOptions、LatestVersion、CheckForUpdateResult、ValidationResult など、Live Update API の TypeScript 型。
keywords: [native-update 型, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — 型

Live Update メソッドで使う TypeScript のインターフェイスをまとめます。各表にフィールド、型、必須かどうか、意味を示します。例は実際にあり得る形です。

すべての型はパッケージのルートから公開されます。

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

[`sync()`](./methods.md#syncoptions) の任意の引数です。`channel` は今回の確認に使うチャンネルを選びます。`updateMode` は互換性のために受け付けますが、Android / iOS の `sync()` にバンドルをインストールさせるものではありません。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `channel` | `string` | いいえ | 今回の確認だけ設定済みチャンネルを上書きします。 |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | いいえ | 今回だけ `updateStrategy` を上書きします。 |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

[`sync()`](./methods.md#syncoptions) の戻り値です。主に `status` を確認します。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | はい | `UP_TO_DATE`、`UPDATE_AVAILABLE`、`UPDATE_INSTALLED`、`ERROR` のいずれか。 |
| `version` | `string` | いいえ | 該当する場合の新しいバンドルの版。 |
| `description` | `string` | いいえ | サーバーからのリリースノート。 |
| `mandatory` | `boolean` | いいえ | サーバーが必須更新として指定した場合は `true`。 |
| `error` | `UpdateError` | いいえ | `status === ERROR` のときのエラー。 |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

[`download()`](./methods.md#downloadoptions) に必要な引数です。取得するバンドルを指定できます。CI や外部 CDN を使うフローなどで役立ちます。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `url` | `string` | はい | バンドルの HTTPS URL。HTTP は拒否されます。 |
| `version` | `string` | はい | バンドルのセマンティックバージョン。 |
| `checksum` | `string` | はい | 設定した `checksumAlgorithm` による 16 進数のハッシュ。 |
| `signature` | `string` | `requireSignature: true` の場合 | バンドルのバイト列に対する Base64 署名。 |
| `maxRetries` | `number` | いいえ | 今回の再試行回数を上書きします。 |
| `timeout` | `number` | いいえ | 今回のタイムアウト（ミリ秒）を上書きします。 |

---

## `DownloadUpdateOptions`

[`downloadUpdate()`](./methods.md#downloadupdateoptions) の任意の引数です。省略すると、設定済みチャンネルの最新バージョンを取得します。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `version` | `string` | いいえ | 取得する特定の版。 |
| `url` | `string` | いいえ | サーバーが返した URL の上書き。 |
| `checksum` | `string` | 条件付き | `url` を上書きする場合に必要です。 |
| `signature` | `string` | 条件付き | `url` を上書きし、`requireSignature: true` の場合に必要です。 |
| `onProgress` | `(event: DownloadProgressEvent) => void` | いいえ | 今回の進捗コールバック。`downloadProgress` イベントと同じ形です。 |

---

## `BundleInfo`

バンドルを表す標準的なオブジェクトです。`download()`、`downloadUpdate()`、`current()`、`list()` が返し、`set()` にも渡します。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `bundleId` | `string` | はい | バンドルの安定した識別子。バイナリに同梱された元のバンドルは `'default'`。 |
| `version` | `string` | はい | セマンティックバージョン。 |
| `path` | `string` | はい | 端末上の展開済みディレクトリへのパス。 |
| `downloadTime` | `number` | はい | ダウンロード完了時刻（Unix ミリ秒）。 |
| `size` | `number` | はい | バンドルのバイト数。 |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | はい | `PENDING`、`DOWNLOADING`、`READY`、`ACTIVE`、`FAILED`。 |
| `checksum` | `string` | はい | 保存済みバンドルの検証済みチェックサム。 |
| `signature` | `string` | いいえ | 署名されている場合の署名。 |
| `verified` | `boolean` | はい | チェックサムと、必要なら署名の検証に通った場合は `true`。 |
| `metadata` | `Record<string, unknown>` | いいえ | バックエンドが付ける任意のタグ。リリースノート、作成者、ビルド番号など。 |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

[`delete()`](./methods.md#deleteoptions) の引数です。少なくとも一つのフィールドを指定してください。空のオブジェクトでは何も起きません。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `bundleId` | `string` | いいえ | 指定したバンドルを削除します。 |
| `keepVersions` | `number` | いいえ | 新しい N 個を残してほかを削除します。 |
| `olderThan` | `number` | いいえ | `downloadTime` が指定した Unix ミリ秒より古いものを削除します。 |

---

## `LatestVersion`

[`getLatest()`](./methods.md#getlatest) の戻り値です。`available` 以外は更新がある場合だけ値が入ります。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `available` | `boolean` | はい | チャンネルにより新しい版がある場合は `true`。 |
| `version` | `string` | いいえ | 最新のセマンティックバージョン。 |
| `url` | `string` | いいえ | バンドルのダウンロード URL。 |
| `mandatory` | `boolean` | いいえ | サーバーが必須と指定した場合は `true`。 |
| `notes` | `string` | いいえ | バックエンドからのリリースノート。 |
| `size` | `number` | いいえ | バンドルのバイト数。 |
| `checksum` | `string` | いいえ | 次の `downloadUpdate` で使うチェックサム。 |
| `signature` | `string` | いいえ | バンドルに対する RSA-SHA256 署名。 |
| `signatureAlgorithm` | `'RSA-SHA256'` | いいえ | 通信上の署名アルゴリズム。 |
| `delta` | `DeltaUpdateInfo` | いいえ | 現在のバンドルに適用できる差分がある場合のパッチ情報。 |
| `held` | `boolean` | いいえ | 4.2.0 以降。開発者アカウントが猶予期間後にプラン上限を超え、ホスト型サービスが新しいリリースの配信を停止している場合は `true`。`available` は `false` のままです。 |
| `heldMessage` | `string` | いいえ | 4.2.0 以降。`held` とともに届く理由。利用者に表示できます。 |

---

## `CheckForUpdateResult`

[`checkForUpdate()`](./methods.md#checkforupdate) の戻り値です。`currentVersion` も含むため、追加の呼び出しなしで「現在 → 最新」を表示できます。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `available` | `boolean` | はい | サーバーに新しい版がある場合は `true`。 |
| `latestVersion` | `string` | いいえ | サーバーからのセマンティックバージョン。 |
| `currentVersion` | `string` | はい | 端末で現在有効な版。 |
| `url` | `string` | いいえ | バンドルの URL。 |
| `mandatory` | `boolean` | いいえ | サーバーが必須と指定したか。 |
| `notes` | `string` | いいえ | リリースノート。 |
| `size` | `number` | いいえ | バイト数。 |
| `checksum` | `string` | いいえ | 期待するチェックサム。 |
| `signature` | `string` | いいえ | 署名されている場合の署名。 |
| `signatureAlgorithm` | `'RSA-SHA256'` | いいえ | 通信上の署名アルゴリズム。 |
| `delta` | `DeltaUpdateInfo` | いいえ | 元の版、URL、サイズ、チェックサムを含むパッチ情報。 |
| `held` | `boolean` | いいえ | 4.2.0 以降。新しいリリース（`latestVersion`）はあるが、開発者アカウントの請求に関する保留で配信が停止している場合。ダウンロードは行いません。 |
| `heldMessage` | `string` | いいえ | 4.2.0 以降。保留の理由。 |

### `DeltaUpdateInfo`

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | はい | パッチ形式の識別子。 |
| `fromVersion` | `string` | はい | パッチの適用元となる有効なバンドルの版。 |
| `patchUrl` | `string` | はい | 有効期限の短い署名付き HTTPS パッチ URL。 |
| `patchSize` | `number` | はい | パッチのバイト数。 |
| `patchChecksum` | `string` | はい | パッチファイルの SHA-256 チェックサム。 |
| `targetChecksum` | `string` | はい | 再構築した ZIP が一致すべき SHA-256 チェックサム。 |

---

## `ValidateOptions`

[`validateUpdate()`](./methods.md#validateupdateoptions) の引数です。ダウンロード後、適用前に保存済みバンドルを再検証できます。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `bundlePath` | `string` | はい | バンドルへのパス。通常は `BundleInfo.path`。 |
| `checksum` | `string` | はい | 期待するチェックサム。 |
| `signature` | `string` | いいえ | `requireSignature: true` の場合の署名。 |
| `maxSize` | `number` | いいえ | 保存済みバンドルがこのバイト数を超えたら拒否します。 |

---

## `ValidationResult`

[`validateUpdate()`](./methods.md#validateupdateoptions) の戻り値です。`details` を使い、チェックサムは通ったが署名が失敗した、といった部分的な失敗を区別できます。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `isValid` | `boolean` | はい | 要求したすべての検証に通った場合だけ `true`。 |
| `error` | `string` | いいえ | `isValid` が `false` の場合の説明。 |
| `details.checksumValid` | `boolean` | いいえ | チェックサムの結果。 |
| `details.signatureValid` | `boolean` | いいえ | 署名の結果。 |
| `details.sizeValid` | `boolean` | いいえ | サイズの結果。 |
| `details.versionValid` | `boolean` | いいえ | バージョンの結果。 |

---

<div className="nu-author-card">
この型定義はプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-10</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
