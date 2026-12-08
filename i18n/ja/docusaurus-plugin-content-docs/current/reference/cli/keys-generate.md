---
sidebar_position: 3
title: keys generate — 署名鍵ペアを生成する
description: native-update keys generateは、バンドルのRSA-SHA256署名に使うRSA-2048またはRSA-4096の鍵ペアを作成します。秘密鍵の権限は600に設定され、公開鍵はアプリのnative-update設定に入れます。
keywords: [native-update keys generate, OTAバンドル署名鍵, RSA 4096 Capacitor, native-update秘密鍵]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — バンドル署名用の鍵ペアを生成する

**`native-update keys generate`は、OTAバンドルの署名に使う新しいRSA鍵ペアをファイルに書き出します。** 秘密鍵はビルドパイプラインから[`bundle sign`](./bundle-sign.md)に渡して各リリースを署名します。公開鍵はアプリに組み込み、SDKがダウンロードしたバンドルを適用する前の検証に使います。

プロジェクトの初期設定時に一度実行します。鍵をローテーションするときにも実行します（下の「鍵のローテーション」を参照）。

## 書式

```bash
npx native-update keys generate [options]
```

## オプション

| オプション | 既定値 | 説明 |
|---|---|---|
| `-o, --output <dir>` | `./keys` | 出力ディレクトリ。なければ親ディレクトリも含めて作成します。 |
| `-t, --type <type>` | `rsa` | 鍵のアルゴリズム。`rsa`のみ指定できます。 |
| `-s, --size <size>` | `2048` | RSA鍵の長さ。`2048`または`4096`。 |
| `-h, --help` | — | ヘルプを表示して終了します。 |

## 出力ファイル

PEM形式のファイルを二つ作成します。どちらもミリ秒単位のUnix時刻が名前に含まれるため、再実行しても以前のファイルを上書きしません。

| ファイル | 形式 | 権限 | 用途 |
|---|---|---|---|
| `private-<timestamp>.pem` | PKCS#8 PEM | `chmod 600`（所有者だけが読み書き可能） | **秘密情報。** `bundle sign --key …`で署名します。**コミットしないでください。** |
| `public-<timestamp>.pem` | SPKI PEM | 既定値 | 公開鍵。`native-update.config.js`に入れ、アプリに同梱します。 |

CLIは秘密鍵に自動で`chmod 0o600`を設定します。Windowsではこの操作に効果がないため、NTFSのACLで保護するか、シークレット管理ツールに保管してください。

## アルゴリズムの選び方

| 選択 | 適した場面 | 特徴 |
|---|---|---|
| `rsa --size 4096` | **本番環境での推奨。** 一般的な選択肢の中で最も強い設定。 | 署名は約512バイト。RSA-2048より署名に時間がかかります。 |
| `rsa --size 2048` | ライブラリの既定値。多くのアプリには十分です。 | やや高速ですが、将来の暗号解析に対する余裕は4096より小さくなります。 |

迷ったら`rsa --size 4096`を使ってください。RSA-2048との署名サイズの差は256バイトで、数MBのJSバンドルと比べればわずかです。

## 実行例

### 既定のRSA 2048ビット鍵ペア

```bash
npx native-update keys generate
```

`./keys/private-1715450000000.pem`と`./keys/public-1715450000000.pem`を作成します（時刻は実行ごとに変わります）。CLIは両方のパスとセキュリティ確認項目を表示します。

### 本番向けのRSA 4096ビット鍵ペア

```bash
npx native-update keys generate --type rsa --size 4096
```

本番環境への配信に推奨します。生成には数秒かかります。

### 独自ディレクトリにRSA鍵ペアを作成する

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

秘密鍵はリポジトリの外に置いてください。リリースのビルド時には、そのファイルを`bundle sign --key`へ指定します。

## 生成後：公開鍵を設定する

CLIは「Next steps」を表示します。必要な作業は二つです。

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… paste the contents of public-<timestamp>.pem here …
-----END PUBLIC KEY-----`,
};
```

プロジェクト内の既定の`./keys`に作成した場合は、秘密鍵を`.gitignore`に追加します。

```bash
echo "keys/private-*.pem" >> .gitignore
```

本番環境での秘密鍵の保存先は運用に合わせて決めてください。シークレット管理ツール（1Password、Doppler、AWS Secrets Managerなど）、CI専用の環境変数、`bundle sign`の直前にCIで復号する暗号化ファイルなどが候補です。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `RSA key size must be 2048 or 4096` | `--type rsa`で`--size 1024`など未対応の値を指定した | `2048`か`4096`を使います。RSA-1024は現在のセキュリティ基準に達しません。 |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | `--type ec`など別のアルゴリズムを指定した | `--type rsa`を使います。 |
| `Failed to generate keys: EACCES …` | 出力ディレクトリに書き込めない | 書き込み可能な`--output`ディレクトリを指定するか、既存ディレクトリの権限を`chmod +w`で変更します。 |

上記のエラーでは終了コード`1`、成功時は`0`を返します。

## 鍵のローテーション

**通常の定期作業として慌てて鍵を変えないでください。** 稼働中のデバイスには現在の公開鍵がアプリ本体に組み込まれています。署名鍵を切り替えると、それらのデバイスは新しいバンドルを検証できなくなります。次の場合にローテーションしてください。

1. **秘密鍵が漏えいした場合。** セキュリティ事故として対応します。新しい鍵ペアを作り、新しい公開鍵を組み込んだアプリストア版を公開します。古いアプリストア版の利用者は、ストアから更新するまでOTA更新を受け取れません。
2. **アルゴリズムの更新が必要な場合。** 同じ制約があります。古いアプリ本体では新しい署名を検証できないため、通常のアプリストア更新と合わせて計画してください。

複数の公開鍵をアプリに組み込み、SDKがいずれも受け入れる仕組みがあれば、より安全に切り替えられます。利用中の`native-update`バージョンにその機能がなく、必要ならissueを登録してください。

## このコマンドでは行わないこと

- 公開鍵をアップロードしません。`native-update.config.js`へ手動で設定します。
- 生成後の鍵を検証しません。小さなテストバンドルで`bundle sign`と`bundle verify`を通して確認できます。
- 秘密鍵をパスフレーズで暗号化しません。PKCS#8ファイルは暗号化されないため、ファイルシステムで保護してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
