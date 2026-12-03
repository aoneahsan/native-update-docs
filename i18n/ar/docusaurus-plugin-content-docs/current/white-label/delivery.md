---
sidebar_position: 2
title: ما يشمله ترخيص العلامة التجارية الخاصة
description: الجزآن اللذان يمكنك ترخيصهما، لوحة التحكم وخادم التحديثات وإضافة native-update مع CLI داخل تطبيقات عملائك، وما يشغّله فريق Native Update لكل منهما.
keywords: [لوحة OTA بعلامة خاصة, خادم تحديثات بعلامة خاصة, ترخيص إضافة native-update]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# ما يشمله ترخيص العلامة التجارية الخاصة

يغطي الترخيص الأجزاء التي تختارها من [صفحة الأسعار](https://nativeupdate.aoneahsan.com/white-label/pricing). يتوفر جزآن حاليًا.

## لوحة التحكم وخادم التحديثات

هذا هو الجانب المستضاف من Native Update، ويعمل باسمك:

- **نطاقاتك.** تستجيب لوحة التحكم وواجهة API للتحديثات على نطاقات تختارها، مثل `releases.your-company.com` و`updates.your-company.com`، مع HTTPS لكليهما.
- **اسمك وألوانك.** يظهر شعارك واسم منتجك وألوانك على لوحة التحكم وصفحة الدخول والرسائل التي ترسلها.
- **حسابات عملائك.** يسجّلون الدخول وينشئون التطبيقات ويرفعون الحزم الموقّعة ويطرحونها بالنسبة المئوية ويراقبون حالات فشل البدء ويوقفون تسليم التحديثات الجديدة عند الحاجة، كما يفعلون في Native Update. تواصل الأجهزة التي تشغّل إصدارًا سابقًا تشغيله حتى يصلها إصلاح أو تُعاد تهيئتها محليًا. تُحفظ تطبيقاتهم وإصداراتهم في نشرك.
- **الاستضافة والإصدارات.** نستضيف الخادم ونطبّق عليه كل إصدار من Native Update ونراقبه.

## الإضافة وCLI {#plugin-and-cli}

هذا هو الجزء الموجود داخل تطبيقات عملائك:

- يثبّتون حزمة `native-update` نفسها من npm ويوجّهونها إلى خادمك:

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- ينشر CLI إصداراتهم من نظام التكامل المستمر إلى خادمك باستخدام `--server` أو `NATIVE_UPDATE_SERVER`:

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- نواصل نشر الحزمة باسمها الأصلي. لا يغيّر الترخيص اسمها ولا ينشر نسخة أخرى منها.

تنقل التحديثات المباشرة تغييرات طبقة الويب؛ وتظل تغييرات الشيفرة الأصلية بحاجة إلى إصدار عبر المتجر، مهما كان الاسم التجاري.

## ما لا يشمله

- الشيفرة المصدرية؛ لا تتوفر إلا مع [شرائها](https://nativeupdate.aoneahsan.com/white-label/buyout).
- التغييرات المصممة لك وحدك؛ وهي [عمل مخصص](https://nativeupdate.aoneahsan.com/white-label/custom-work) يُسعّر على حدة.
- التكاليف التي تختارها بنفسك، مثل نطاقك أو الخدمات المدفوعة التي تضيفها.
