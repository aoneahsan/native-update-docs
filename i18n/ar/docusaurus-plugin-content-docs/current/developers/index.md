---
title: Native Update للمطورين
sidebar_label: نظرة عامة
description: أدِر تطبيقات Native Update وإصدارات البناء والطرح خارج لوحة التحكم، عبر رمز وصول وAPI أو تطبيق AI مثل Claude وChatGPT أو خطافات ويب إلى خادمك.
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [native-update api, native-update mcp, native-update webhooks, أتمتة طرح ota, capacitor ota ci]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Native Update للمطورين

**يمكن تنفيذ كل ما تفعله لإصدار من لوحة التحكم عبر برنامج نصي أو تطبيق AI، أو تلقي خبره فور حدوثه على خادمك.** ارفع حزمة من نظام التكامل المستمر، أو اسأل Claude عن مدى انتشار 4.2.1، أو أرسل إشعارًا إلى فريقك عند فشل فحص حزمة. تُضبط الخيارات الثلاثة من **منطقة المطورين** في لوحة التحكم: **رموز الوصول** و**اتصالات AI** و**خطافات الويب**.

لا يصل أي منها إلا إلى التطبيقات التي يملكها حسابك. التطبيقات التي تشارك فيها ضمن فريق لا تدخل في هذا النطاق؛ يضبط مالكها هذه الخيارات بنفسه.

## ثلاث طرق للاتصال {#three-ways-in}

| ما تريد فعله | الأداة | اقرأ |
|---|---|---|
| الرفع والنشر والترقية بين القنوات والطرح من نظام التكامل المستمر أو برنامج نصي | رمز وصول (`nu_pat_…`) وواجهة الإدارة العامة | [رموز الوصول](/developers/access-tokens)، [واجهة API](/developers/api) |
| سؤال تطبيق AI عن الإصدارات أو السماح له بتغيير نسبة الطرح | اتصال AI عبر MCP بالصلاحيات التي تحددها | [تطبيقات AI](/developers/assistants) |
| استقبال خبر كل رفع أو تغيير طرح أو مفتاح على خادمك | عنوان خطاف ويب مع سر توقيع | [خطافات الويب](/developers/webhooks) |

## ما يحمي الطرق الثلاث {#guards}

- **لا يُكشف السر مرة أخرى إلا بعد تسجيل دخول حديث.** لا يُعرض رمز أو مفتاح تطبيق أو سر توقيع خطاف ويب مجددًا إلا خلال 10 دقائق من تسجيل الدخول عبر Google، ومع رمز من تطبيق المصادقة إذا فعّلت تسجيل الدخول بخطوتين. يشرح [دليل تسجيل الدخول بخطوتين](/developers/two-step-sign-in) الحالتين.
- **الحذف اختياري.** لا يحذف رمز الوصول شيئًا ما لم تمنحه صلاحية حذف محددة. ولا يستطيع تطبيق AI إلا طلب الحذف؛ وتؤكده أنت داخل Native Update.
- **لكل منها حد في خطتك.** تعرض منطقة المطورين الاستخدام مقابل حدود الخطة: رموز الوصول، وطلبات API اليومية (تُعاد عند 00:00 UTC)، وعناوين خطافات الويب، واتصالات AI. تجد الأرقام في [صفحة الأسعار](https://nativeupdate.aoneahsan.com/pricing/).

## مواصفات مقروءة آليًا {#machine-readable}

- مستند OpenAPI 3.1 يولّده الخادم من مساراته: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) ونسخته بصيغة Markdown، [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md).
- اكتشاف MCP: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) و[`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server).
- لمعرفة ما تغيّر ومتى: [سجل تغييرات أدوات المطورين](/developers/changelog).
