---
sidebar_position: 1
title: インストール
description: 新規または既存のCapacitor 9プロジェクトにnative-updateプラグインを追加する手順。npmでのインストール、iOSのpod install、Androidの同期、確認方法を説明します。
keywords: [Native Updateのインストール, Capacitorプラグインのインストール, Native Updateの設定, OTAの導入]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# インストール

このガイドでは、既存のCapacitor 9プロジェクトに`native-update`を追加します。まだCapacitorプロジェクトがない場合は、先に[Capacitor公式ドキュメント](https://capacitorjs.com/docs/getting-started)に従って作成してください。v5の要件はNode.js 24.16以上、Capacitor 9、iOS 16以上、Android API 26以上です。

## 事前要件

| 項目 | 最低バージョン | 備考 |
|---|---|---|
| Node.js | 24.16.0 | パッケージが宣言し、CIでも確認する最低バージョンです。 |
| Yarn | 4.x（推奨） | このプロジェクトはYarn 4.17に固定されています。利用するアプリでは別のパッケージマネージャーも使えます。 |
| Capacitor | `@capacitor/core ^9.0.0` | プラグインのピア依存です。v5は以前のメジャーバージョンに対応しません。 |
| Xcode | 15以上 | iOSのビルド時のみ必要です。Apple Silicon搭載Macに対応します。 |
| Android Studio | Hedgehog（2023.1）以降 | Androidのビルド時のみ必要です。 |
| JDK | 21 | AndroidビルドとCIで使います。 |
| Android | API 26以上 | プラグインはAPI 37でコンパイルされ、対象SDKはアプリ側で設定します。 |

## 手順1 — パッケージを追加

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

次のものがインストールされます。

- TypeScript SDK（`dist/esm/`）
- CLI（`cli/index.js`、`native-update`コマンドとして公開）
- Androidソース（`android/src/main/`、CapacitorのGradleプラグインが自動で検出）
- iOSソース（`ios/Plugin/`、`NativeUpdate.podspec`から参照）

## 手順2 — ネイティブプロジェクトを同期

```bash
npx cap sync
```

このコマンドで以下を行います。

- プラグインの`manifest-additions.xml`をAndroidの`AndroidManifest.xml`へコピー
- プラグインを`android/app/capacitor.build.gradle`へ追加
- `ios/App/Podfile`へpodの項目を追加
- Xcodeがインストールされている場合、iOSで`pod install`を実行

片方だけを同期する場合は`npx cap sync ios`または`npx cap sync android`を使います。

## 手順3 — iOS固有の設定

`cap sync`後にiOSのワークスペースを一度開きます。

```bash
cd ios/App && open App.xcworkspace
```

podはプロジェクトに追加されています。通常、ライブ更新機能のために`Info.plist`を変更する必要はありません。ただし**バックグラウンド更新**には次の機能とキーが必要です（詳しくは[iOSプラットフォームガイド](/platforms/ios)をご覧ください）。

- 機能：**Background Modes** → **Background fetch**と**Background processing**
- Info.plist：プラグインのタスクIDを含む`BGTaskSchedulerPermittedIdentifiers`配列

## 手順4 — Android固有の設定

`npx cap sync` はプラグインのモジュールを登録します。Android ビルド後に統合済みマニフェストを確認してください。バックグラウンド更新を有効にする場合は、`android/manifest-additions.xml` の任意のサービス設定を確認してホストアプリに追加する必要があります。プラグインは次の権限を使います。

- `INTERNET`（常に許可されます）
- `ACCESS_NETWORK_STATE`（ネットワークの状態を考慮したバックグラウンド更新用）
- `POST_NOTIFICATIONS`（Android 13以降で、バックグラウンド更新の通知を有効にした場合のみ）
- `FOREGROUND_SERVICE` はプラグインのマニフェストで宣言されます。現在のバックグラウンドワーカーは更新の有無を確認するだけで、バンドルをダウンロードしません。統合後のホストアプリのフォアグラウンドサービス宣言が、実際の動作に合っているか確認してください。

ビルド後に`android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml`を確認してください。詳しい権限の確認は[Androidプラットフォームガイド](/platforms/android)にあります。

## 手順5 — インストールを確認

アプリのエントリーポイントに確認用の呼び出しを追加します。

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

アプリを実行します。

```bash
npx cap run ios     # or: npx cap run android
```

成功した場合は`[native-update] initialized? false`と表示されます。まだ`initialize()`を呼んでいないため`false`です（[クイックスタート](/getting-started/quick-start)で行います）。代わりに「Plugin not implemented on android/ios」と表示された場合、ネイティブソースが取り込まれていません。`npx cap sync`を再実行し、ネイティブのビルドをクリーンにしてください（Androidは`./gradlew clean`、iOSは`Product → Clean Build Folder`）。

## 手順6 — CLIをグローバルに入れる（任意）

CLIは`native-update`パッケージに含まれ、手順1の後すぐに`npx native-update <command>`として実行できます。グローバルのコマンドが必要なら次を使います。

```bash
yarn global add native-update
# or: npm install -g native-update

native-update --help
```

[クイックスタート](/getting-started/quick-start)ではCLIで署名キーを作り、最初のバンドルを作成します。

---

## よくあるインストールエラー

### 「Plugin not implemented on android」

`npx cap sync android`を実行し、Android Studioで**Build → Clean Project**、**Build → Rebuild Project**を選びます。それでも失敗する場合は`android/app/build.gradle`を開き、`implementation project(':native-update')`があるか確認してください。通常はCapacitorのGradleプラグインが自動で追加します。

### 「Plugin not implemented on ios」

`cd ios/App && pod install --repo-update`を実行します。Apple Silicon搭載Macでアーキテクチャーのエラーが出る場合は、`arch -x86_64`を付けて再実行してください。

### 「Cannot find module 'native-update' or its corresponding type declarations」

TypeScriptサーバーを再起動します。VS CodeではCmd+Shift+Pを押し、**TypeScript: Restart TS Server**を選びます。パッケージには`dist/esm/index.d.ts`があり、`package.json`の`types`フィールドから読み込まれますが、エディターのキャッシュが遅れることがあります。

### インストール時の`peerDependencies`警告

`native-update` v5には`@capacitor/core ^9.0.0`が必要です。以前のCapacitorメジャーバージョンを使っている場合、先に`npx @capacitor/cli@latest migrate`でネイティブシェルをアップグレードしてください。

### バンドルサイズが気になる場合

パッケージは小さく、縮小後は60 KB未満です。ツリーシェイキングにも対応します。使うものだけをインポートすればよく、別の軽量版はありません。

---

## 次の手順

- **[クイックスタート](/getting-started/quick-start)** — 最初のOTA更新を5分で設定します（うち約3分はネイティブビルドツールのダウンロードです）。
- **[CLIリファレンス](/reference/cli/overview)** — `keys generate`、`bundle create`、`bundle sign`の説明。
- **[バックエンドの概要](/backend/overview)** — ホスト型サービスと独自サーバー。

---

<div className="nu-author-card">
Native Updateチームが保守しています。不具合やわかりにくい手順があれば、<a href="https://nativeupdate.aoneahsan.com/contact">お知らせください</a>。
</div>
