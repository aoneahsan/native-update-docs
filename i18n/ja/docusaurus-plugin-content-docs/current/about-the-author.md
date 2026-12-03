---
sidebar_position: 99
slug: /about
title: Native Updateについて
description: Native UpdateはCapacitor、React Native、Flutter、Androidネイティブのアプリへ署名付きライブ更新を届けます。チームへの連絡方法とSDKのライセンスを説明します。
keywords: [Native Update, native-update, Capacitor OTA更新, React Native OTA, Flutter更新, Native Updateライセンス]
last_update:
  date: 2026-10-26
  author: Native Update team
---

# Native Updateについて

Native Updateは、対応するアプリへ署名付きライブ更新を届けます。変更のたびにストア審査を待つ必要はありません。ホスト型サービスにはダッシュボード、API、CLIがあり、バンドルをアップロードしてチャネルと割合を指定して配信できます。アプリは[Capacitorプラグイン](https://www.npmjs.com/package/native-update)、[React Native SDK](/frameworks/react-native)、[Flutter SDK](/frameworks/flutter)、AndroidネイティブSDKを通じて更新を受け取ります。CapacitorプラグインはAndroidとiOSに、ほかの3つのSDKは現時点ではAndroidに対応します。

ライブ更新で届けられるものには、ウェブ・JavaScriptバンドル、対応するアセット、対象となるサイドロード版AndroidアプリのFlutter Dartコードがあります。コンパイル済みのネイティブコードの変更には、引き続き新しいアプリのバイナリが必要です。

Native Updateチームがサービス、SDK、このドキュメントを開発・保守しています。

## お問い合わせ

| 内容 | 連絡先 |
|---|---|
| 質問、不具合、このドキュメントに足りない情報 | [お問い合わせページ](https://nativeupdate.aoneahsan.com/contact) |
| プランと料金 | [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) |
| パッケージ | [npmjs.com/package/native-update](https://www.npmjs.com/package/native-update) |

## ライセンス

バージョン4.1.2以降、`native-update`パッケージには、パッケージ内の`LICENSE`に記載された独自のNative Update Licenseが適用されます。自分で作るアプリに無料でインストールして利用し、Native Updateサービスまたは[公開された更新契約](/backend/api-contract)を実装した独自サーバーから更新を受け取れます。4.1.2より前に公開されたバージョンには、それぞれ公開時のライセンスが引き続き適用されます。ホスト型サービス、ダッシュボード、API、CLIの利用には[利用規約](https://nativeupdate.aoneahsan.com/terms)が適用されます。

Native Updateはオープンソースではありません。製品のソースコードは非公開で、このドキュメントサイトが公開リファレンスです。
