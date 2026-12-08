---
sidebar_position: 3
title: 更新を適用するタイミングの選び方
description: Native Updateバンドルを今すぐ適用する場合と次回起動時に適用する場合を比較し、バックグラウンドでの更新確認ができることを説明します。
keywords: [native-update更新タイミング, Capacitor OTA次回起動, applyUpdate, downloadUpdate, バックグラウンド更新確認]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 更新を適用するタイミングの選び方

Native Updateでは、バンドルの確認、ダウンロード、適用を別々に行います。AndroidとiOSの`sync()`はリリースの有無を確認するだけで、ダウンロードも適用もしません。`checkForUpdate()`が更新ありを返した後、いつインストールするかをアプリが決めます。

## 対応する二つの適用方法

| 方法 | 更新ありと分かった後のSDK呼び出し | 利用者からの見え方 |
|---|---|---|
| 今すぐ適用 | `downloadUpdate()`の後に`applyUpdate(bundle.bundleId)` | WebViewが新しいバンドルで再読み込みされ、メモリ上の作業状態は失われます。 |
| 次回起動時に適用 | `downloadUpdate()`の後に`set({ ...bundle, applyOn: 'next-start' })` | 現在の操作は続けられ、次のコールドスタートで新しいバンドルが読み込まれます。 |

多くのアプリには次回起動時の適用が穏やかです。ダウンロード中は進捗を示し、次回起動時に切り替わることを伝えてください。利用者が「今すぐ更新」を選んだ場合や緊急の修正では、ダウンロードと検証が終わったら即時に適用できます。その前に、再読み込みで失われる作業を保存してください。

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

同じ利用セッション中に適用するには、何が起こるかを利用者に示した後、`set()`の代わりに`await NativeUpdate.applyUpdate(bundle.bundleId)`を呼びます。

## `updateStrategy`の役割

設定の型には`updateStrategy`があり、古い例には`on-app-resume`や`manual`などの値が出てくることがあります。しかし現在のAndroidとiOSの`sync()`では、これらはプラットフォーム共通の自動インストール方針にはなりません。`updateStrategy`によってリリースが自動的にダウンロード、準備、適用されると想定しないでください。上記の明示的な呼び出しを使い、アプリで選んだタイミングをテストします。

## バックグラウンドでの確認

`enableBackgroundUpdates()`はOSの制限に従って更新確認を予約します。現在のAndroidとiOSのバックグラウンドワーカーは、更新の有無を通知するだけです。`autoInstall`を設定していても、Live Updateバンドルを事前にダウンロードしません。起動時や復帰時にフォアグラウンドで確認し、アプリからダウンロードと適用を判断する方法が引き続き有効です。

## 実際の選び方

1. 起動時または復帰時に`checkForUpdate()`を呼びます。
2. 更新があれば、状況に合う案内や進捗を表示します。
3. `downloadUpdate()`でダウンロードします。
4. 後で切り替えるなら`set({ ...bundle, applyOn: 'next-start' })`、予期したタイミングで今すぐ再読み込みするなら`applyUpdate()`を使います。
5. 更新後のアプリが正常に描画されたら`notifyAppReady()`を呼びます。これにより、起動失敗時のロールバックが正常起動とクラッシュを区別できます。

一連の流れは[OTA更新の仕組み](./how-ota-updates-work.md)、[Live Updateのメソッド](/reference/sdk/live-update/methods)、[Background Updateの概要](/reference/sdk/background-update/overview)を参照してください。

## 保守担当

[Native Updateチーム](/about)が`native-update`とこのページを保守しています。
