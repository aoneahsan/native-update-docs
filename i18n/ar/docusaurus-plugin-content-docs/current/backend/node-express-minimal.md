---
sidebar_position: 3
title: خادم Node وExpress المرجعي
description: اقرأ مثال نقطة فحص v5 الصغيرة في Express، وافهم ما يلزم تغييره قبل استخدامه في الإنتاج.
keywords: [native-update Express, مثال خادم OTA, عقد فحص التحديث]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# خادم Node وExpress المرجعي

يحتوي مستودع الحزمة على `example-apps/node-express/index.js`، وهو خادم صغير يجيب عن فحص الجهاز في v5 لتطبيق واحد. ومنذ الإصدار 5.0.4 يكتب [`backend create express`](/reference/cli/backend-create) الملف نفسه داخل المشروع باسم `server.js`، ومعه `package.json` و`.env.example` وملف README. يحفظ البيانات الوصفية في ملف JSON محلي، ويقدّم الحزم بمعرّفها، ولا يوفر عزل التطبيقات أو ضوابط الطرح أو روابط التنزيل الموقّعة أو ضوابط التشغيل التي توفرها الخدمة المستضافة.

## ما ينفّذه

| الطريقة | المسار | الوظيفة |
|---|---|---|
| `GET` | `/api/health` | استجابة حالة الخادم |
| `GET` | `/v1/updates/check?channel=...` | فحص توفر التحديث للجهاز؛ يتطلب `X-API-Key` و`X-Device-ID` |
| `GET` | `/v1/bundles/:id/download` | تنزيل الحزمة بمعرّفها |
| `POST` | `/api/bundles/upload` | رفع إداري محمي بـ`X-Admin-Key` |
| `GET` | `/api/bundles` | قائمة الحزم الإدارية |

تحتوي استجابة الفحص على `available` و`version` و`bundleId` و`downloadUrl` و`checksum` و`signature` و`signatureAlgorithm` و`payloadType` و`size` و`mandatory` و`releaseNotes`. ويُجاب الفحص بلا مفتاح بـ401 `MISSING_API_KEY`، وبمفتاح مختلف بـ401 `API_KEY_INVALID`، وبلا معرّف جهاز بـ400 `MISSING_DEVICE_ID`. يطلب SDK `GET {serverUrl}/v1/updates/check`، لذا يكون `serverUrl` في التطبيق أصل HTTPS الذي يوجّه هذا المسار إلى Express. يتطلب المثال أن يبدأ `PUBLIC_BASE_URL` بـ`https://` لإنشاء روابط التنزيل. وليس خادم HTTP محليًا لتحديث الأجهزة.

## تشغيله

يتطلب المثال `API_KEY` و`ADMIN_KEY` و`SIGNING_PRIVATE_KEY_FILE` و`PUBLIC_BASE_URL` بنظام HTTPS. تُضبط هذه القيم في بيئة محلية أو مخزن أسرار، ويبقى مفتاح التوقيع الخاص خارج المستودع. تستمع العملية افتراضيًا على `127.0.0.1:3000` (ويغيّرها `HOST` و`PORT`) خلف وكيل عكسي موثوق يعمل بـHTTPS، ويجب أن يستخدم `serverUrl` و`downloadUrl` اللذان يراهما الجهاز HTTPS. وتشرح صفحة [`backend create`](/reference/cli/backend-create) الإعداد والرفع والفحص خطوة بخطوة.

يقبل مسار الرفع ملف ZIP، ويحسب بصمته SHA-256 وتوقيعه RSA-SHA256 بالمفتاح الخاص المضبوط. يختلف `X-Admin-Key` عن مفتاح API الذي يستخدمه التطبيق في فحص الجهاز. لا ينفذ المثال واجهة الإدارة المستضافة التي يستخدمها `native-update deploy`؛ مسار الرفع خاص به.

## ما يُضاف لنشر أوسع

- استخدم قاعدة بيانات فعلية بمعاملات وصلاحيات على مستوى التطبيق بدل ملف JSON مشترك.
- خزّن بصمات مفاتيح API وحدد نطاقها، وقيّد معدل الطلبات، وتحقق من صلاحية كل جهاز أو تطبيق وفق نموذج التهديد لديك.
- قيّد الوصول إلى التنزيل؛ يمكن لأي شخص يعرف رابط الحزمة الثابت بمعرّفها إعادة استخدامه.
- تحقق من القنوات وأهلية الطرح وتوافق النسخة الأصلية قبل عرض الحزمة؛ فالمثال لا يتحقق إلا من نوع ZIP وحد 100 ميغابايت ورقم الإصدار الدلالي.
- قدّم الخدمة عبر HTTPS بشهادات مُدارة وتخزين دائم ومراقبة وخطة استرداد مختبرة.

حقل `mandatory` في الاستجابة بيان لسياسة التحديث في التطبيق المضيف؛ ولا يجعل `sync()` الأصلي ينزّل الحزمة أو يطبّقها. على التطبيق تنفيذ تدفق الواجهة الصريح: `checkForUpdate()` ثم `downloadUpdate()` ثم `applyUpdate()`، ثم `notifyAppReady()` بعد عرض ناجح. للخادم المستضاف الكامل راجع [Native Update](./overview.md)، ولحقول الاتصال راجع [عقد API](./api-contract.md).

## الصيانة

يصون [فريق Native Update](/about) هذه الصفحة المرجعية.
