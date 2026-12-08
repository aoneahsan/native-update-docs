---
sidebar_position: 1
title: リリースチャネルを管理する
description: production、staging、beta、canaryなどのチャネルを使い、アプリのコードを変えずに利用者群ごとに異なるバンドルを配信する方法。
keywords: [native-updateチャネル, OTAリリースチャネル, Capacitor staging beta, native-update setChannel, OTA canaryリリース]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 手順：リリースチャネルを管理する

アプリを再ビルドせずに、`beta`の開発者、`staging`のQAチーム、`production`の一般利用者へ別々のバンドルを届けたいときに使うのがチャネルです。この手順は、[最初のOTA更新](/tutorials/first-ota-update)を一度完了したことを前提とします。

## 仕組み

チャネルはバンドルに付く文字列のラベルです。各デバイスには、その時点で一つのチャネルが設定されています。`/api/v1/updates/check`はそのチャネルで有効な最新バンドルだけを返し、別のチャネルには移りません。`staging`のデバイスが誤って`production`のバンドルを取得することはなく、逆も同様です。

組み込みのチャネル名はありません。よく使われる名前は次のとおりです。

| チャネル | 対象 | 配信頻度 |
|---|---|---|
| `production` | 一般利用者全員 | 安定版のみ |
| `staging` | QAチーム | 本番昇格前のリリース候補 |
| `beta` | ベータ版の利用を希望した人 | 毎週、または機能ごと |
| `canary` | 開発者と社内テスター | ビルドごと |

プラグインは名前をそのままの文字列として扱います。組織に合った名前を使えます。

## 手順1 — アプリのチャネルを登録する

ダッシュボード（独自サーバーなら管理画面）でアプリを開き、受け入れるチャネル名のJSON配列である`channels`フィールドを編集します。既定値は`["production"]`です。ほかのチャネルを追加します。

```json
["production", "staging", "beta", "canary"]
```

この一覧はアップロードを制限します。ダッシュボードの「Upload build」フォームでは、この配列からチャネルの選択肢を作ります。一方、デバイスは任意のチャネル文字列を要求できます。該当チャネルがない場合は`available: false`が返ります。

## 手順2 — ビルド時にチャネルを付ける

CLIの`bundle create`には`--channel`オプションがあります。既定値は`production`です。

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

チャネルはバンドルのメタデータJSONに記録されます。アップロード時にはこれを使ってバンドルを該当チャネルに登録し、ダッシュボードにそのチャネルの履歴として表示します。

## 手順3 — 実行中にデバイスのチャネルを切り替える

SDKの`setChannel()`でデバイスを別のチャネルへ移せます。

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // checks the new channel
```

新しいチャネルは次回以降の起動でも維持されます。`checkForUpdate()`は`beta`で対象となる最新バンドルを返します。そのチャネルに新しい有効なバンドルがなければ、`update.available`は`false`となり、デバイスは現在のバンドルを使い続けます。確認するだけではインストールされません。アプリの再読み込みが利用者にとって適切な時点で、明示的にダウンロードと適用を行ってください。

## 手順4 — チャネル選択画面を用意する

多くのアプリでは、チャネル選択を社内利用者にだけ公開します。典型的な実装は次のとおりです。

```ts
// Settings → "Developer" section, only visible to specific user roles.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // reloads the app
}
```

一般向けアプリでは、サーバー側のフラグ（機能フラグサービスやA/Bテストの仕組み）でチャネルを決め、利用者に切り替え画面を見せない方法もあります。その場合も、アプリのコードからフラグの値を`setChannel()`に渡す必要があります。

## 手順5 — 別のチャネルへ昇格させる

昇格とは、同じ成果物をより広い対象のチャネルへ登録することです。二つの方法があります。

**再アップロード。** 同じソースツリーから`bundle create --channel production`を実行し、署名してアップロードします。簡単ですが、メタデータ内の時刻が変わるためバンドルのハッシュも異なり、監査記録の比較が少し難しくなります。

**ダッシュボードでチャネルを付け直す。** 一部のバックエンド（ホスト型サービスを含む）には、再ビルドせずにビルドの行を新しいチャネルへコピーする`promote`エンドポイントがあります。ホスト型SaaSのダッシュボードでは、Build画面に「Promote to production」ボタンがあります。成果物のバイト列が完全に同じままなので、厳密な監査が必要な環境に向いています。

## よくある問題

**誤ったチャネルに残る。** 利用者が`beta`に参加した後、離脱した場合です。`setChannel('production')`でチャネルはすぐ変わりますが、別のバンドルを適用するまで現在のバンドルは動き続けます。対象となる`production`バンドルがないときは、切り替え後に`NativeUpdate.reset()`でアプリ本体に同梱されたバンドルへ戻し、それから`production`で更新を確認してください。

**APIキーとチャネルが合わない。** バックエンドによってはAPIキーを特定のチャネルに限定します（ホスト型サービスの既定では限定しません）。その場合、production専用キーを使うデバイスが`staging`にいると、`check`に失敗します。すべてのチャネルを許可する、アプリごとのAPIキーを使ってください。[API契約 → APIキーの要件](/backend/api-contract#api-key-requirements)を参照してください。

**チャネル名の入力ミス。** `Beta`と`beta`は異なります。設定、ダッシュボード、CLI、SDKのどこでも大文字と小文字を区別します。小文字に統一すると扱いやすくなります。

## 確認方法

テストデバイスを`staging`に切り替えた後、ログを確認します。

```bash
adb logcat | grep native-update    # Android
# or Console.app filter on the iOS device

# You should see:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

リクエストに`channel=production`と表示される場合、`setChannel()`の変更が保存されていません。`await`を使っているか、その前に周辺のコードがエラーで中断していないかを確認してください。

## 関連資料

- [問題のあるバンドルから復旧する](./roll-back-bundle.md) — ほかの利用者群に影響を与えず、対象チャネルへの配信を止めます。
- [SDKリファレンス → Live Update → メソッド → setChannel](/reference/sdk/live-update/methods#setchannel) — メソッドの完全なシグネチャ。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
