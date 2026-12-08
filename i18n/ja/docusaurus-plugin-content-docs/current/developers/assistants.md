---
title: Claude、ChatGPT、Claude Code、Cursorを接続する
sidebar_label: AIアプリ（MCP）
description: MCPを通じてAIアプリをNative Updateに接続し、選んだ権限の範囲でリリースの確認や配信率の変更を行えます。削除にはあなたの承認が必要で、接続解除するとアクセスはすぐに止まります。
topics: [developers, mcp, ai, oauth]
keywords: [native-update mcp, Claude connector Native Update, ChatGPT MCP OTA, Claude Code MCP Capacitor, Cursor MCP Native Update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Claude、ChatGPT、Claude Code、Cursorを接続する

**Native UpdateのMCPサーバーは`https://nativeupdatebe.aoneahsan.com/mcp`です。** このアドレスをClaude、ChatGPT、Claude Code、Cursorに追加します。Native Updateのサインイン画面が開いたらサインインし、そのアプリに許す操作を選んでください。接続後は「Checkoutアプリの4.2.1は何%まで配信された？」「4.2.2のstaging配信を一時停止して」のように、自然な言葉で操作できます。

ここで接続するのは、自分で使っているAIアプリです。ダッシュボード内のリリースノート作成機能やドキュメントアシスタントとは別です。[AIアシスタントと音声入力](/dashboard/ai-assistants)を参照してください。

## アドレスを追加する {#add}

### Claude {#claude}

1. Claudeの**Settings**から**Connectors**を開きます。
2. **Add custom connector**を選び、名前をNative Updateにしてアドレスを貼り付けます。
3. **Connect**を選びます。Native Updateが開くので、サインインしてClaudeに許す操作を選びます。
4. チャットのツールメニューからNative Updateを有効にします。

### ChatGPT {#chatgpt}

1. ChatGPTの**Settings**から**Apps and Connectors**を開きます。
2. **Advanced settings**で**Developer mode**を有効にします。
3. **Create**を選び、Native Updateという名前とアドレスを入力し、**OAuth**を選びます。
4. **Connect**を選び、Native UpdateにサインインしてChatGPTに許す操作を選びます。

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

Claude Codeで`/mcp`を入力し、`native-update`から**Authenticate**を選びます。ブラウザーでNative Updateが開きます。

### Cursor {#cursor}

`~/.cursor/mcp.json`、またはプロジェクトの`.cursor/mcp.json`に次を追加します。

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

**Cursor Settings**から**MCP**を開き、`native-update`の横にある**Connect**を選びます。

## 許可画面 {#consent}

どのアプリも、ダッシュボードの`nativeupdate.aoneahsan.com/oauth/consent`に進みます。そこには接続を求めるアプリ、接続後の戻り先、アプリの登録日時が表示されます。許す操作にチェックを入れ、後で識別できる接続名を付けて**Connect**を選びます。新しい接続ごとにメールで通知します。要求は10分で期限切れになるため、その場合はAIアプリからやり直してください。

| 権限 | 許可されること |
|---|---|
| `account:read` | 氏名、プラン名、使用量の確認 |
| `apps:read` | アプリとそのチャネルの確認 |
| `builds:read` | ビルド、配信率、デバイス数の確認 |
| `keys:read` | アプリキーの名前と制限の確認。キー自体は見られません |
| `apps:write` | アプリの作成と設定変更 |
| `builds:write` | バンドルのアップロード、ビルドの昇格、配信率の拡大・縮小・一時停止 |
| `keys:write` | アプリキーの制限または失効。新しいキーはダッシュボードだけに表示されます |
| `builds:delete` | ビルド削除の承認依頼 |
| `apps:delete` | アプリ削除の承認依頼 |

アプリには、許可した権限に対応するツールだけが表示されます。読み取り専用の接続に書き込みツールは表示されず、必要な権限なしでツールを呼ぶと`scope_required`が返ります。

| ツール | 必要な権限 |
|---|---|
| `whoami`、`get_confirmation` | `account:read` |
| `list_apps`、`get_app` | `apps:read` |
| `create_app`、`update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`、`get_build` | `builds:read` |
| `change_rollout`、`promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

一覧は1回につき最大50件を返し、続きはカーソルで取得できます。変更操作は接続ごとに1分あたり10回までです。

## AIアプリがアクセスできないもの {#never}

- 請求設定、支払い方法、チーム、メールアドレス、二段階認証。プラン名は読み取れます。
- アクセストークン、アプリキー、署名鍵、Webhookシークレット、リカバリーコード。新しいアプリキーはダッシュボードにだけ表示されます。
- チーム経由でアクセスできるアプリや、ほかの人のアカウント。
- あなたの承認を得ていない削除。

リリースノートやアプリ名はアカウントからのテキストとして渡され、AIアプリへの指示として扱われません。

## 削除にはあなたの承認が必要 {#deletes}

AIアプリは単独で何も削除できません。`prepare_delete_app`、`prepare_delete_build`、`prepare_revoke_key`は削除の**準備**だけを行い、`nativeupdate.aoneahsan.com/developers/confirm/<ref>`へのリンクと、削除対象のプレビューを返します。リンクを開いて内容を確認し、承認または拒否してください。アプリの削除では、名前を正確に入力する必要があります。10分以内に承認されなければ何も起こりません。

アプリは`get_confirmation`で結果を確認できます。状態は`waiting`、`done`、`declined`、`expired`、または別の方法ですでに削除された場合の`gone`です。未決の要求は**AI connections**ページの**Waiting for your yes**にも表示されます。

## 接続を解除する {#disconnect}

**AI connections**には接続済みのアプリが一覧表示され、確認・変更・削除依頼できる範囲が分かります。**Disconnect**を選ぶと、そのアプリのアクセスは即時に終了します。次の要求には`401`が返り、保存されたサインインは無効になり、承認待ちの削除依頼も期限切れになります。必要になれば上記の手順で再接続できます。解除した接続の枠はプラン上で空きます。

## MCPクライアントの作者向け {#protocol}

- 通信方式：Streamable HTTP、`POST /mcp`。
- 認可：OAuth 2.1、PKCE付き認可コード方式（`S256`のみ。`plain`は拒否）、公開クライアント（`token_endpoint_auth_method: none`）。
- 検出：[`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp)がリソースと認可サーバーを示し、[`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server)がエンドポイントを列挙します。未認証の呼び出しは、リソースメタデータを指す`401`を返します。
- Dynamic Client Registration：`POST https://nativeupdatebe.aoneahsan.com/oauth/register`。登録だけでは何も許可されません。人が許可画面で承認する必要があります。
- スコープ：上記の九つに加え、ツールの権限を増やさず、再認証なしで接続を維持する`offline_access`があります。
- トークン：アクセストークンの有効期間は10分、更新トークンは30日です。ローテーション済みの更新トークンを再利用すると、接続全体が切断されます。
