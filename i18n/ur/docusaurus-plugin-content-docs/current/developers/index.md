---
title: "ڈیولپرز کے لیے Native Update"
sidebar_label: "تعارف"
description: "رسائی کے ٹوکن اور API، Claude یا ChatGPT جیسی AI ایپ، یا اپنے سرور پر ویب ہکس کے ذریعے ڈیش بورڈ سے باہر اپنی Native Update ایپس، بنڈلز اور مرحلہ وار ترسیل چلائیں۔"
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [native-update api, native-update mcp, native-update webhooks, ota rollout automation, capacitor ota ci]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# ڈیولپرز کے لیے Native Update

**ڈیش بورڈ میں ریلیز سے متعلق ہر کام اسکرپٹ یا AI ایپ سے بھی کیا جا سکتا ہے، اور واقعہ ہوتے ہی آپ کے سرور کو اس کی خبر مل سکتی ہے۔** CI سے بنڈل اپ لوڈ کریں، Claude سے پوچھیں کہ 4.2.1 کتنی ڈیوائسز تک پہنچی، یا بنڈل کی جانچ ناکام ہونے پر اپنی ٹیم کو پیغام بھیجیں۔ تینوں کی ترتیب ڈیش بورڈ کے **ڈیولپر حصے** میں ہوتی ہے: **رسائی کے ٹوکن**، **AI کنکشنز** اور **ویب ہکس**۔

ہر طریقہ صرف آپ کے اپنے اکاؤنٹ کی ملکیت والی ایپس تک پہنچتا ہے۔ ٹیم کے ذریعے جن ایپس پر آپ کام کرتے ہیں، وہ اس دائرے سے باہر ہیں؛ ان کے مالک خود یہ سہولتیں ترتیب دیتے ہیں۔

## تین راستے {#three-ways-in}

| آپ کیا کرنا چاہتے ہیں | استعمال کریں | پڑھیں |
|---|---|---|
| CI یا اسکرپٹ سے اپ لوڈ، اشاعت، چینل کی تبدیلی یا مرحلہ وار ترسیل | رسائی کا ٹوکن (`nu_pat_…`) اور Public Management API | [رسائی کے ٹوکن](/developers/access-tokens)، [API](/developers/api) |
| AI ایپ سے ریلیز کے بارے میں پوچھنا یا ترسیل تبدیل کروانا | منتخب اجازتوں کے ساتھ MCP پر AI کنکشن | [AI ایپس](/developers/assistants) |
| اپنے سرور پر ہر اپ لوڈ، ترسیل یا کلید کی تبدیلی کی خبر لینا | دستخطی کلید کے ساتھ ویب ہک پتہ | [ویب ہکس](/developers/webhooks) |

## تینوں کی حفاظت {#guards}

- **خفیہ قدریں صرف تازہ سائن اِن کے بعد دوبارہ دکھتی ہیں۔** ٹوکن، ایپ کلید یا ویب ہک کی دستخطی کلید Google سے سائن اِن کے 10 منٹ کے اندر دوبارہ دکھائی جاتی ہے۔ دو مرحلہ سائن اِن فعال ہو تو authenticator ایپ کا کوڈ بھی چاہیے۔ [دو مرحلہ سائن اِن](/developers/two-step-sign-in) میں دونوں کی وضاحت ہے۔
- **حذف کرنے کی اجازت الگ سے دی جاتی ہے۔** رسائی کا ٹوکن اس وقت تک کچھ حذف نہیں کرتا جب تک آپ اس کے لیے حذف کرنے کی اجازت منتخب نہ کریں۔ AI ایپ صرف حذف کرنے کی درخواست کر سکتی ہے؛ منظوری Native Update میں آپ ہی کو دینی ہوتی ہے۔
- **ہر سہولت کی اپنے پلان میں الگ جگہ ہے۔** ڈیولپر حصے میں رسائی کے ٹوکن، روزانہ API درخواستیں (00:00 UTC پر دوبارہ شروع)، ویب ہک پتے اور AI کنکشنز کی حد اور استعمال دکھتا ہے۔ ہر پلان کی تعداد [قیمتوں کے صفحے](https://nativeupdate.aoneahsan.com/pricing) پر ہے۔

## مشین کے لیے دستاویزات {#machine-readable}

- بیک اینڈ کی اپنی روٹس سے تیار کردہ OpenAPI 3.1 دستاویز: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)، اور Markdown نقل [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)۔
- MCP دریافت: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) اور [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server)۔
- کیا اور کب بدلا: [ڈیولپر تبدیلیوں کی تاریخ](/developers/changelog)۔
