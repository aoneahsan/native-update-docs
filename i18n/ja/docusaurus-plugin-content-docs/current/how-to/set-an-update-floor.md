---
sidebar_position: 4.5
title: "最低バージョンを設定する"
description: "アプリの各プラットフォームが受け入れる最も古いバージョンを設定します。それを下回ると、アプリはまず自身を更新し、次にお知らせを表示します。ブロックモードでは、更新されるまで停止します。"
keywords: [アプリ 最低バージョン, capacitor 強制アップデート, 最低バージョン, 必須更新画面, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# 手順：最低バージョンを設定する

いつまでも更新されない端末があります。ストアの更新が Wi-Fi を待っている、ライブ更新が何度も失敗する、誰もストアを開かない、といった場合です。最低バージョンは、そうした端末のためのものです。アプリの各プラットフォームが受け入れる最も古いバージョンを指します。

これは最後の層です。ライブ更新と Play のアプリ内更新が先に働き、最低バージョンは取り残された端末にだけ作用します。設定するまで、アプリの動作は何も変わりません。

## 最低バージョンを下回った端末の動作

| タイミング | 動作 |
|---|---|
| 下回ってから最初の起動 | 端末が自身を更新します。Android では Play の即時更新を実行し、ライブ更新も確認します。猶予は 10 分で、その後アプリがお知らせを表示します。 |
| その後の起動ごと | もう一度更新を試し、お知らせに残りの起動回数を示します。 |
| そのうち 3 回目の起動 | 更新ログを付けたレポートを 1 回送信します。ブロックモードでは、アプリが「今すぐ更新」ボタンだけの全画面も表示します。 |
| 更新後 | 復帰の通知を 1 回送信し、レポートに「復帰」と表示されます。 |

アプリに戻っただけでは、起動として数えません。最低バージョンを読み取るのは、起動時とアプリに戻ったときで、端末がオンラインの場合だけです。タイマーは使いません。ブラウザー拡張機能では、起動回数の代わりに日数を数えます。既定は 7 日です。Web アプリは自動的に更新されるため、最低バージョンを下回ることはありません。

## 1. お知らせとブロック画面を作る

判断はプラグインが行い、表示はアプリが行います。`checkUpdateFloor()` が判定を返すので、画面の言葉と色はアプリのものをそのまま使えます。

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### デスクトップアプリとブラウザー拡張機能 {#desktop-and-extensions}

Tauri アプリとブラウザー拡張機能には、専用のパッケージ [`native-update-client`](https://www.npmjs.com/package/native-update-client) があります。Capacitor は不要です。適切なタイミングで最低バージョンを読み取り、何を表示すればよいかを返します。

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

Tauri での設定方法とすべてのオプションは、[パッケージの README](https://www.npmjs.com/package/native-update-client) にあります。

## 2. 最低バージョンを設定する

ダッシュボードでアプリを開き、**最低バージョン** → **最低バージョンを設定**の順に進みます。最低バージョンを入力してください。バージョンコードはバージョンの 2 番目の数字から提案され、`1.16.0` なら `16` になります。別の数え方をしている場合は変更してください。

まずは**監視とレポート**から始めてください。更新できない端末がお知らせを表示してログを送信するだけで、何もブロックしません。古いバージョンを止める必要があるときに、**監視とブロック**へ切り替えます。ターミナルや CI からは次のように設定します。

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. レポートを読む

**更新できない端末**には、起動回数を使い切っても最低バージョンを下回っている端末が並びます。各レポートには、その端末の直近 50 回の更新の試行と結果、バージョン、OS、端末のモデルが含まれます。端末は匿名のラベルで示され、名前、アカウント、位置情報は送信されません。メールはアプリごとに 1 日 1 通までです。

## ブロックモードを有効にする前に

- 先に新しいバージョンを公開してください。最低バージョンが最新リリースより高いと、更新先のない端末が停止します。
- ブロックモードにはストアのページが必要です。画面にある唯一のボタンがそのページを開きます。Android では空欄でもかまいません。その場合はアプリの Play の掲載ページを使います。
- ブロックするのはアプリ自身です。つまりこれはサポートのための手段であり、セキュリティの境界ではありません。データを守る確認処理はサーバー側に残してください。

## 対応しているアプリ

| アプリ | 必要なもの |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 以降 |
| Tauri とブラウザー拡張機能 | `native-update-client` 1.0.0 以降 |
| Flutter、React Native、ネイティブ iOS | SDK 1.4.0 以降 |
| ネイティブ Android | SDK 1.3.0 以降 |
| Web | 不要：Web アプリは自動的に更新されます |

Capacitor 8 のアプリでは、Capacitor 9 と `native-update` 5 に移行すると使えるようになります。

## 関連資料

- [問題のあるバンドルから復旧する](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [ネイティブ Android](/frameworks/native-android#update-floor) · [ネイティブ iOS](/frameworks/native-ios#update-floor)

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
