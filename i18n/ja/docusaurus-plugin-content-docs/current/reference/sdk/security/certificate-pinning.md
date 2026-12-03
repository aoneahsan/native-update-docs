---
sidebar_position: 3
title: セキュリティ — 証明書ピンニング
description: native-update の CertificatePinning と CertificatePin の型、および更新サーバーの TLS 証明書から SHA-256 ピンを取得する OpenSSL の手順。
keywords: [証明書ピンニング, native-update TLS, CertificatePin, SHA-256 ピン, 更新サーバー, 中間者攻撃対策]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# セキュリティ — 証明書ピンニング

**証明書ピンニングは、サーバーの TLS 証明書チェーンに含まれる公開鍵をアプリに結び付けます。** `PluginInitConfig` の `SecurityConfig.certificatePinning` で設定します。ネイティブ SDK が照合するのは証明書全体のフィンガープリントではなく、`sha256/<base64>` 形式の SPKI ハッシュです。

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## 型

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `enabled` | `boolean` | はい | ピンニング全体のスイッチ。`false` なら `pins` に値があっても無効です。 |
| `pins` | `CertificatePin[]` | はい | ピンニングするホスト名ごとの設定。同じホスト名に複数のピンを指定できます。 |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `hostname` | `string` | はい | 対象の正確なホスト名。ワイルドカードとポートは使えません。リクエスト URL のホストと照合します。 |
| `sha256` | `string[]` | はい | 検証済みチェーンのリーフ証明書または中間証明書から得た、`sha256/<base64>` 形式の SHA-256 SPKI ハッシュ。 |

**ホスト名ごとに少なくとも 2 つの値を設定してください。** 現在の鍵だけでは、鍵を変更する更新時に古いバイナリから接続できなくなるおそれがあります。

---

## サーバーから SHA-256 ピンを取得する

OpenSSL で証明書から公開鍵を取り出し、ハッシュ化して Base64 にエンコードします。稼働中のサーバーに対して実行してください。

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

出力の先頭に `sha256/` を付けて設定値にします。現在の中間 CA や、配備予定の別のリーフ公開鍵など、予備の公開鍵についても取得してください。

証明書チェーンに複数の証明書がある場合は、`openssl s_client -showcerts` で各証明書を確認し、ピンニングするものを選びます。**リーフ**のピンは対象を最も狭くできますが、鍵の更新に注意が必要です。**中間証明書**のピンは範囲が広い一方、リーフの更新後も使える場合があります。

---

## 設定例

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

ピンの照合に失敗すると、SDK は `INVALID_CERTIFICATE` を返します。`logSecurityEvents: true` の場合は該当ホスト名を記録しますが、証明書のバイト列は記録しません。

---

## 運用時の確認事項

ピンの設定を誤ると、新しいバイナリをインストールするまで更新サーバーに接続できなくなります。次の 3 点を守ってください。

1. **最初から 2 つの公開鍵を登録する。** 現在のリーフ鍵と予備の鍵、または安定した中間鍵と後継の鍵を用意します。
2. **証明書と鍵の更新を計画する。** リーフ証明書を更新しても公開鍵を維持できる場合があります。鍵を変える場合は、新しいピンを先にアプリへ配布します。古いピンを削除する前に、検証済みチェーン全体を確認してください。
3. **ピンの変更をバイナリで配布する。** 古い証明書を廃止する前に、次の App Store / Play Store リリースに新しいピンを含めます。古いバイナリが残る間は、以前の鍵にも接続できる状態を保ちます。

2017 年の CodePush の振り返り（[AppCenter のアーカイブ資料](https://learn.microsoft.com/en-us/appcenter/distribution/codepush/)）と Square のピンニング運用に関する記事でも、ピンの失効による更新停止が取り上げられています。

---

## ピンニングを使わない場合

- **証明書の更新を管理できない場合。** CDN 事業者が予告なく鍵を変えるなら、ピンニングで接続が途切れる可能性があります。事業者が安定した中間証明書を公開しているか確認するか、ピンニングを見送ってください。
- **開発の初期段階。** localhost の開発用証明書をピンニングする必要は通常ありません。本番サーバーを準備するまで `enabled: false` にします。
- **脅威モデルに CA の侵害を含めない場合。** 多くのアプリでは `enforceHttps: true` とバンドル署名の検証で十分です。ピンニングは具体的な要件がある場合に加えてください。

## よくある質問

### Let's Encrypt の証明書をピンニングできますか？

できます。ただし証明書の更新時に鍵が変わればピンも変更が必要です。そのため、リーフではなく発行元の中間証明書をピンニングするチームもあります。現在の証明書チェーンと更新方針を必ず確認してください。

### ピンの照合に失敗するとアプリはクラッシュしますか？

いいえ。通信を始めた呼び出しから `INVALID_CERTIFICATE` が返ります。アプリ側で捕捉し、「現在サーバーを検証できません。後で再試行してください」などと伝えられます。

### HPKP 形式の報告先 URI は使えますか？

このプラグインに HPKP の `report-uri` はありません。代わりに `logSecurityEvents: true` を使い、ログを監視システムに転送してください。

### ピンニングはバンドルの完全性を守りますか？

ピンニングが守るのは**通信経路**です。バンドルの内容は別途、チェックサムと署名で検証します。役割の異なる確認を組み合わせます。

### キャプティブポータルがあるネットワークでも使えますか？

ポータルが TLS 通信を中継するとピンの照合に失敗します。利用者がブラウザーでポータルの手続きを終え、接続し直してから更新を再確認します。再試行の扱いは `NETWORK_ERROR` と同様にできます。

---

<div className="nu-author-card">
このリファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-11</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
