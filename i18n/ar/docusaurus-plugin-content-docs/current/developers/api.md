---
title: واجهة الإدارة العامة
sidebar_label: واجهة API
description: عنوان واجهة الإدارة العامة في Native Update، وكيفية توثيق الطلبات وحدودها، ومستند OpenAPI 3.1 الذي يولّده الخادم من مساراته.
topics: [developers, api, openapi]
keywords: [native-update openapi, native-update rest api, api/public/v1, واجهة رفع ota, واجهة الطرح]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# واجهة الإدارة العامة

**تؤدي واجهة API على `https://nativeupdatebe.aoneahsan.com/api/public/v1` وظائف لوحة التحكم على تطبيقاتك:** إنشاء التطبيقات وتعديلها، ورفع الحزم ونشرها وترقيتها بين القنوات وطرحها، وإنشاء مفاتيح التطبيقات وتقييدها، وإدارة مفتاح التوقيع، ونسخ مخزن المفاتيح احتياطيًا. يرسل كل طلب [رمز وصول](/developers/access-tokens):

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

يوجد الدليل الكامل في قسم واجهة API العامة، لذا لا نكرره هنا:

- [نظرة عامة](/public-api/overview): النطاق وبنية الاستجابات والأخطاء وحدود المعدل.
- [نقاط النهاية](/public-api/endpoints): كل مسار مع مثال `curl`.
- [المهام في قائمة الانتظار](/public-api/async-jobs): لماذا يعيد الرفع `202` وكيف تتابع المهمة.

## مستند OpenAPI {#openapi}

يولّد الخادم مستند OpenAPI 3.1 من قائمة مساراته، ويفشل اختبار العقد عند اختلاف مسار عن المستند. المستند عام ولا يحتاج إلى رمز:

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json): استخدمه مع مولّد عملاء API أو Postman أو وكيل برمجة AI.
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md): العمليات نفسها بصيغة Markdown، للقراءة أو الإدراج في طلب.

تذكر كل عملية حذف الصلاحية الاختيارية اللازمة لها، حتى يعرف البرنامج قبل الطلب ما إذا كان سيعيد `403 TOKEN_PERMISSION_DENIED`.

## الحدود {#limits}

- **في الدقيقة:** 120 طلبًا لكل نقطة نهاية، و30 عملية رفع في الساعة. تجاوز أي حد يعيد `429` مع `Retry-After`.
- **في اليوم:** عدد طلبات API اليومية في خطتك، محسوب على مستوى الحساب ويُعاد عند 00:00 UTC. تعرض منطقة المطورين عدد اليوم؛ وعند تجاوز الحد تُعاد `429` حتى موعد الإعادة.

## الأخطاء {#errors}

تستخدم جميع الأخطاء بنية واحدة. اقرأ `code` في البرامج، وأظهر `message` للشخص لأنها تشرح الخطوة التالية.

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

لا تُرسل واجهة الإدارة العامة ترويسات CORS عمدًا. لا يستطيع المتصفح استدعاءها عبر أصل مختلف؛ ووجود رمز وصول داخل المتصفح يعني أنه انكشف أصلًا.
