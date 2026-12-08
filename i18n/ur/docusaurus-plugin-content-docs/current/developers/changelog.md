---
title: "ڈیولپر تبدیلیوں کی تاریخ"
sidebar_label: "تبدیلیوں کی تاریخ"
description: "Native Update کی Public Management API، MCP سرور، ویب ہکس اور دو مرحلہ سائن اِن میں تبدیلیاں، تازہ ترین پہلے۔"
topics: [developers, changelog]
keywords: [native-update api changelog, native-update mcp changelog, native-update webhooks changelog]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# ڈیولپر تبدیلیوں کی تاریخ

**ڈیولپر سہولتوں میں تبدیلیاں، تازہ ترین پہلے۔** پلگ اِن اور SDK کی ریلیز کی الگ [تبدیلیوں کی تاریخ](/changelog) ہے۔

## 2026-11-22 {#2026-11-22}

- ریکوری کوڈ اب صرف اسی سائن اِن کے لیے اعتماد دیتا ہے۔ اس سے ڈیش بورڈ اور **نئے فون پر منتقل کریں** کھلتے ہیں؛ خفیہ کلید دکھانے، نئے ریکوری کوڈ بنانے اور ایڈمن حصے کے لیے authenticator ایپ کا کوڈ درکار ہے۔
- غیر متوقع وجہ سے ناکام ویب ہک ترسیل اب وجہ سمیت درج ہوتی ہے اور معمول کے شیڈول پر دوبارہ کوشش کی جاتی ہے؛ کوششوں کی تعداد صفر پر نہیں اٹکتی۔
- رد کی گئی MCP اجازت اب رضامندی کے صفحے پر OAuth خرابی کا نام بتاتی ہے۔

## 2026-11-21 {#2026-11-21}

- Claude، ChatGPT، Claude Code اور Cursor کے لیے **MCP سرور** `https://nativeupdatebe.aoneahsan.com/mcp` پر: PKCE `S256` کے ساتھ OAuth 2.1، Dynamic Client Registration، ڈیش بورڈ میں Native Update کی اپنی نو اجازتوں والا رضامندی کا صفحہ، اور حذف کرنے سے پہلے آپ کی منظوری۔ [AI ایپس](/developers/assistants)۔
- **ویب ہکس**: Standard Webhooks دستخط، بنڈلز، ایپس اور ایپ کلیدوں سے متعلق بارہ واقعات، دوبارہ کوشش، وقفہ، ترسیل کا ریکارڈ، اور نجی نیٹ ورکس کے خلاف پتے کی جانچ۔ [ویب ہکس](/developers/webhooks)۔
- ہر اکاؤنٹ کے لیے **دو مرحلہ سائن اِن**: authenticator ایپ، دس ریکوری کوڈ، اور اختیاری 7 روز کے لیے یاد رکھا گیا براؤزر، ڈیش بورڈ اور Nova دونوں میں۔ [دو مرحلہ سائن اِن](/developers/two-step-sign-in)۔
- ہر خفیہ قدر کے لیے **10 منٹ کا اصول**: ٹوکن، ایپ کلید یا ویب ہک کی دستخطی کلید حالیہ سائن اِن کے 10 منٹ کے اندر ہی دوبارہ دکھائی جاتی ہے؛ دو مرحلہ سائن اِن فعال ہو تو کوڈ بھی چاہیے۔ [رسائی کے ٹوکن](/developers/access-tokens#ten-minute-rule)۔
- بیک اینڈ کی روٹس سے تیار کردہ Public Management API کی **OpenAPI 3.1** دستاویز: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)۔ [API](/developers/api)۔
- رسائی کے ٹوکن، روزانہ API درخواستوں، ویب ہک پتوں اور AI کنکشنز کی **پلان کی حدیں** ڈیولپر حصے میں دکھائی جاتی ہیں۔
