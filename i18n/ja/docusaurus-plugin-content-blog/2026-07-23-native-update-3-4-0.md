---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Native Update 3.4.0のリリースノート。公開管理APIでのアプリ全体の管理、all_appsトークンの権限範囲、新しいCLIコマンド。"
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0を2026年7月23日にnpmで公開しました。全リリースの履歴は[変更履歴](/changelog)をご覧ください。

<!-- truncate -->

## [3.4.0] - 2026-07-23

### 追加

- **公開管理APIでアプリ全体を管理。** `/api/public/v1`では、ビルドに加えて**アプリ**の作成、編集、削除ができるようになりました。アプリの**APIキー**は、一覧表示、作成、ローテーション、表示、制限、失効、廃止予定化、削除に対応します。秘密の値を表示できるのは作成、ローテーション、明示的な表示のときだけです。**署名キー**は公開鍵とフィンガープリントの表示、作成、ローテーションに対応し、秘密鍵はサーバーの外へ出ません。非公開の**キーストアのバックアップ**は最大10 MBの`.zip`をアップロード・ダウンロードでき、公開URLを使わずAPI経由でのみ返します。これにより、CIやエージェントからダッシュボードを使わずにアプリを最初から設定・運用できます。機械可読の仕様は<https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json>（v1.1.0）、フロントマターを除いたMarkdown版は`/raw/*.md`、その索引は`/raw/manifest.json`です。
- **`all_apps`トークンの権限範囲。** 固定のアプリ一覧ではなく、現在所有するアプリと将来作成するアプリの**すべて**を対象にできます。個別のアプリに限定したトークンでアプリを作ると、新しいアプリがそのトークンに自動で追加されます。`GET /token`で`all_apps`を確認できます。
- **削除権限を2つ追加。** `builds.delete`に加え、トークンに`apps.delete`と`keys.delete`を付与できます（どちらも既定ではオフ）。対応する権限なしでアプリやキーを削除すると`403 TOKEN_PERMISSION_DENIED`を返します。アクセストークン自体は引き続き**ダッシュボードでのみ**管理し、APIから作成、ローテーション、削除することはできません。
- **ビルドの制御：** アップロードと編集時の`mandatory`フラグ、アップロードジョブが完了する前にビルドを`active`へ強制変更できない`BUILD_NOT_READY`の保護、配信割合（`0`で停止）に加え`enabled`による一時停止・再開。
- **新しいCLIコマンド：** `apps create|show|update|delete`、`apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`、`apps signing show|create|rotate`、`apps keystore upload|info|download|delete`。認証には`deploy`と同じ`NATIVE_UPDATE_TOKEN`を使います。

### バックエンド

- デプロイが必要です。アプリの作成・読み取り・更新・削除、APIキー、署名キー、キーストアのバックアップに対応する公開APIのコントローラーとルート、バックアップと`all_apps`フラグのマイグレーション、`apps.delete`と`keys.delete`用の権限シーダーの再実行が含まれます。PHPUnitの423件のテストが通過しました。
