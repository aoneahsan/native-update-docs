---
title: 開発者向け変更履歴
sidebar_label: 変更履歴
description: Native Updateの公開管理API、MCPサーバー、Webhook、2段階ログインに関する変更を新しい順に掲載します。
topics: [developers, changelog]
keywords: [Native Update APIの変更履歴, Native Update MCPの変更履歴, Native Update Webhookの変更履歴]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 開発者向け変更履歴

**開発者向け機能の変更を新しい順に掲載します。** プラグインとSDKのリリースには、別の[変更履歴](/changelog)があります。

## 2026-11-22 {#2026-11-22}

- リカバリーコードは、そのログインだけを信頼するようになりました。ダッシュボードと**新しい端末へ移行**は開けますが、秘密の値の表示、新しいリカバリーコードの作成、管理画面には認証アプリのコードが必要です。
- Webhookの送信が予期しない理由で失敗した場合も、理由を配信記録に残し、通常の予定に従って再試行します。試行回数が0のまま残ることはありません。
- MCPの認可が拒否された場合、同意画面にOAuthのエラー名を表示します。

## 2026-11-21 {#2026-11-21}

- Claude、ChatGPT、Claude Code、Cursor向けの**MCPサーバー**を`https://nativeupdatebe.aoneahsan.com/mcp`で公開しました。PKCE `S256`を使うOAuth 2.1、Dynamic Client Registration、Native Update独自の9つの権限を選べるダッシュボードの同意画面、削除時の確認があります。[AIアプリ](/developers/assistants)をご覧ください。
- **Webhook**にはStandard Webhooksの署名、ビルド・アプリ・アプリキーに関する12種類のイベント、再試行、一時停止、配信ログ、プライベートネットワークの宛先を防ぐ確認があります。[Webhook](/developers/webhooks)をご覧ください。
- **2段階ログイン**をすべてのアカウントに追加しました。認証アプリ、10個のリカバリーコード、任意で有効にできる7日間の信頼済みブラウザーを、ダッシュボードとNovaで利用できます。[2段階ログイン](/developers/two-step-sign-in)をご覧ください。
- **10分間の規則：** トークン、アプリキー、Webhook署名シークレットを再表示できるのはログインから10分以内だけです。2段階ログインが有効ならコードも必要です。[アクセストークン](/developers/access-tokens#ten-minute-rule)をご覧ください。
- バックエンドのルートから生成する公開管理APIの**OpenAPI 3.1**文書を追加しました。[`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)と[APIの説明](/developers/api)をご覧ください。
- アクセストークン、1日あたりのAPIリクエスト、Webhookの宛先、AI接続の**プラン上限**を開発者エリアで確認できます。
