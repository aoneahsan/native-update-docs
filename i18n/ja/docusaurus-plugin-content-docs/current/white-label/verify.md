---
sidebar_position: 5
title: ホワイトラベルライセンスを確認する
description: すべてのホワイトラベル環境は、決まったURLでライセンスファイルを公開します。キーまたはドメインでライセンスサービスに問い合わせる方法を説明します。
keywords: [Native Updateライセンスを確認, ホワイトラベルライセンスファイル, well-knownライセンスJSON, ライセンスキーの照合]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# ホワイトラベルライセンスを確認する

[確認ページ](https://nativeupdate.aoneahsan.com/verify-license)にライセンスキーまたはドメインを入力してください。当社のライセンスサービスが照合します。

## ライセンスファイル

すべてのホワイトラベル環境は、各ドメインで2つのファイルを公開します。

- `/.well-known/nativeupdate-white-label-license.json`
- `/.well-known/nativeupdate-white-label-license.pdf`：公開証明書

JSONにはライセンスが記載されているため、ドメインから照合できます。

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Your company",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

デプロイ時に当社が両方のファイルを配置します。お客様による作業は不要です。

## 照合でわかること

| キーで照合 | 意味 |
|---|---|
| 有効なライセンス | キーに対応するライセンスが有効 |
| 発行済み、設定中 | 支払い済みで、環境を設定中 |
| 失効済み | ライセンスはどのドメインも対象にしていない |
| 該当するライセンスなし | ライセンスメールでキーを確認してください |

| ドメインで照合 | 意味 |
|---|---|
| ライセンス済みドメイン | ドメインが有効なライセンスファイルを公開している |
| 別のドメイン向けのライセンス | ファイルに記載されたライセンスの対象に、このドメインが含まれていない |
| ライセンスファイルなし | 上のURLにファイルがない |
| ドメインが応答しない | 制限時間内にHTTPSで応答しなかった |

照合結果に表示するのは、キー、利用会社名、ドメイン、ライセンスの対象、日付などの公開情報だけです。メールアドレスや料金は表示しません。

## 環境内での確認

環境は起動時と再び前面に出たときに自身のキーを確認します。タイマーによる定期確認はしません。ライセンスが失効しているか、ドメインが対象外の場合、ダッシュボードに「このライセンスは有効ではありません」と確認ページへのリンクが表示されます。データは削除されません。当社のサービスに接続できなければ、環境は動き続け、次回起動時に再確認します。
