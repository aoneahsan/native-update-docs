---
sidebar_position: 6
title: bundle flutter-patch — Flutter APKからDartコード更新を作成
description: native-update bundle flutter-patchはFlutterのリリースAPKからdart_aotパッチZIPと対応するエンジンのハッシュを作成します。native_updateパッケージを使う、サイドロードされたAndroidアプリに配信できます。
keywords: [native-update flutter-patch, Flutterコード更新, dart_aot, Flutter OTAコード更新, libapp.soパッチ]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — Flutter APKからコード更新を作成

**`native-update bundle flutter-patch <apk>`はFlutterのリリースAPKを読み込み、コンパイル済みDartコード（APK内の各アーキテクチャに対応する`lib/<abi>/libapp.so`）を含むパッチZIPと、対応するFlutterエンジンを示す`.runtime-keys`ファイルを作成します。** ZIPを`--payload-type dart_aot`でデプロイしてください。適用できるのは[コード更新を有効にした`native_update` 1.1.0以降](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds)を使うアプリのみです。Google Playからインストールされたビルドには配信されません。

このコマンドはローカルファイルだけを処理し、ネットワーク通信は行いません。

## 書式

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| オプション | 既定値 | 説明 |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | パッチZIPの保存先。`<file>.runtime-keys`を同じ場所に作成します |
| `--assets <dir>` | — | このフォルダー内のファイルも配信します。アプリから`NativeUpdate.file()`で読み取れます |

## 例

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy`は`patch.zip.runtime-keys`を自動で読み込みます。`--signature`を指定しなければ、サーバーに保存されたアプリの鍵でパッチを署名します。自分の鍵を使う場合は、先に[`bundle sign`](./bundle-sign.md)を実行してください。

## エンジンキー

`.runtime-keys`には、APKに含まれる`libflutter.so`のSHA-256ハッシュが記録されます。デバイスも実行中のエンジンのハッシュを送信し、一致する場合だけサーバーがパッチを配信します。一致しないインストールは`RUNTIME_MISMATCH`となり、現在のコードを使い続けます。パッチは利用者のAPKと同じFlutterバージョンでビルドしてください。Flutterをアップグレードした後は、そのバージョンで作ったパッチより先に新しいAPKを配信します。
