---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Native Update 3.4.0 کے ریلیز نوٹس: Public Management API پر ایپ کی مکمل lifecycle، all_apps ٹوکن کا دائرہ اور نئی CLI کمانڈز۔"
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0، 23 جولائی 2026 کو npm پر شائع ہوا۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [3.4.0] - 2026-07-23

### اضافہ

- **Public Management API پر ایپ کی مکمل lifecycle۔** بنڈلز کے علاوہ `/api/public/v1` اب **ایپس** بناتا، بدلتا اور حذف کرتا ہے؛ ایپ کی **API کلیدیں** سنبھالتا ہے (فہرست، بنانا، گھمانا، دوبارہ دکھانا، محدود کرنا، منسوخ کرنا، deprecated کرنا اور حذف کرنا؛ خفیہ قدر صرف بناتے، گھماتے یا دوبارہ دکھاتے وقت نظر آتی ہے)؛ **دستخطی کلید** سنبھالتا ہے (عوامی کلید اور fingerprint دکھانا، بنانا، گھمانا؛ نجی کلید سرور سے باہر نہیں جاتی)؛ اور نجی **keystore backup** محفوظ کرتا ہے (10 MB تک `.zip` اپ لوڈ/ڈاؤن لوڈ، صرف نجی رسائی، واپسی صرف API stream سے، عوامی URL کبھی نہیں)۔ اب CI یا agent ڈیش بورڈ کے بغیر شروع سے آخر تک ایپ تیار اور چلا سکتا ہے۔ مشین کے لیے تفصیل: <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json> (اب v1.1.0)، اور front matter کے بغیر Markdown نقل `/raw/*.md` پر، جس کی فہرست `/raw/manifest.json` میں ہے۔
- **`all_apps` ٹوکن کا دائرہ۔** رسائی کا ٹوکن اب **آپ کی ہر ایپ** تک پہنچ سکتا ہے، موجودہ اور بعد میں بننے والی دونوں، بجائے ایک مقررہ منتخب فہرست کے۔ خاص ایپس تک محدود ٹوکن سے نئی ایپ بنانے پر وہ ایپ خود اس کی فہرست میں شامل ہوتی ہے۔ `GET /token`، `all_apps` بتاتا ہے۔
- **حذف کرنے کی مزید دو اختیاری اجازتیں۔** `builds.delete` کے ساتھ ٹوکن کو `apps.delete` اور `keys.delete` دی جا سکتی ہیں؛ دونوں پہلے سے بند ہیں۔ متعلقہ اجازت کے بغیر ایپ یا کلید حذف کرنے پر `403 TOKEN_PERMISSION_DENIED` ملتا ہے۔ رسائی کے ٹوکن خود **صرف ڈیش بورڈ میں** سنبھالے جاتے ہیں؛ API سے بنائے، گھمائے یا حذف نہیں کیے جا سکتے۔
- **Build controls:** اپ لوڈ اور ترمیم پر `mandatory` flag؛ `BUILD_NOT_READY` روک، تاکہ اپ لوڈ جاب ختم ہونے سے پہلے build کو `active` نہ کیا جا سکے؛ اور فیصد کے ساتھ `enabled` سے ترسیل روکنا یا دوبارہ شروع کرنا (`0` ترسیل بند کرتا ہے)۔
- **نئی CLI کمانڈز** تمام کاموں کے لیے: `apps create|show|update|delete`، `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`، `apps signing show|create|rotate`، اور `apps keystore upload|info|download|delete`۔ `deploy` کی طرح توثیق `NATIVE_UPDATE_TOKEN` سے ہوتی ہے۔

### بیک اینڈ

- تعیناتی ضروری تھی: ایپ CRUD، API کلیدوں، دستخطی کلیدوں اور keystore backup کے لیے نئی public-plane روٹس اور controllers؛ keystore backup اور `all_apps` flag کی migrations؛ اور نئی `apps.delete` اور `keys.delete` اجازتوں کے لیے permissions seeder دوبارہ چلانا۔ 423 PHPUnit tests کامیاب ہوئے۔
