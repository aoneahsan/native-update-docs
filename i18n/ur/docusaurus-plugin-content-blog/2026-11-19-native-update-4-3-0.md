---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Native Update 4.3.0 کے ریلیز نوٹس: اپ ڈیٹ کی ہر جانچ اپنا SDK اور اس کا ورژن بتاتی ہے، اس لیے سرور صرف وہی بنڈل پیش کرتا ہے جو وہ SDK چلا سکے۔"
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0، 19 نومبر 2026 کو npm پر شائع ہوا۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [4.3.0] - 2026-11-19

اپ ڈیٹ protocol درخواست کرنے والے SDK کی شناخت کرتا ہے۔ اسی لائسنس اور بیک اینڈ والے مقامی Android، Flutter اور React Native SDKs کی بنیاد (`docs/protocol/CLIENT-PROTOCOL.md`)۔

### اضافے

- **ہر اپ ڈیٹ جانچ `X-Client-Sdk: capacitor` اور `X-Sdk-Version` بھیجتی ہے** (web، Android، iOS)۔ سرور صرف اسی پلگ اِن کے قابلِ نفاذ builds پیش کرتا ہے۔
- **جانچ کے جواب میں `payloadType`**؛ سرور کی فیلڈ، Capacitor ایپ کو صرف `web_bundle` ملتا ہے۔
- **CLI `deploy --payload-type <web_bundle|assets>`**؛ پہلے سے `web_bundle`، اور Management API اپ لوڈ میں برابر `payload_type` فیلڈ (OpenAPI 1.2.0)۔

### سرور

- builds میں `payload_type` ہوتا ہے۔ `assets` build کبھی Capacitor یا React Native client کو نہیں ملتا؛ web بنڈل مقامی Android، Flutter یا iOS SDK کو نہیں ملتا (`PAYLOAD_NOT_SUPPORTED`)۔ یہ ہیڈر نہ بھیجنے والے پرانے client کو Capacitor سمجھا جاتا ہے، اس لیے موجودہ ایپس کے web بنڈل جاری رہتے ہیں۔
- ڈیوائس ریکارڈ اطلاع دینے والے SDK اور اس کا ورژن رکھتا ہے۔
