---
sidebar_position: 4
title: CodePushから移行する
description: Microsoft CodePush（App Center）からnative-updateへの実践的な移行手順。用語と機能の対応、移行中の並行運用、見落としやすい注意点を説明します。
keywords: [CodePush移行, native-updateとCodePushの比較, App Center終了時の移行, Capacitor CodePush代替, react-native-code-push移行]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 手順：CodePushから移行する

Microsoftは2025年3月31日にApp Centerを終了しました。本番環境でCodePushを使っていたなら、すでに移行が必要です。この手順では、`native-update`への置き換えを説明します。多くはAPI呼び出しの変更と新しいバックエンドへの切り替えですが、開始前にバンドル署名の違いを理解してください。

## このガイドの対象

`cordova-plugin-code-push`またはCapacitor向けラッパーでCodePushを使うCapacitor・Cordovaアプリを、OTA更新を止めずに移行する場合が対象です。`react-native-code-push`を使うReact Nativeアプリはバンドル形式が異なるため、別の移行手順が必要です。ただし以下の機能対応は参考になります。

CodePushを主に分析機能やstagingへの配信に使っていた場合、このガイドだけでは足りません。対応する機能は`native-update`にもありますが、バックエンドとチャネルの資料も詳しく読んでください。

## 用語と機能の対応

| CodePushの機能 | `native-update`での対応 |
|---|---|
| Deployment（`Staging` / `Production`） | チャネル（`staging` / `production`）。 |
| Deployment key | APIキー（アプリごとに一つ。すべてのチャネルで使用）。 |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`の後、`downloadUpdate()`と`set({ ...bundle, applyOn: 'next-start' })`または`applyUpdate()`を呼びます。ネイティブの`sync()`は確認のみです。 |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`。 |
| `codePush.allowRestart()` / `disallowRestart()` | 現在は同じ機能を公開していません。[SDKリファレンス → Core](/reference/sdk/core/lifecycle)を参照。 |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`。 |
| 必須更新 | バンドルの`mandatory`真偽値。ダッシュボードまたはアップロードAPIで設定します。 |
| Rollouts（配信率） | 各ビルドの`Rollout %`。 |
| 問題のある配信を止める | `Rollout %`を`0`にするか`Is Active`を無効にし、新規配信を止めます。すでにインストールしたデバイスには、ローカルでの復旧か修正版リリースが必要です。[問題のあるバンドルから復旧する](./roll-back-bundle.md)を参照。 |
| Diff packages | 差分パッチ。変更部分だけを送り、適用できなければ完全なバンドルへ切り替えます。 |
| 署名（CodePushでは省略可能） | `native-update`では必須。下の手順3を参照。 |

## 手順1 — バックエンドを用意する

`native-update`のバックエンドを選びます。詳しい比較は[バックエンドの概要](/backend/overview)にあります。

[nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com)のホスト型サービスは、サービスとしてのCodePushに最も近い選択肢です。Freeプランと有料プランがあり、サーバーの運用は不要です。

データを自分で管理したい場合は、[API契約](/backend/api-contract)を実装する独自サーバーを使えます。

テスト環境に最小限の契約が必要なら、`example-apps/node-express/`のExpressひな形が候補です。

登録またはデプロイ後、ダッシュボードでアプリを作成し、サーバーが発行した`app_id`のUUIDと作成時に一度表示されるAPIキーをコピーします。このUUIDは`capacitor.config.ts`のネイティブパッケージ識別子とは異なります。

## 手順2 — CodePushと並行して`native-update`を入れる

```bash
yarn add native-update
npx cap sync
```

この時点では`cordova-plugin-code-push`（または使用中のCapacitorラッパー）を残します。手順6で削除します。テスト中に両方をインストールしても、保存する状態は共有しません。

## 手順3 — 署名鍵を生成する

CodePushの署名は任意で、多くのチームは使っていませんでした。`native-update`は署名を要求します。バンドルに`.sig`ファイルを添え、SDKは署名がない、または正しくないバンドルを拒否します。鍵ペアを作ります。

```bash
npx native-update keys generate --type rsa --size 4096
```

`keys/private-*.pem`はCIのシークレット管理領域に保存します。`keys/public-*.pem`の内容を`native-update.config.js`へコピーします。`keys/private-*.pem`を`.gitignore`にも追加してください。

規制対象の業界や、ストアの企業向け契約でコード署名が必要な場合、必須の署名は安全性を高めます。ただし、従来のビルドパイプラインにはなかった手順が一つ増えます。

## 手順4 — 呼び出し箇所を置き換える

多くのCodePush連携で使われる二つのメソッドは、次のように変わります。

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

更新の流れが変わります。ネイティブの確認処理は、同じ呼び出しでダウンロードやインストールをしません。CodePushの呼び出し箇所をすべて見直し、いつダウンロード・適用するか決めてください。戻り値の形式も異なります。[SDKリファレンス → Live Update → 型](/reference/sdk/live-update/types)を参照してください。

### `sync`オプションの対応

| CodePushのオプション | `native-update`での対応 |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | ダウンロード後に`applyUpdate(bundle.bundleId)`を呼びます。アプリが再読み込みされます。 |
| `installMode: InstallMode.ON_NEXT_RESTART` | ダウンロード後に`set({ ...bundle, applyOn: 'next-start' })`を呼びます。 |
| `installMode: InstallMode.ON_NEXT_RESUME` | ネイティブの`sync()`に自動対応するものはありません。アプリの復帰イベントを処理し、その時点で適用します。 |
| `mandatoryInstallMode` | アップロード時に設定するバンドルの`mandatory: true`。 |
| `updateDialog` | 提供されません。ReactやVueなどで画面を作り、確認時に`checkForUpdate()`、承諾後に`downloadUpdate()`を呼びます。 |

## 手順5 — 最初のバンドルをビルド、署名、アップロードする

CodePushの`code-push release ...`では、一つのコマンドでバンドル化とアップロードを行いました。`native-update`では署名を挟むため、手順が分かれます。

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
# Upload via dashboard, or POST to /api/v1/bundles/upload — see API Contract.
```

CIでの自動化は[CI/CD連携（GitHub Actions）](./ci-cd-github-actions.md)を参照してください。例では三つの手順とアップロードを自動化しています。

## 手順6 — 並行運用してからCodePushを削除する

切り替え時は次の順が安全です。

1. `cordova-plugin-code-push`と`native-update`を両方入れたアプリストア版を公開します。この時点ではCodePushが有効なOTA経路で、`native-update`は更新を確認・ダウンロードしません。
2. 開発・stagingの対象群だけを`native-update`へ切り替えます。新しい経路から更新を受け、CodePush側の配信はその群に対して一時停止します。
3. 約1週間、クラッシュ率、インストール成功率、ロールバック率をCodePushの過去の値と比較します。
4. 問題がなければ、`checkForUpdate()`、`downloadUpdate()`と`set({ ...bundle, applyOn: 'next-start' })`または`applyUpdate()`を使うアプリストア版を公開します。CodePushの呼び出しは削除し、プラグインだけは動かさず残します。
5. さらに約2週間、更新の遅い利用者を待ってから、CodePushプラグイン自体を削除した版を公開します。

最初の段階で二つのプラグインを入れても衝突しません。それぞれが別のファイル保存領域を使います。移行中はバンドルの保存容量が重複しますが、CodePushプラグインを削除すると回収されます。

## 見落としやすい点

**App Center / CodePushのDeployment keyはそのまま移せません。** CodePushは`Staging`と`Production`に別々のキーを発行します。`native-update`の既定では、アプリごとに一つのキーを全チャネルで使います。チャネル別のキーが必要ならissueを登録してください。スキーマは対応できますが、ダッシュボードの画面はまだ用意されていません。

**二つの`sync()`は処理内容が違います。** CodePushは一回の呼び出しでダウンロードと適用までできました。AndroidとiOSの`native-update.sync()`は確認だけです。続けて`downloadUpdate()`と`set({ ...bundle, applyOn: 'next-start' })`を使うか、すぐに再読み込みしたい場合は`applyUpdate()`を呼びます。切り替え時に旧CodePushの全呼び出し箇所を調べてください。

**差分配信には完全版の代替経路があります。** サーバーにデバイスの現行バージョンが残り、適合する`NUDELTA/1`パッチがあれば、Native Updateはそれを取得・検証してバンドルを再構成します。それ以外は完全なZIPを取得します。削減できるデータ量はバージョン間の変更内容によります。

**必須更新にもアプリ側の流れが必要です。** CodePushは`sync({mandatoryInstallMode: IMMEDIATE})`で必須更新を強制できました。Native Updateは更新確認の結果にリリースの`mandatory`フラグを含めます。いつダウンロード・適用するか、再起動が必要な理由をどう伝えるかはアプリ側で決めます。ネイティブの`sync()`一回でインストールする同等機能はありません。

**CodePushにはWeb SDKがなく、`native-update`にはWeb向けの代替があります。** CapacitorアプリのPWA版をCodePushの対象外としていた場合、`native-update`のWeb実装では、同じコードからサービスワーカーの更新を知らせるAPIを使えます。[Webプラットフォームガイド](/platforms/web)を参照してください。

## 確認方法

並行運用の手順4の後、ログを確認します。

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

ダッシュボードのBuild画面では、対象群の更新確認後にダウンロード数とインストール数が増えます。CodePushがまだ同じ群に配信していても、実際にバンドルを適用するのはアプリ内で有効なコード経路だけです。

## 関連資料

- [最初のOTA更新](/tutorials/first-ota-update) — 各アプリで再現する一連の手順。
- [SDKリファレンス → Live Update → メソッド](/reference/sdk/live-update/methods) — 残りのCodePush呼び出しを置き換えるための一覧。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
