---
sidebar_position: 2
title: Live Update — メソッド
description: native-update の Live Update API の公開メソッド。シグネチャ、引数、戻り値、エラー、使用例を説明します。
keywords: [native-update メソッド, Live Update API, native-update sync, download, applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — メソッド

Live Update インターフェイスの公開メソッドを用途別にまとめます。シグネチャはプラグインリポジトリの `src/definitions.ts` に従い、公開済みの `native-update` npm パッケージと合わせます。

すべてのメソッドは `Promise<T>` を返します。エラーコードは[列挙型](./enums.md#updateerrorcode)を参照してください。ネイティブブリッジの拒否値を処理するときは、JavaScript オブジェクトの形を確認してください。以下の例ではこの import を前提とします。

```typescript
import { NativeUpdate } from 'native-update';
```

---

## 同期と確認

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

設定済みチャンネルに新しいバンドルがあるか確認します。Android と iOS の `sync()` は結果を返すだけで、バンドルをダウンロード・適用しません。Web 実装は待機中のサービスワーカー更新を確認します。プラットフォーム共通の OTA フローには `checkForUpdate()`、`downloadUpdate()`、利用者が再読み込みを想定できる時点で `applyUpdate()` を使います。

| 引数 | 型 | 既定値 | 説明 |
|---|---|---|---|
| `options.channel` | `string` | 設定済みチャンネル | 今回の確認だけ上書きし、保存しません。 |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | 設定済みの `updateStrategy` | 互換性のために受け付けますが、Android / iOS の `sync()` に適用させるものではありません。 |

**戻り値** — [`SyncResult`](./types.md#syncresult)。Android と iOS では `UP_TO_DATE`、`UPDATE_AVAILABLE`、`ERROR` を返します。`UPDATE_AVAILABLE` はインストール完了を意味しません。

**エラー** — `NETWORK_ERROR`、`SERVER_ERROR`、`TIMEOUT_ERROR` など。検証失敗は `status: ERROR` の `SyncResult` として返る場合があります。

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

設定済みチャンネルの最新バンドルのメタデータをサーバーに問い合わせます。**ダウンロードはしません。**

**戻り値** — [`LatestVersion`](./types.md#latestversion)。`available`、`version`、`url`、`mandatory`、`notes`、`size`、`checksum`、`signature`、`signatureAlgorithm`、任意の `delta` を含みます。

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Show a "New version available" UI; download manually if you want fine control.
}
```

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

`getLatest()` に加え、端末の**現在の**版も返します。追加の呼び出しなしで「1.0.3 → 1.0.5」を表示できます。

**戻り値** — [`CheckForUpdateResult`](./types.md#checkforupdateresult)。

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## ダウンロード

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

URL、版、チェックサム、必要なら署名を自分で指定する低レベルのダウンロードです。完了時にプラグインが検証し、バンドルを `READY` 状態で保存します。外部 CDN や独自の配信元から取得し、`getLatest()` を使わない場合に利用します。

| 引数 | 型 | 必須 | 説明 |
|---|---|---|---|
| `options.url` | `string` | はい | HTTPS のバンドル URL。 |
| `options.version` | `string` | はい | バンドルを識別するセマンティックバージョン。 |
| `options.checksum` | `string` | はい | 設定済み `checksumAlgorithm` の 16 進数ハッシュ。 |
| `options.signature` | `string` | `requireSignature: true` の場合 | 署名済みバンドルのバイト列に対する Base64 署名。 |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | いいえ | アルゴリズムの識別子。ほかの値は受け付けません。 |
| `options.delta` | `DeltaUpdateInfo` | いいえ | 検証済みパッチ情報。失敗時は `options.url` に戻ります。 |
| `options.maxRetries` | `number` | いいえ | 今回の再試行回数を上書きします。 |
| `options.timeout` | `number` | いいえ | 今回のタイムアウト（ミリ秒）を上書きします。 |

**戻り値** — ダウンロード済みバンドルの [`BundleInfo`](./types.md#bundleinfo)。

**エラー** — `NETWORK_ERROR`、`DOWNLOAD_ERROR`、`CHECKSUM_ERROR`、`SIGNATURE_ERROR`、`STORAGE_ERROR`、`SIZE_LIMIT_EXCEEDED`、`INSECURE_URL`。

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

高レベルのダウンロードです。引数なしなら設定済みチャンネルの最新バンドルをサーバーに問い合わせて取得します。引数で特定の版、URL、チェックサムを指定することもできます。

| 引数 | 型 | 説明 |
|---|---|---|
| `options.version` | `string` | 取得する版。既定では最新。 |
| `options.url` | `string` | URL を上書きします。通常は不要です。 |
| `options.checksum` | `string` | `url` を上書きする場合に必要です。 |
| `options.signature` | `string` | `requireSignature: true` の場合に必要です。 |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | 今回だけの進捗コールバック。`downloadProgress` イベントと同じ値を受け取ります。 |

**戻り値** — [`BundleInfo`](./types.md#bundleinfo)。

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

`bundleId` で進行中のダウンロードを中止します。状態は `FAILED` になり、途中まで取得したバイト列は整理されます。

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

進行中のすべてのダウンロードを中止します。従量制通信で再開したくない場合などに使えます。

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

指定したバンドルをダウンロード中なら `true` を返します。ネットワークには接続しません。

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

進行中のダウンロード数を返します。現在の取得が終わるまで次を始めない UI に使えます。

---

## 適用とロールバック

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

ダウンロードと検証が済んだバンドルをアプリのバンドルとして指定します。

- `applyOn: 'now'`（既定）は WebView をすぐ切り替え、利用中の画面を再読み込みします。
- `applyOn: 'next-start'`（4.4.5 以降）は次回起動用にステージングします。実行中のアプリはそのままで、次のコールドスタートで読み込みます。その起動時の `notifyAppReady()` が正常起動を確認します。二度確認できなければロールバックします。

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

Android では確認済みです。iOS では `next-start` が実行中のアプリを変えないことは確認されていますが、コールドスタートでの復元は端末での確認が続いています。

### `reload()`

```typescript
reload(): Promise<void>
```

WebView を再読み込みします。`set()` と組み合わせるか、`applyUpdate()` の後に呼んで新しいバンドルへ切り替えます。

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

実際に適用するメソッドです。引数を省略すると、直近の `READY` 状態のバンドルを適用します。`bundleId` を指定するとそのバンドルを選びます。内部で `set()` と `reload()` を呼びます。

```typescript
await NativeUpdate.applyUpdate(); // restart now with the latest READY bundle
```

### `reset()`

```typescript
reset(): Promise<void>
```

App Store / Play Store のバイナリに同梱されたバンドルへ戻します。不具合のあるバンドルを止める緊急手段として使えます。新しいバンドルが `notifyAppReady()` に到達できない場合には、自動ロールバックが起きることもあります。

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**必ず覚えておくべきメソッドです。** ルーターが解決され、最初の有用な画面が描画された後に呼んでください。現在のバンドルで正常に起動したことを SDK に伝えます。コールドスタートを二度続けて確認できない場合は、以前の検証済みバンドルへ戻る可能性があります。

冪等なので、毎回の起動で呼べます。

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## 状態の確認

### `current()`

```typescript
current(): Promise<BundleInfo>
```

現在有効なバンドルの [`BundleInfo`](./types.md#bundleinfo) を返します。バイナリに同梱された元のバンドルの `bundleId` は `'default'`、`version` は同梱 Web 版に対応します。

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

端末に保存されたバンドルをすべて返します。有効、適用待ち、ダウンロード中、失敗したものを含みます。整理処理やデバッグ画面に使えます。

---

## 設定

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

`sync()` と `getLatest()` が使うチャンネルを永続的に変えます。一般的な値は `production`、`staging`、`beta` です。次の確認は新しいチャンネルを使います。

```typescript
await NativeUpdate.setChannel('beta');  // user opts into beta
```

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

ソース互換性のために残る非推奨の何もしないメソッドです。侵害された WebView がダウンロード先を変えられないよう、更新元は初期化後に固定されます。変更するには `reset()` の後、新しい HTTPS `serverUrl` で `initialize()` を呼びます。

---

## 保守

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

保存済みバンドルを再検証します。ダウンロード後から適用前までにファイルが書き換えられていないか調べる場合に使えます。アプリの隔離領域が弱くなる脱獄・root 化端末では特に役立ちます。

| 引数 | 型 | 説明 |
|---|---|---|
| `options.bundlePath` | `string` | 検証対象のバンドルへのパス。 |
| `options.checksum` | `string` | 期待するチェックサム。 |
| `options.signature` | `string` | 任意の署名。 |
| `options.maxSize` | `number` | 任意のサイズ上限。 |

**戻り値** — [`ValidationResult`](./types.md#validationresult)。`checksumValid`、`signatureValid`、`sizeValid`、`versionValid` の結果を含みます。

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

保存済みバンドルを削除し、空き容量を作ります。

| 引数 | 型 | 説明 |
|---|---|---|
| `options.bundleId` | `string` | 指定したバンドルを削除します。 |
| `options.keepVersions` | `number` | 新しい N 個を残してほかを削除します。 |
| `options.olderThan` | `number` | 指定した Unix ミリ秒より古いバンドルを削除します。 |

```typescript
// keep the 3 most recent bundles, drop the rest
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## よくあるエラーコード

完全な一覧は[列挙型](./enums.md#updateerrorcode)を参照してください。

| コード | 発生する場面 | 対処 |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` に接続できない、オフライン、キャプティブポータル。 | 間隔を広げて再試行し、更新がなくてもアプリを使えるようにします。 |
| `SERVER_ERROR` | 更新サーバーの 5xx。 | 再試行し、続く場合は監視で知らせます。 |
| `TIMEOUT_ERROR` | ダウンロードが時間切れ。 | `DownloadOptions.timeout` を調整し、通信状態とサーバー応答を確認します。 |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | チェックサムが異なる。 | CLI から再署名・再アップロードし、監視に記録します。 |
| `SIGNATURE_ERROR` | 公開鍵で署名を検証できない。 | [設定](./config.md)の公開鍵と `bundle sign` に使った秘密鍵を照合します。 |
| `INSECURE_URL` | バンドルやパッチの URL が HTTP。 | HTTPS を使います。iOS も平文通信を拒否します。 |
| `SIZE_LIMIT_EXCEEDED` | `maxBundleSize` またはプラットフォームの上限を超えた。 | バンドルを小さくします。利用可能なら v5 は小さな検証済み差分を使います。 |
| `STORAGE_ERROR` | 容量不足や権限により書き込めない。 | `delete()` で容量を空け、利用者に状況を伝えます。 |

---

<div className="nu-author-card">
Native Update チームによるメソッドリファレンスです。シグネチャはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-10</strong> 時点で照合されています。
</div>
