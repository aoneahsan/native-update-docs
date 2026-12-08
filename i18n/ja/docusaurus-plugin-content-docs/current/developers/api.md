---
title: 公開管理API
sidebar_label: API
description: Native Updateの公開管理APIのURL、認証と上限、バックエンドのルートから生成するOpenAPI 3.1文書を説明します。
topics: [developers, api, openapi]
keywords: [Native Update OpenAPI, Native Update REST API, api/public/v1, OTAアップロードAPI, 段階的配信API]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 公開管理API

**`https://nativeupdatebe.aoneahsan.com/api/public/v1`のAPIでは、自分のアプリに対してダッシュボードと同じ操作ができます。** アプリの作成と編集、バンドルのアップロード、ビルドの公開・昇格・段階的配信、アプリキーの作成と制限、署名キーの管理、キーストアのバックアップに対応します。呼び出しごとに[アクセストークン](/developers/access-tokens)を送ります。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

詳しい説明は公開APIの節にあるため、ここでは繰り返しません。

- [概要](/public-api/overview)：権限範囲、レスポンスとエラーの形式、レート制限。
- [エンドポイント](/public-api/endpoints)：すべてのルートと`curl`の例。
- [キューに入るジョブ](/public-api/async-jobs)：アップロードが`202`を返す理由とジョブの追跡方法。

## OpenAPI文書 {#openapi}

バックエンドは自身のルート一覧からOpenAPI 3.1文書を生成します。ルートと文書が一致しない場合、契約テストによってバックエンドのビルドが失敗します。文書は公開されており、トークンは不要です。

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)：クライアント生成ツール、Postman、AIコーディングエージェントで利用できます。
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)：同じ操作をMarkdownで読み、プロンプトに貼り付けられます。

削除操作ごとに必要な任意付与の権限が記載されています。スクリプトから呼び出す前に、`403 TOKEN_PERMISSION_DENIED`になるかどうか確認できます。

## 上限 {#limits}

- **1分あたり：** 各エンドポイントで120リクエスト、アップロードは1時間に30件。超えると`Retry-After`を付けて`429`を返します。
- **1日あたり：** プランで定めるAPIリクエスト数をアカウント単位で数え、00:00 UTCにリセットします。開発者エリアで本日の件数を確認できます。上限を超えるとリセットまで`429`を返します。

## エラー {#errors}

すべての操作で、エラーは同じ形式です。スクリプトでは`code`を読み、利用者には次に行うことを示す`message`を表示してください。

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

公開APIは意図的にCORSヘッダーを返しません。ブラウザーにトークンが届いた時点で秘密情報が漏れているため、ブラウザーからは呼び出せません。
