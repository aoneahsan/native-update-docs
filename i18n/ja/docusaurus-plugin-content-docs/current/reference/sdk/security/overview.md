---
sidebar_position: 1
title: セキュリティ — 概要
description: native-update の getSecurityInfo、SecurityConfig、証明書ピンニング、UpdateErrorCode、HTTPS、バンドル署名、入力検証の概要。
keywords: [native-update セキュリティ, getSecurityInfo, SecurityConfig, 証明書ピンニング, Capacitor OTA]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# セキュリティ — 概要

**`native-update` のセキュリティ API では、`getSecurityInfo()` で現在の設定を確認し、`CertificatePinning` で通信経路の検証を強め、`UpdateErrorCode` で失敗の種類に応じた処理を行えます。** バンドル署名とチェックサムもセキュリティに関わりますが、バンドルのライフサイクルに属するため、`security` ではなく [`LiveUpdateConfig`](../live-update/config.md) で設定します。

詳しい設定は以下を参照してください。

- [エラーコード](./error-codes.md) — `UpdateErrorCode` の一覧、意味、対処方法。
- [証明書ピンニング](./certificate-pinning.md) — `CertificatePinning` と `CertificatePin` の型、ピンの取得手順。

## 三層のセキュリティ

各層は独立して設定でき、組み合わせて働きます。

| 層 | 守る対象 | 設定方法 |
|---|---|---|
| **通信**（HTTPS、証明書ピンニング） | 中間者攻撃、DNS の改ざん、悪意ある Wi-Fi など。 | [`SecurityConfig.enforceHttps`](#enforcehttps)、[`SecurityConfig.certificatePinning`](#certificatepinning)。 |
| **バンドルの完全性**（チェックサム） | データの破損、不完全なダウンロード、保存後の改ざん。 | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm)。 |
| **バンドルの真正性**（署名） | 信頼していない配信元によるバンドル。 | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) と `publicKey`。 |

完全性は、取得したバイト列がサーバーの示すものと一致するかを確認します。真正性は、信頼する署名鍵の保持者がそのバイト列に署名したかを確認します。両方を使ってください。

## `getSecurityInfo()` の戻り値

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

現在のセキュリティ設定を取得します。診断画面、監視ログ、テストでの確認に使えます。

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| フィールド | 型 | 説明 |
|---|---|---|
| `enforceHttps` | `boolean` | HTTP URL が拒否される場合は `true`。 |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | ピンの設定。無効な場合は `enabled: false`。 |
| `validateInputs` | `boolean` | JavaScript からの入力を SDK が検証する場合は `true`。v2 以降は常に有効で、互換性のためにフィールドが残っています。 |
| `secureStorage` | `boolean` | 機密設定を OS の暗号化ストレージに保存する場合は `true`。v2 以降は常に有効な読み取り専用フィールドです。 |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

`PluginInitConfig` のトップレベルの `security` に指定します。

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

| | |
|---|---|
| 型 | `boolean` |
| 既定値 | `true` |

サーバー、バンドル、パッチの各 URL に HTTPS を要求します。`false` は拒否されます。開発中は信頼できるローカル TLS エンドポイントまたはトンネルを使ってください。

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

| | |
|---|---|
| 型 | [`CertificatePinning`](./certificate-pinning.md) |
| 既定値 | `{ enabled: false, pins: [] }` |

`enabled: true` の場合、ネイティブ SDK は検証済み TLS 証明書チェーンの公開鍵（SPKI）の `sha256/<base64>` ハッシュを設定済みの `pins` と照合します。取得と更新の方法は[証明書ピンニング](./certificate-pinning.md)を参照してください。

### `validateInputs`

| | |
|---|---|
| 型 | `boolean` |
| 既定値 | `true` |

v2 以降は常に `true` です。`false` は無視されます。SDK は JS とネイティブ間で、URL の形式、サイズ制限、アーカイブ項目のパストラバーサル（`../../../etc/passwd` など）、JSON ペイロードを検証します。

### `secureStorage` *（非推奨）*

| | |
|---|---|
| 型 | `boolean` |
| 既定値 | `true`（常に） |

v2 から非推奨です。安全な保存は常に有効です。

- **Android** — Android Keystore に支えられた `EncryptedSharedPreferences`。
- **iOS** — Keychain（使用できる場合は Apple Secure Enclave）。
- **Web** — 機密フィールドは localStorage に保存せず、実行中だけ保持します。

`false` にしても無視されます。

### `logSecurityEvents`

| | |
|---|---|
| 型 | `boolean` |
| 既定値 | `false` |

`true` なら、拒否された URL、署名失敗、証明書ピンの失敗、入力検証の拒否などを構造化ログに記録します。`PluginInitConfig` の `enableLogging` で既存のロガーに接続してください。本番のログを抑えるため、既定では無効です。

---

## 本番環境向けの設定

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: {
    enabled: true,
    pins: [
      { hostname: 'updates.yourdomain.com', sha256: [import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT, import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP] },
    ],
  },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: true,      // capture in your monitoring
};
```

`LiveUpdateConfig` には次を設定します。

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## 脅威と対策

| 脅威 | 対策 |
|---|---|
| 更新のダウンロードに対する中間者攻撃 | `enforceHttps` と証明書ピンニング。 |
| 侵害された CA が更新ドメインに不正な証明書を発行 | 証明書ピンニング。 |
| 侵害されたサーバーが悪意あるバンドルを配布 | `requireSignature: true` による署名検証。 |
| データの破損や不完全なダウンロード | 常時有効なチェックサム検証。 |
| バンドル ZIP 内のパストラバーサル | 常時有効なアーカイブ項目の検証。`PATH_TRAVERSAL` を返します。 |
| バンドルが保存領域の上限を超える | `maxBundleSize`。`SIZE_LIMIT_EXCEEDED` を返します。 |
| 設定に紛れ込んだ平文 HTTP URL | `enforceHttps` が `INSECURE_URL` で拒否します。 |
| 署名鍵の侵害 | 鍵を更新し、新しい `publicKey` を次のバイナリに含めて配布します。 |
| 古い脆弱なバンドルの再配布 | サーバー側でダウングレードを拒否します。Web の更新管理では有効なバージョンと、そのチャネルで過去に適用した最高バージョンを確認します。`LiveUpdateConfig.allowDowngrade` はありません。 |

## よくある質問

### 急ぎの修正で署名検証を一時的に無効にできますか？

無効にしないでください。署名検証は常に行ってこそ意味があります。CI の署名処理に問題があれば、端末の検証を外すのではなく、その処理を直してください。

### 古いアプリを壊さずに署名鍵を更新するには？

現在のアプリ設定が受け付ける OTA 署名用公開鍵は一つです。新しい鍵を含むバイナリを公開し、古いバイナリが使われている間は、それぞれが信頼する鍵でバンドルに署名します。[署名鍵の更新](/how-to/rotate-signing-keys)を参照してください。

### 証明書を更新するとピンニングで接続できなくなりますか？

検証済みチェーン内のどの SPKI ピンとも一致しなくなった場合に限ります。リーフ証明書を更新しても公開鍵が同じなら一致しますし、中間 CA のピンはリーフ更新後も有効な場合があります。バイナリに予備のピンを含め、古い鍵を廃止する前に更新を計画してください。

### 利用者の端末時刻が大きくずれていたら？

署名とチェックサムの検証は時刻に依存しません。TLS 証明書の検証は時刻に依存するため、大きくずれていると HTTPS 接続が拒否されます。SDK はこれを隠さず、利用者が端末時刻を修正する必要があります。

### バンドルは端末上で暗号化されますか？

アーカイブはアプリの隔離された保存領域に置かれます。現代の iOS / Android は通常この領域を暗号化しますが、SDK は追加の暗号化層を設けません。OS の隔離領域を読める攻撃者に対しては、それだけでは有効な対策にならないためです。

### `logSecurityEvents` の情報はどこへ送られますか？

`enableLogging` で設定したロガーです。SDK は第三者へ自動送信しません。Sentry や自社バックエンドなど、利用する監視先へアプリ側で接続します。

---

<div className="nu-author-card">
Native Update チームのリファレンスです。プラグインリポジトリの <code>src/definitions.ts</code> が型の根拠です。食い違いを見つけた場合は <a href="https://nativeupdate.aoneahsan.com/contact">お知らせください</a>。
</div>
