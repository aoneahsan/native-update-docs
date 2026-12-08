---
title: 開発者向けNative Update
sidebar_label: 概要
description: アクセストークンとAPI、ClaudeやChatGPTなどのAIアプリ、独自サーバー向けWebhookを使い、ダッシュボードの外からアプリ、ビルド、段階的配信を操作します。
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [Native Update API, Native Update MCP, Native Update Webhook, OTA段階的配信の自動化, Capacitor OTA CI]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 開発者向けNative Update

**ダッシュボードでのリリース操作は、スクリプトやAIアプリからも実行でき、発生した出来事を独自サーバーですぐ受け取れます。** CIからバンドルをアップロードし、Claudeに4.2.1の配信状況を尋ね、ビルドの検証に失敗したらチームのチャットへ投稿できます。いずれもダッシュボードの**開発者エリア**で設定します。項目は**アクセストークン**、**AI接続**、**Webhook**です。

それぞれが扱えるのは、自分のアカウントが所有するアプリだけです。チームを通じて作業するアプリは含まれず、その所有者が設定します。

## 3つの方法 {#three-ways-in}

| やりたいこと | 使うもの | 説明 |
|---|---|---|
| CIやスクリプトからアップロード、公開、昇格、段階的配信を行う | アクセストークン（`nu_pat_…`）と公開管理API | [アクセストークン](/developers/access-tokens)、[API](/developers/api) |
| AIアプリにリリースを尋ねたり配信割合を変えてもらったりする | 選択した権限を持つMCP経由のAI接続 | [AIアプリ](/developers/assistants) |
| アップロード、配信変更、キー変更を自分のサーバーで受け取る | 署名シークレット付きのWebhook宛先 | [Webhook](/developers/webhooks) |

## 3つを守る仕組み {#guards}

- **秘密の値を再表示できるのはログイン直後だけです。** トークン、アプリキー、Webhook署名シークレットはGoogleログインから10分以内に限り再表示できます。2段階ログインが有効なら、認証アプリのコードも必要です。[2段階ログイン](/developers/two-step-sign-in)で説明しています。
- **削除は明示的に許可します。** アクセストークンは削除権限を選ばない限り、何も削除できません。AIアプリは削除を依頼するだけで、Native Updateで本人が承認します。
- **それぞれプランに上限があります。** 開発者エリアには、アクセストークン、1日あたりのAPIリクエスト（00:00 UTCにリセット）、Webhook宛先、AI接続の使用量と上限が表示されます。プランごとの数値は[料金ページ](https://nativeupdate.aoneahsan.com/pricing/)をご覧ください。

## 機械可読の情報 {#machine-readable}

- バックエンドのルートから生成するOpenAPI 3.1文書：[`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)とMarkdown版の[`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)。
- MCPの検出情報：[`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp)と[`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server)。
- 変更内容と日付：[開発者向け変更履歴](/developers/changelog)。
