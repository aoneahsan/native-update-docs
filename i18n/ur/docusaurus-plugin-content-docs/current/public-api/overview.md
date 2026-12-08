---
sidebar_position: 1
title: "Public API — تعارف"
description: "ذاتی access token کے ذریعے HTTP سے اپنی ایپس، builds اور releases سنبھالیں۔ CI، script یا AI agent سے dashboard والے کام کریں۔"
keywords: [native-update public api, access token, ota deploy api, ci deploy capacitor, native update rest api]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Public Management API

Dashboard کے کام — ایپ بنانا اور ترتیب دینا، API keys بنانا اور بدلنا، signing key سنبھالنا، بنڈل اپ لوڈ یا شائع کرنا، دوسرے چینل میں منتقل کرنا، rollout بدلنا اور keystore backup — HTTP API سے بھی ہو سکتے ہیں۔ اس سے CI، script یا AI agent کے ذریعے ایپ کا پورا سلسلہ چلائیں۔

**بنیادی URL:** `https://nativeupdatebe.aoneahsan.com/api/public/v1`

## Access tokens اور app API keys

پلیٹ فارم کی دو الگ token اقسام ہیں۔ ان کے استعمال اور اختیار مختلف ہیں؛ ایک دوسرے کی جگہ نہیں چلتے۔

| | App API key | Access token |
|---|---|---|
| شکل | `nu_app_…` | `nu_pat_…` |
| مالک | ایک ایپ | آپ |
| استعمال | ایپ کے اندر پلگ اِن | آپ، CI، scripts، agents |
| API حصہ | `/api/v1/updates/check` | `/api/public/v1/*` |
| client تک محدود کیا جا سکتا ہے؟ | ہاں، [origin / package / bundle پابندیاں](/backend/api-contract) | نہیں |
| ایپ یا browser میں رکھنا محفوظ؟ | پابندیاں لگانے کے بعد ہاں | **کبھی نہیں** |

Access token پر origin پابندی نہیں ہوتی؛ جس کے پاس یہ ہو وہ اس کے دائرے کی ایپس سنبھال سکتا ہے۔ اسے CI secret یا server environment variable میں رکھیں۔ repository میں commit نہ کریں اور browser سے نہ بھیجیں۔

:::warning Public API جان بوجھ کر CORS headers نہیں بھیجتی
Browser، دوسرے origin سے `/api/public/v1` نہیں کال کر سکتا۔ اگر token browser تک پہنچ گیا تو وہ پہلے ہی افشا ہو چکا ہے۔ API کو server، CLI یا CI سے کال کریں۔
:::

## Token بنائیں

1. Dashboard میں **Access tokens** (Developer حصہ) → **New token** کھولیں۔
2. اس کا نام استعمال کی جگہ کے مطابق رکھیں، مثلاً `GitHub Actions — mobile app`۔
3. **دائرہ منتخب کریں۔** مخصوص ایپس نشان زد کریں، یا اپنی موجودہ اور آئندہ تمام ایپس کے لیے **All apps** کھولیں۔ محدود token فہرست سے باہر کسی ایپ تک نہیں پہنچتا۔
4. جب تک ضرورت نہ ہو **delete** اختیارات (builds، apps، keys) بند رکھیں۔ باقی read، upload، publish، promote، rollout، keys بنانا، signing key بدلنا اور keystore backup ہمیشہ مجاز ہیں۔

Sign-in کے 10 منٹ کے اندر اسی صفحے پر token دوبارہ دکھایا جا سکتا ہے؛ two-step sign-in فعال ہو تو authenticator code بھی چاہیے۔ [10 منٹ کا اصول](/developers/access-tokens#ten-minute-rule) دیکھیں۔ **Rotate** نیا secret دیتا اور پرانا فوراً بند کرتا ہے۔ recoverable storage سے پہلے بنا token دوبارہ نہیں دکھایا جا سکتا؛ اسے rotate کرکے نیا secret محفوظ کریں۔

:::note Access token کو یہ API نہیں بدل سکتی
Token بنانا، rotate کرنا یا حذف کرنا ہمیشہ dashboard میں ہوتا ہے۔ Public API پر token-management endpoint نہیں۔ افشا ہوا token دوسرا token نہیں بنا سکتا اور اپنا دائرہ نہیں بڑھا سکتا۔
:::

## دائرہ

Token صرف منتخب ایپس تک پہنچتا ہے۔ **All apps** والا token آپ کی موجودہ اور بعد میں بنائی گئی ہر ایپ تک پہنچتا ہے۔ `GET /token` اس کی خبر `all_apps: true | false` سے دیتا ہے۔

محدود token کے دائرے سے باہر کی ایپ — کسی دوسرے شخص کی، آپ کی مگر غیر منتخب، یا غیر موجود ID — **404** دیتی ہے، 403 نہیں۔ 403 سے resource کے موجود ہونے کی خبر مل سکتی ہے۔ قابل اعتماد app ID پر 404 آئے تو پہلے token کی ایپ فہرست چیک کریں:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

محدود token سے نئی ایپ بنائیں تو وہ **خود اس کے دائرے میں شامل** ہوتی ہے؛ dashboard سے الگ اجازت نہیں دینی پڑتی۔

## اجازتیں

ہر درست token اپنے دائرے کی ایپس، builds، keys اور signing key پڑھ سکتا ہے؛ ایپس بنا اور بدل سکتا ہے؛ API keys بنا، rotate اور محدود کر سکتا ہے؛ signing key بنا اور بدل سکتا ہے؛ builds اپ لوڈ، شائع، منتقل اور rollout کر سکتا ہے؛ keystore backup اپ لوڈ اور ڈاؤن لوڈ کر سکتا ہے۔ یہ manage اختیار خود ملتا ہے۔

حذف کرنے کی تین اجازتیں الگ ہیں اور پہلے سے بند ہیں، تاکہ CI token افشا بھی ہو تو ریلیز کی تاریخ یا ایپ حذف نہ کر سکے:

| اجازت | کس عمل پر لاگو |
|---|---|
| `builds.delete` | `DELETE …/builds/{build}` |
| `apps.delete` | `DELETE …/apps/{app}`؛ اس کے builds اور keys بھی حذف ہوتے ہیں |
| `keys.delete` | `DELETE …/api-keys/{key}` |

متعلقہ اجازت کے بغیر کال پر `403 TOKEN_PERMISSION_DENIED` آتا ہے؛ `details.required_permission` مطلوبہ اجازت بتاتا ہے۔

## جواب کی شکل

کامیابی پر `data` envelope آتا ہے۔ فہرست میں Laravel کے `meta` اور `links` بھی ہوتے ہیں:

```json
{ "data": [ { "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 } }
```

ہر صفحے میں 20 items؛ `?per_page=` زیادہ سے زیادہ 50 قبول کرتا ہے۔

خرابی کا envelope ہمیشہ ایک شکل میں ہے:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

Scripts میں `code` پڑھیں؛ انسان کو `message` دکھائیں، کیونکہ اس میں حل سمجھایا جاتا ہے۔

## درخواستوں کی حد

| دائرہ | حد |
|---|---|
| ہر endpoint | 120 درخواستیں فی منٹ |
| اپ لوڈ | 30 فی گھنٹہ |

حد سے آگے **429** اور `Retry-After` header ملتا ہے۔

## آگے

- [Endpoints](/public-api/endpoints) — ہر route اور curl مثالیں
- [قطار میں چلنے والے کام](/public-api/async-jobs) — اپ لوڈ پر 202 کیوں آتا ہے اور جاب مکمل ہونے کی خبر کیسے ملتی ہے
- [OpenAPI spec](https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json) — machine-readable؛ backend اپنے routes سے بنا document [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) پر بھی دیتا ہے
- [Developers](/developers) — access tokens، MCP کے ذریعے AI apps، webhooks اور two-step sign-in
- [AI integration guide](/ai-integration) — coding agents کے لیے مختصر حوالہ
