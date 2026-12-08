---
sidebar_position: 2
title: init — إنشاء إعدادات native-update
description: ينشئ native-update init ملف الإعدادات بعد السؤال عن معرّف التطبيق وعنوان الخادم ومفتاح API والقناة الافتراضية.
keywords: [native-update init, capacitor ota config, native-update.config.js, native-update setup]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — إنشاء إعدادات native-update

**`native-update init` أمر تهيئة تفاعلي.** يطرح أربعة أسئلة، ثم يكتب `native-update.config.js`. ويمكنه إضافة مثال دمج جاهز للاستيراد عند تمرير `--example`. شغّله مرة واحدة لكل مشروع بعد تثبيت الإضافة.

## الصيغة

```bash
npx native-update init [options]
```

## الخيارات

| الخيار | الافتراضي | الوصف |
|---|---|---|
| `--example` | `false` | ينشئ أيضًا `native-update-example.js` بمسار عملي للفحص والتنزيل وتجهيز التحديث. |
| `--backend <type>` | `custom` | يغيّر قائمة «الخطوات التالية» في النهاية فقط. يضيف `express` خطوة لتشغيل `backend create express`، ولا يضيف `custom` شيئًا. أما `firebase` و`vercel` فيعرضان تنبيهًا بأن هذين القالبين أُلغيا في الإصدار 5.0.4. |
| `-h, --help` | — | يعرض المساعدة ويخرج. |

## الأسئلة التفاعلية

يسأل الأمر دائمًا عن القيم الأربع التالية؛ لا يتوفر وضع غير تفاعلي حاليًا. أضف `--example` لإنشاء ملف بدء للدمج.

| السؤال | النوع | التحقق أو الافتراضي | ملاحظات |
|---|---|---|---|
| **معرّف التطبيق** | نص | مطلوب وغير فارغ | استخدم UUID `app_id` للتطبيق المستضاف من لوحة التحكم، مثل `550e8400-e29b-41d4-a716-446655440000`. يُحفظ في `config.appId`. يتحقق CLI فقط من عدم فراغه؛ ويظهر خطأ المعرّف غير الصحيح عند فحص التطبيق للتحديثات. |
| **عنوان خادم التحديث** | نص | `https://nativeupdatebe.aoneahsan.com/api` | يُحفظ في `config.serverUrl`. استخدم خادم HTTPS خاصًا بك عند الاستضافة الذاتية. |
| **مفتاح API للتطبيق** | نص | مطلوب وغير فارغ | يُحفظ في `config.apiKey`. انسخ المفتاح من لوحة التحكم وقيّد استخدامه لتطبيقك. |
| **قناة التحديث الافتراضية** | اختيار | `production` أو`staging` أو`development` | تُحفظ في `config.channel`؛ يزامن الجهاز هذه القناة افتراضيًا. |

## أمثلة

### التهيئة الأساسية

```bash
npx native-update init
```

ستجيب عن القيم الأربع، ثم يكتب الأمر `./native-update.config.js`. إن كان الملف موجودًا، يطلب CLI تأكيد الكتابة فوقه. ويمكنك إضافة `--example` لإنشاء مثال الدمج بجانب الملف المعاد كتابته.

### التهيئة مع مثال الدمج

```bash
npx native-update init --example
```

ينشئ `native-update.config.js` و`native-update-example.js`. يوضح المثال التسلسل المعتاد: التهيئة ← تأكيد الإقلاع الحالي ← الفحص ← التنزيل ← تجهيز التحديث للتشغيل البارد التالي.

### التهيئة لخادم Express

```bash
npx native-update init --backend express --example
```

يشبه `init --example`، لكن تلميح النهاية يقترح `npx native-update backend create express`. يغيّر `--backend` التلميح فقط؛ لا ينشئ الخادم.

## شكل ملف الإعدادات

يكتب `init` الملف التالي بعد استبدال القيم بإجاباتك:

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

تبقى قيمة `publicKey` موضعًا مؤقتًا عن قصد؛ املأها بعد تشغيل `keys generate`.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `Initialization cancelled.` | أجبت بـ`No` عند السؤال عن استبدال ملف `native-update.config.js`. | أعد تشغيل `init` وأجب بـ`Yes`، أو احذف الملف الموجود أولًا. |
| `Initialization failed: <message>` | فشلت الكتابة على نظام الملفات بسبب الأذونات أو القراءة فقط أو امتلاء القرص. | شغّل الأمر من مجلد قابل للكتابة وافحص `ls -l` للمجلد الحالي. |

## الخطوات التالية

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

عند استخدام `--backend express` يقترح CLI أيضًا تشغيل `npx native-update backend create express`، الذي يكتب خادم تحديثات عاملًا ذاتي الاستضافة. وتشرح صفحة [backend create](./backend-create.md) إعداده.

## ملاحظات وحدود

- يعمل `init` **تفاعليًا فقط** حاليًا. لا توجد خيارات `--app-id` أو`--server-url` أو`--channel`؛ اكتب `native-update.config.js` مباشرة في خطوط الأتمتة بدل محاكاة الإجابات.
- يستخدم الملف الناتج ESM (`export default { … }`). إذا كان مشروعك يستخدم CommonJS، فعدّل التصدير أو ضع الملف ضمن حزمة تحدد `"type": "module"`.
- لا يعدّل `init` ملفات `AndroidManifest.xml` أو`Info.plist` أو`capacitor.config.ts`. إعداد المنصات موضح في أدلتها.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
