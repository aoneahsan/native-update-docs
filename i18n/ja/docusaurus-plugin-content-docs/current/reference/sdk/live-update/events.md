---
sidebar_position: 5
title: Live Update — イベント
description: native-updateのLive Update APIにあるdownloadProgressとupdateStateChangedのイベントリファレンス。データ形式、発火時期、購読と解除の例を示します。
keywords: [native-updateイベント, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — イベント

Live Updateの間に二つのイベントが発生します。`addListener()`で購読してください。戻り値のハンドルには`remove()`があり、不要になったとき、通常はコンポーネントの破棄時やアプリの終了処理で呼びます。

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

バンドルのダウンロード中に繰り返し発生します。間隔はプラットフォームによりますが、通常は約100ミリ秒または約1%の進行ごとで、頻度が低い方になります。そのため、追加の間引き処理なしでUIの進捗バーに反映できます。

### データ形式

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`。 |
| `bytesDownloaded` | `number` | これまでに受け取ったバイト数。 |
| `totalBytes` | `number` | バンドルの総バイト数。応答ヘッダーの受信後に設定されます。 |
| `bundleId` | `string` | ダウンロード中のバンドルを識別します。複数のダウンロードが進行している場合に使えます。 |

### 発生する時点

- `download()`または`downloadUpdate()`によるバンドルの取得中、進捗が更新されるたびに発生します。
- 最後の進捗イベントは`percent === 100`です。バンドルが利用可能になったことは、続く`status: READY`の`updateStateChanged`イベントで確認します。

### 例

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

バンドルの[`BundleStatus`](./enums.md#bundlestatus)が変わるたびに発生します。「新しいバンドルが有効になったか」を知るうえで特に役立ちます。

### データ形式

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | 新しい状態。 |
| `bundleId` | `string` | バンドルのID。 |
| `version` | `string` | 状態が変わったバンドルのSemVer。 |

### 典型的な状態の順序

```
PENDING → DOWNLOADING → READY → ACTIVE
```

検証の失敗やダウンロードの取り消しは、`FAILED`への遷移として現れます。

### 発生する時点

| 状態への遷移 | きっかけ |
|---|---|
| `→ PENDING` | サーバーが新しいバージョンを返し、まだダウンロードしていない。 |
| `→ DOWNLOADING` | `download()`または`downloadUpdate()`で取得を開始した。 |
| `→ READY` | ダウンロードと検証の**両方**が完了した。 |
| `→ ACTIVE` | `applyUpdate()`で適用されたか、`set()`で準備したバンドルが指定した起動時に有効になった。 |
| `→ FAILED` | 検証失敗、ダウンロードの取り消し、または前回起動時に`notifyAppReady()`が呼ばれず自動ロールバックが発動した。 |

### 例：再起動して適用する案内を表示する

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## 購読の解除

`addListener()`の戻り値には`remove()`があります。不要になったら呼びます。

```typescript
await handle.remove();
```

ログアウト時やテスト終了時など、すべての購読を一度に解除するには次を使います。

```typescript
await NativeUpdate.removeAllListeners();
```

Live Updateだけでなく、プラグインの全イベントに対して`addListener()`で登録した購読が解除されます。

---

## よくある問題

- **Reactコンポーネントの破棄時に`remove()`し忘れる。** 描画のたびに購読を登録すると、同じイベントへの購読が増え続けます。`useEffect`のクリーンアップで必ず解除してください。
- **破棄後にイベントから状態を更新する。** マウント中か確認してから状態を更新するか、refを使います。
- **ダウンロード開始後に購読する。** 最初の進捗を逃さないよう、`download()`または`downloadUpdate()`より先に購読を登録します。

---

<div className="nu-author-card">
イベントの定義は<strong>2026-05-10</strong>時点でプラグインリポジトリの<code>src/definitions.ts</code>と照合済みです。Native Updateチームが文書化しています。
</div>
