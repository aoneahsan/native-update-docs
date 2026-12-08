---
sidebar_position: 4
title: Live Update — 列挙型
description: native-updateのLive Update APIで使うUpdateStrategy、UpdateMode、ChecksumAlgorithm、SyncStatus、BundleStatus、およびUpdateErrorCodeの関連値。
keywords: [native-update列挙型, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — 列挙型

Live Update APIで使う列挙型と、それぞれの実際に送信・保存される文字列を示します。列挙型はTypeScriptのコンパイル後も値として残り、実行時にインポートできます。

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

設定の型にはこれらの値が残っていますが、AndroidとiOSの`sync()`は更新の有無だけを確認します。値を指定しても、ネイティブのバンドルが自動でダウンロード・適用されるわけではありません。明示的にダウンロードした後、`applyUpdate()`か`set({ ...bundle, applyOn: 'next-start' })`で適用時期を選んでください。

| メンバー | 実際の値 | 動作 |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | 設定値として受け付けますが、ネイティブの`sync()`によるインストールは行いません。 |
| `BACKGROUND` | `'background'` | 設定値として受け付けますが、これだけで復帰時にネイティブバンドルを適用しません。 |
| `MANUAL` | `'manual'` | 設定値として受け付けます。ネイティブアプリでは明示的なダウンロード・適用が必要です。 |

---

## `UpdateMode`

互換性のため[`SyncOptions.updateMode`](./types.md#syncoptions)で使われます。AndroidとiOSの`sync()`は、どの値でもバンドルを適用しません。

| メンバー | 実際の値 | 動作 |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | ネイティブの`sync()`では適用されません。ダウンロード後に`applyUpdate()`を呼びます。 |
| `ON_NEXT_RESTART` | `'on_next_restart'` | ネイティブの`sync()`では準備されません。`set({ ...bundle, applyOn: 'next-start' })`を呼びます。 |
| `ON_NEXT_RESUME` | `'on_next_resume'` | ネイティブでの適用を予約しません。必要ならアプリ側で復帰イベントを処理します。 |

---

## `ChecksumAlgorithm`

バンドルの整合性を検証するハッシュアルゴリズムです。[`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm)で設定し、バンドルのメタデータと一致させます。署名は別の検証で、生のZIPバイト列に対するRSA-SHA256です。

| メンバー | 実際の値 | 説明 |
|---|---|---|
| `SHA256` | `'SHA-256'` | 既定値。約32バイトのハッシュで、どのデバイスでも高速です。偶発的な破損や多くの悪意ある改ざんを検出するには十分です。 |
| `SHA512` | `'SHA-512'` | 約64バイトのハッシュ。古いデバイスでは検証がわずかに遅くなります。全体でSHA-512を使うセキュリティ方針がある場合に選びます。 |

---

## `SyncStatus`

[`SyncResult.status`](./types.md#syncresult)に返されます。`sync()`の処理でこの値に応じて分岐してください。

| メンバー | 実際の値 | 意味 |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | 対象チャネルに新しいバンドルがないとサーバーが返しました。 |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | 更新があります。AndroidとiOSの`sync()`は、ダウンロードせずにこの値を返します。 |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | 対応するプラットフォームの処理で新しいバンドルをダウンロード・適用しました。AndroidとiOSの`sync()`はこの値を返しません。 |
| `ERROR` | `'ERROR'` | 確認が失敗しました。`result.error`に型付きの`UpdateError`が入ります。 |

---

## `BundleStatus`

デバイス上のバンドルのライフサイクル状態です。[`BundleInfo.status`](./types.md#bundleinfo)で読み取れ、[`updateStateChanged`](./events.md#updatestatechanged)イベントにも含まれます。

| メンバー | 実際の値 | 意味 |
|---|---|---|
| `PENDING` | `'PENDING'` | サーバーから情報を受け取りましたが、ダウンロードは始まっていません。 |
| `DOWNLOADING` | `'DOWNLOADING'` | バイト列を取得中です。 |
| `READY` | `'READY'` | ダウンロードと検証が完了しました。いつ適用するかはアプリが決めます。 |
| `ACTIVE` | `'ACTIVE'` | WebViewが現在このバンドルを実行しています。同時に`ACTIVE`になるバンドルは一つだけです。 |
| `FAILED` | `'FAILED'` | 検証失敗、ダウンロードの取り消し、またはロールバックが起きました。 |

---

## `UpdateErrorCode`（Live Update関連） {#updateerrorcode}

`UpdateErrorCode`はプラグイン全体で共通です。Live Updateでよく出会うコードを示します。全一覧は[エラーコードのリファレンス](../security/error-codes.md)にあります。

### ネットワーク

| コード | 実際の値 | 起きるとき |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNSの失敗、インターネット接続なし、キャプティブポータル。 |
| `SERVER_ERROR` | `'SERVER_ERROR'` | サーバーが5xxを返した。 |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | 既定のタイムアウトを超えた。[`DownloadOptions.timeout`](./types.md#downloadoptions)で調整できます。 |

### ダウンロード

| コード | 実際の値 | 起きるとき |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | TLSや途中での切断など、一般的なダウンロード失敗。 |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | 空き容量不足や権限の問題でアプリの保存領域へ書き込めない。 |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | バンドルが`maxBundleSize`またはプラットフォームの上限を超えた。 |

### セキュリティ

| コード | 実際の値 | 起きるとき |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | 一般的な検証失敗。次の二つを含む上位の分類です。 |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | 計算したチェックサムが想定値と合わない。 |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | 生のZIPバイト列に対するRSA-SHA256署名を公開鍵で検証できなかった。 |
| `INSECURE_URL` | `'INSECURE_URL'` | ダウンロードメソッドへHTTP（HTTPSではない）URLを渡した。 |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS証明書のピンニングまたは証明書チェーンの検証が失敗した。 |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP内の項目がインストール先の外を指した（例：`../../etc/passwd`）。 |

### インストール

| コード | 実際の値 | 起きるとき |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | バンドルを所定の場所へ書き込めない。 |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | 以前のバンドルへのロールバックが失敗した。まれですが、復旧には通常アプリの再インストールが必要です。 |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | バンドルに記録されたバージョンと、サーバーが返したバージョンが違う。 |

### 設定

| コード | 実際の値 | 起きるとき |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | [`LiveUpdateConfig`](./config.md)の必須項目がない。 |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()`が完了する前にメソッドを呼んだ。 |

---

<div className="nu-author-card">
列挙型の値は<strong>2026-05-10</strong>時点でプラグインリポジトリの<code>src/definitions.ts</code>と照合済みです。Native Updateチームが文書化しています。
</div>
