---
title: "Public Management API"
sidebar_label: "API"
description: "Native Update کی Public Management API کا پتہ، درخواست کی توثیق اور حدیں، اور بیک اینڈ کی تیار کردہ OpenAPI 3.1 دستاویز۔"
topics: [developers, api, openapi]
keywords: [native-update openapi, native-update rest api, api/public/v1, ota upload api, rollout api]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Public Management API

**`https://nativeupdatebe.aoneahsan.com/api/public/v1` پر API آپ کی اپنی ایپس پر وہی کام کرتی ہے جو ڈیش بورڈ کرتا ہے:** ایپس بنانا اور بدلنا، بنڈل اپ لوڈ کرنا، ریلیز شائع اور promote کرنا، مرحلہ وار ترسیل چلانا، ایپ کلیدیں بنانا اور محدود کرنا، دستخطی کلید سنبھالنا اور keystore کا بیک اپ لینا۔ ہر درخواست کے ساتھ [رسائی کا ٹوکن](/developers/access-tokens) بھیجیں:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

مکمل رہنمائی Public API حصے میں ہے، اس لیے یہاں نہیں دہرائی گئی:

- [تعارف](/public-api/overview): دائرۂ رسائی، جواب اور خرابی کی ساخت، درخواستوں کی حدیں۔
- [Endpoints](/public-api/endpoints): ہر روٹ کے ساتھ `curl` کی مثال۔
- [قطار والی جابز](/public-api/async-jobs): اپ لوڈ `202` کیوں لوٹاتا ہے اور جاب کی پیش رفت کیسے دیکھیں۔

## OpenAPI دستاویز {#openapi}

بیک اینڈ اپنی روٹس کی فہرست سے OpenAPI 3.1 دستاویز بناتا ہے۔ روٹ اور دستاویز میں فرق ہو تو بیک اینڈ کا contract test ناکام ہوتا ہے۔ دستاویز عوامی ہے اور اسے دیکھنے کے لیے ٹوکن نہیں چاہیے:

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json): کلائنٹ جنریٹر، Postman یا AI کوڈنگ ایجنٹ کو دیں۔
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md): وہی operations، Markdown میں؛ پڑھنے یا پرامپٹ میں چسپاں کرنے کے لیے۔

ہر حذف کرنے والا operation اپنی مطلوبہ اختیاری اجازت کا نام بتاتا ہے، تاکہ اسکرپٹ درخواست سے پہلے جان سکے کہ اسے `403 TOKEN_PERMISSION_DENIED` تو نہیں ملے گا۔

## حدیں {#limits}

- **فی منٹ:** ہر endpoint پر 120 درخواستیں، اور فی گھنٹہ 30 اپ لوڈ۔ حد پار ہونے پر `Retry-After` کے ساتھ `429` ملتا ہے۔
- **فی دن:** آپ کے پلان کی روزانہ API درخواستوں کی حد، فی اکاؤنٹ شمار، 00:00 UTC پر دوبارہ شروع۔ ڈیولپر حصے میں آج کی تعداد دکھتی ہے؛ حد پوری ہونے پر دوبارہ شروع ہونے تک `429` ملتا ہے۔

## خرابیاں {#errors}

ہر operation کی ہر خرابی ایک ہی ساخت میں آتی ہے۔ اسکرپٹ میں `code` پڑھیں؛ کسی شخص کو `message` دکھائیں، کیونکہ اس میں اگلا قدم بتایا جاتا ہے۔

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

عوامی API جان بوجھ کر CORS headers نہیں بھیجتی۔ براؤزر اسے استعمال نہیں کر سکتا، کیونکہ براؤزر تک پہنچا ہوا ٹوکن پہلے ہی افشا ہو چکا ہوگا۔
