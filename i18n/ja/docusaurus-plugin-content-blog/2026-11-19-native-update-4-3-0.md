---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Native Update 4.3.0のリリースノート。更新を確認するたびにSDKとそのバージョンを伝え、サーバーはそのSDKで動くバンドルだけを提供します。"
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0を2026年11月19日にnpmで公開しました。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

## [4.3.0] - 2026-11-19

更新プロトコルが要求元の SDK を識別します。同じライセンスとバックエンドを共有するネイティブ Android、Flutter、React Native SDK の基盤です（`docs/protocol/CLIENT-PROTOCOL.md`）。

### 追加

- **すべての更新確認で `X-Client-Sdk: capacitor` と `X-Sdk-Version` を送信**します（Web、Android、iOS）。サーバーはこの情報を使い、プラグインが実行できるビルドだけを提供します。
- 更新確認レスポンスに **`payloadType`** を追加しました。Capacitor アプリには `web_bundle` のみが提供されます。
- **CLI `deploy --payload-type <web_bundle|assets>`**（既定は `web_bundle`）と、管理 API アップロードの対応する `payload_type` フィールドを追加しました（OpenAPI 1.2.0）。

### サーバー

- ビルドに `payload_type` を記録します。`assets` ビルドは Capacitor や React Native クライアントには提供せず、Web バンドルはネイティブ Android、Flutter、iOS SDK に提供しません（`PAYLOAD_NOT_SUPPORTED`）。ヘッダー導入前のクライアントは Capacitor として扱うため、既存アプリは引き続き Web バンドルを受け取れます。
- 端末の記録に、報告された SDK とそのバージョンを保存します。
