---
sidebar_position: 2
title: セキュリティ — エラーコード
description: Live Update、アプリ更新、レビュー、バックグラウンド更新、セキュリティで使う UpdateErrorCode と対処方法。
keywords: [UpdateErrorCode, native-update エラーコード, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# セキュリティ — エラーコード

`UpdateErrorCode` は SDK が名前を付けたエラーの分類です。結果の中に `UpdateError` オブジェクトを返すメソッドもあれば、Promise を拒否するメソッドもあります。ネイティブブリッジの拒否と Web のエラーは JavaScript 上の形が常に同じとは限りません。未知の拒否値から `code` を読む前に形を確認してください。

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

通常の Promise の拒否と同様に捕捉します。

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## ネットワークのエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS 障害、オフライン、キャプティブポータル、TLS の接続失敗。 | 指数的に間隔を広げて再試行します。更新確認ができなくてもアプリの利用を妨げないでください。 |
| `SERVER_ERROR` | `'SERVER_ERROR'` | 更新サーバーが 5xx を返した。 | 再試行し、続く場合は監視システムで知らせます。 |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | リクエストまたはダウンロードが制限時間を超えた。 | サーバーの応答時間と通信状態を確認し、大きなバンドルなら `downloadTimeout` を調整します。 |

---

## ダウンロードのエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | TLS の中断、早期切断、Content-Length の不一致など。 | 再試行し、続く場合はサーバーログで接続を調べます。 |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | 容量不足や権限の問題でアプリの保存領域に書けない。 | `delete()` で古いバンドルを消し、容量不足を利用者に伝えます。 |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | 設定またはネイティブ側のサイズ上限を超えた。 | バンドルを小さくします。実サイズと端末の上限を確認してから `maxBundleSize` を上げます。 |

---

## セキュリティのエラー

設定ミスや改ざんの試みを示す場合があるため、監視対象にしてください。

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | 検証失敗。SDK が段階を特定できなかった。 | `error.details` で失敗した段階を調べます。 |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | 計算したチェックサムが期待値と異なる。 | バンドルを再署名してアップロードし直し、途中のキャッシュやプロキシを調べます。 |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | 公開鍵で署名済みバンドルのバイト列を検証できなかった。 | 初期化時の公開鍵と `bundle sign` の秘密鍵が対応するか確認します。 |
| `INSECURE_URL` | `'INSECURE_URL'` | ダウンロードメソッドへ HTTPS ではない URL を渡した。 | HTTPS を使います。iOS の App Transport Security も平文 HTTP を拒否します。 |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | TLS 証明書のピンまたはチェーン検証に失敗した。 | 証明書を更新し、ピンを見直します。[証明書ピンニング](./certificate-pinning)を参照してください。 |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP 項目がインストール先の外へ出ようとした（例：`../../etc/passwd`）。 | 不正な入力として監視へ通知します。バンドルは書き込み前に拒否されます。 |

---

## インストールのエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | ダウンロード後にバンドルを書き込めなかった。 | 再試行します。続く場合は `error.details` とともに issue を報告してください。 |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | 以前のバンドルへのロールバックに失敗した。 | まれな問題です。ストアからバイナリを入れ直す必要がある場合があります。利用者に再インストール方法を案内します。 |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | バンドルに記録された版とサーバーの版が異なる。 | サーバーまたはビルド処理を調べ、CI の署名フローを確認します。 |

---

## 権限のエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | OS が権限を必要とする操作を拒否した。 | 再度許可を求める前に、メソッドとプラットフォームの応答を確認してください。WorkManager の定期確認には正確なアラームの権限は不要です。 |

---

## アプリ更新のエラー（App Store / Play Store）

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | 更新がない状態で完了処理や即時更新を呼んだ。 | `getAppUpdateInfo()` と `appUpdateReady` で事前確認します。 |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | 前のフローが終わる前に次を開始した。 | `info.installStatus` を見て完了を待ちます。 |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | 利用者が Play の確認を断った。 | そのセッションでは選択を尊重し、必要なら控えめに案内します。 |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | iOS / Web で Android 専用メソッドを呼んだ、または GMS のない端末で利用できないメソッドを呼んだ。 | `Capacitor.getPlatform()` と `getAppUpdateInfo()` のフラグで分岐します。 |

---

## アプリレビューのエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | Play Services や StoreKit がない、または Web で `webReviewUrl` がない。 | ブラウザーで `webReviewUrl` を開く経路を使います。 |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | プラットフォームが内部の上限超過を返した。 | 静かに見送り、次の機会を待ちます。 |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | `minimumDaysSinceInstall` など、プラグイン側の条件を満たさない。 | 条件を尊重し、その場では依頼しません。 |

---

## 設定のエラー

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | 必須項目がない、または値が範囲外。 | `error.message` で対象フィールドを確認します。 |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | `initialize()` の完了前にメソッドを呼んだ。 | 初期化の完了を待ちます。必要なら `isInitialized()` で確認します。 |

---

## その他

| コード | 送信値 | 発生する場面 | 対処 |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | SDK が分類できなかった失敗。 | 不具合として扱い、`error.details` を記録して issue を報告します。 |

---

## Error クラスとの対応（高度な利用向け）

プラグインは `instanceof` で確認できる具体的なエラークラスも公開します。

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

これらのクラスは Web 側で役立ちます。ネイティブブリッジの拒否値は別の JavaScript オブジェクトで届く場合があります。形を確認し、元の失敗を記録してからコードで分岐してください。

---

<div className="nu-author-card">
このエラーコード一覧はプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-11</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
