---
sidebar_position: 9
title: "新しい API アドレスへの移行"
description: "Native Update のサーバーは api.nativeupdate.com に移りました。以前のアドレスも引き続き応答します。アプリ、スクリプト、AI アプリで何をいつ変更するかを説明します。"
keywords: [native-update API アドレス, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# 新しい API アドレスへの移行

2026 年 12 月 24 日、サーバーを `https://api.nativeupdate.com` に移しました。以前の `https://nativeupdatebe.aoneahsan.com` もすべてのリクエストに応答し続けるため、昨年リリースしたアプリも今日の更新を受け取れます。

以前のアドレスは、いずれ停止したいと考えています。停止するのは、丸 1 か月間だれからも呼び出されなかった場合だけです。お使いのものがまだ呼び出していれば、ダッシュボードでお知らせします。

## 変わるもの、変わらないもの

| 設定する場所 | 以前 | 現在 |
|---|---|---|
| アプリの `serverUrl` | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`（使っている場合） | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` または `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| 管理 API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| AI アプリ（MCP） | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

アプリ ID、API キー、アクセストークン、署名鍵はそのままです。Webhook も変わりません。呼び出すのは Native Update 側で、署名の作り方も同じです。

## アプリ

`serverUrl` を変更します。`allowedHosts` を設定している場合は、同じリリースで変更してください。バンドルは、アプリが呼び出すアドレスからダウンロードされます。

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

次のストアリリースに含めるか、ライブアップデートで配信します。ライブアップデートの場合は、使用中ではなく次回の起動時に適用してください。`initialize()` の実行後は設定がロックされます。

更新しない人は以前のアドレスのままになり、これまでどおり動作します。

## スクリプトと CLI

サーバーを指定したことがなければ、`native-update` を更新するだけで完了です。CLI の既定値は新しいアドレスです。指定している場合は `NATIVE_UPDATE_SERVER` または `--server` を変更してください。以前のアドレスを指している間、CLI は stderr に 1 行出力します。解析している出力は変わりません。

## AI アプリ

Claude、ChatGPT、Cursor から Native Update を削除し、新しいアドレスで追加し直します。それぞれの手順は[AI アプリを接続する](../developers/assistants.md)にあります。

## 移行できたことを確認するには？

以前のアドレスからの応答には、必ず `Deprecation` ヘッダーと、新しいアドレスの同じパスを指す `Link` が付きます。新しいアドレスはどちらも送りません。
