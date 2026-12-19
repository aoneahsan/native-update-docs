---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "ملاحظات إصدار Native Update 4.3.0: يذكر كل فحص تحديث SDK الخاص به وإصداره، فلا يعرض الخادم إلا الحزم التي يستطيع ذلك SDK تشغيلها."
date: 2026-11-19
mdx:
  format: md
---

نُشر Native Update 4.3.0 على npm في 2026-11-19. تجد سجل الإصدارات الكامل في [قائمة التغييرات](/changelog).

<!-- truncate -->

## [4.3.0] - 2026-11-19

أصبح بروتوكول التحديث يعرف أي SDK تتصل به، تمهيدًا لـ SDK الأصلية على Android وFlutter وReact Native التي تشترك في الترخيص والخادم (`docs/protocol/CLIENT-PROTOCOL.md`).

### إضافات

- **يرسل كل فحص تحديث `X-Client-Sdk: capacitor` و`X-Sdk-Version`** على الويب وAndroid وiOS. يستخدمهما الخادم لاختيار البنى التي تستطيع الإضافة تشغيلها.
- **أضيف `payloadType` إلى استجابة فحص التحديث**؛ ولا يُعرض لتطبيق Capacitor إلا `web_bundle`.
- **أضيف خيار CLI `deploy --payload-type <web_bundle|assets>`**، وافتراضيه `web_bundle`، والحقل المقابل `payload_type` إلى رفع واجهة الإدارة (OpenAPI 1.2.0).

### الخادم

- تحمل البنى `payload_type`. لا يُعرض بناء `assets` لعميل Capacitor أو React Native، ولا تُعرض حزمة ويب لـ SDK أصلية على Android أو Flutter أو iOS (`PAYLOAD_NOT_SUPPORTED`). يُعامل العميل الذي لا يرسل الترويسة القديمة بوصفه Capacitor، فتستمر التطبيقات الموجودة في تلقي حزم الويب.
- يحفظ سجل الجهاز اسم SDK المبلّغة وإصدارها.
