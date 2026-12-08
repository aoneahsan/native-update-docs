---
sidebar_position: 5
title: bundle sign — 秘密鍵でOTAバンドルに署名する
description: native-update bundle signはOTAバンドルにRSA-SHA256署名を付け、.sig形式のJSONファイルを作ります。署名済みバンドルと署名をバックエンドへ送り、デバイス側SDKが適用前に検証します。
keywords: [native-update bundle sign, RSA SHA256 OTA署名, Capacitorバンドル署名, native-update sigファイル]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — 秘密鍵でバンドルに署名する

**`native-update bundle sign <bundlePath> --key <private-key>`はバンドルZIPのRSA-SHA256署名を作り、隣に`.sig`形式のJSONファイルを書き出します。** リリースでは`bundle create`に続く手順です。デバイス側SDKは、アプリに組み込まれた公開鍵で署名を検証できないバンドルを拒否します。

このコマンドはローカルファイルだけを処理し、**ネットワーク通信は行いません。**

## 書式

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## 引数

| 引数 | 必須 | 説明 |
|---|---|---|
| `<bundlePath>` | はい | `bundle create`で作成したバンドルZIPのパス。 |

## オプション

| オプション | 必須 | 既定値 | 説明 |
|---|---|---|---|
| `-k, --key <path>` | **はい** | — | PEM形式の**秘密鍵**へのパス。`keys generate`が作るPKCS#8形式です。 |
| `-o, --output <path>` | いいえ | `<bundlePath>`の`.zip`を`.signed.zip`に変更したパス | 署名済みバンドルの出力先。`.sig`はその隣に作られます。 |
| `-h, --help` | — | — | ヘルプを表示して終了します。 |

## 実行例

### 既定の場所にある秘密鍵で署名する

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

次のファイルを作ります。

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip`（入力バンドルと内容が同じコピー）
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig`（JSON形式の署名ファイル）

### 出力先を指定する

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

`./releases/bundle-v1.2.0.zip`と`./releases/bundle-v1.2.0.sig`を作ります。

### CIで署名する

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## 署名ファイルの内容

`.sig`ファイルは署名済みバンドルの隣に書かれる通常のJSONです。

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

署名はバンドルZIPの生のバイト列に対するRSA-SHA256の結果をbase64で表したものです。チェックサムによりCLIは古い署名をアップロード前に検出します。デバイスは`.sig`を読みません。更新確認の応答に含まれる署名を取得し、ホストアプリが設定した公開鍵でダウンロード済みZIPを検証します。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | バンドルのパスが違うか、まだ作成していない | 先に`bundle create`を実行し、成功時に表示された正確なパスを使います。 |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | `--key`のパスが存在しない | 先に`keys generate`を実行するか、パスを修正します。 |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | `--key`のファイルがPEM形式でない。違うファイル、バイナリ鍵、PKCS#1とPKCS#8の相違など | `keys generate`が作ったPKCS#8 PEMの秘密鍵を使います。 |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | 秘密鍵ファイルの切り詰めや破損 | 鍵を再エクスポートするか、シークレットの保存先から復元します。 |
| `Failed to sign bundle: <other>` | 権限不足、ディスク容量不足などOS側の失敗 | 元のメッセージを調べ、権限や空き容量を修正します。 |

これらのエラーでは終了コード`1`、成功時は`0`を返します。

## 成功時の表示

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI reads the sibling .sig and uploads its signature value.
```

## 署名をビルドのメタデータに含める

`native-update deploy`では`.sig`を署名済みZIPの隣に置くか、`--signature`でパスを指定します。CLIは署名の**値**をZIPと共にアップロードします。ホスト型サービスはビルドのメタデータとして保存し、更新確認の応答で返します。独自バックエンドも同じ値を返す必要がありますが、`.sig`ファイルを個別に配信する必要はありません。[`backend create`](./backend-create.md)が生成するサーバーは、アップロードごとに自分で署名し、その署名を更新確認の応答で返します。

署名検証が必須で、更新メタデータに有効な署名がなければ、SDKはバンドルを拒否します。

## 推奨する手順

署名後に、対応する**公開鍵**で[`bundle verify`](./bundle-verify.md)を実行してください。秘密鍵と公開鍵の不一致を、デバイスへ届く前にCIで検出できます。

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## 注意点と制限

- **アルゴリズムは固定。** v5.xで対応するのは`RSA-SHA256`だけです。RSA 2048ビットと4096ビットに対応し、EC鍵はCLI、バックエンド、Web、Android、iOSの検証側で拒否されます。
- **バンドルの内容は変わりません。** 署名済みZIPは入力とバイト単位で同じコピーです（`--output`を指定せず、名前が一致する場合は入力ファイルそのもの）。新しく作られるのは署名だけです。
- **再現性。** 同じ鍵で同じバンドルを2回署名すると、同じ結果になります。Nodeの`crypto`で使うRSA-SHA256は決定的です。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
