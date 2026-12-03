---
sidebar_position: 6
title: bundle verify — 公開鍵で署名済みバンドルを検証する
description: native-update bundle verifyは公開鍵を使ってOTAバンドルのRSA-SHA256署名を検証します。アップロード前のCI確認に使え、署名が無効なら終了コード1を返します。
keywords: [native-update bundle verify, OTA署名検証, Capacitorバンドル整合性, native-update CI確認]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — 公開鍵で署名済みバンドルを検証する

**`native-update bundle verify <bundlePath> --key <public-key>`は、デバイス側SDKと同じようにバンドルのRSA-SHA256署名を再検証します。** アップロード前のCI確認に使ってください。署名が無効ならデバイス側SDKも拒否するため、ビルドマシンで発見すると調査の手間を減らせます。

処理するのはローカルファイルだけで、**ネットワーク通信は行いません。**

## 書式

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## 引数

| 引数 | 必須 | 説明 |
|---|---|---|
| `<bundlePath>` | はい | バンドルZIPのパス。対応する`.sig`ファイルは、同じベース名と`.sig`拡張子のパスから自動で読み込みます。 |

## オプション

| オプション | 必須 | 既定値 | 説明 |
|---|---|---|---|
| `-k, --key <path>` | **はい** | — | PEM形式の**公開鍵**へのパス。`keys generate`が作成するSPKI形式です。 |
| `-h, --help` | — | — | ヘルプを表示して終了します。 |

## 署名ファイルの探し方

コマンドは`<bundlePath>`の`.zip`を`.sig`に置き換えたパスを探します。

| バンドルのパス | 署名ファイルの想定パス |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

署名ファイルがなければ`No signature file found at <path>`を表示し、終了コード`1`を返します。検索先を変えるオプションはないため、ファイル名をバンドルに合わせてください。

## 実行例

### 署名したばかりのバンドルを検証する

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

有効な署名では次のように表示されます。

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

無効な署名では次が表示され、終了コード`1`を返します。

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

### CIのリリース判定に使う

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

デバイスに届く前に、次の問題を検出できます。

1. 秘密鍵と公開鍵の不一致。署名に使った鍵が、アプリに同梱された公開鍵と対応していません。
2. 署名からアップロードまでの間にバンドルが破損した場合。転送処理がファイルを書き換えると起こることがあります。
3. 署名ファイルがない、または別のバンドルの署名を指している場合。

## よくあるエラー

| エラー | 原因 | 対処 |
|---|---|---|
| `No signature file found at <path>` | バンドルの隣に`.sig`ファイルがない | `bundle sign`で作成するか、ベース名がバンドルと一致するよう名前を変えます。 |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | バンドルのパスが違う | `bundle create`または`bundle sign`が表示した正確なパスを使います。 |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | `--key`のファイルがPEM形式ではない、または公開鍵ではなく秘密鍵である | `keys generate`で作成された対応する`public-*.pem`を渡します。 |
| `Failed to verify bundle: <other>` | ファイルシステムまたはOpenSSLのエラー | メッセージを確認します。多くはパスか権限の問題です。 |
| `Bundle signature is INVALID`（終了コード1） | 指定した公開鍵では、そのバンドルのバイト列と署名が一致しない | **対応する**秘密鍵で再署名するか、署名後にバンドルが変更されていないか確認します。 |

## 検証の仕組み

1. `<bundlePath>`を生のバイト列としてメモリに読み込みます。
2. `<bundlePath>.sig`を読み込んでJSONを解析し、base64形式のRSA-SHA256`signature`を取り出します。
3. `--key`をPEM形式の公開鍵として読み込みます。
4. バンドルのバイト列に対して`crypto.createVerify('RSA-SHA256')`を実行し、`.verify(publicKey, signature, 'base64')`を呼び出します。
5. 結果を表示し、有効なら`0`、無効なら`1`で終了します。

デバイス側SDKも、デバイス上のバンドルとアプリに組み込まれた公開鍵を使って同様の検証を行います。アプリにも同じ公開鍵が入っているなら、`bundle verify`が`0`を返すバンドルはSDKの署名検証を通過します。

## 注意点と制限

- **公開鍵は署名に使った秘密鍵と対応している必要があります。** 不一致は`INVALID`の最も一般的な原因です。ファイル名の時刻（`private-X.pem`と`public-X.pem`）が一致するか確認してください。
- **部分検証・ストリーミング検証には非対応。** バンドル全体をメモリに読み込みます。100MBを超えるバンドルでもビルドマシンでは通常問題ありませんが、メモリ使用量に注意してください。
- **チャンクごとの分離署名には非対応。** 署名の対象はZIP全体です。非常に大きなバンドルでチャンク単位の検証が必要なら、issueを登録してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
