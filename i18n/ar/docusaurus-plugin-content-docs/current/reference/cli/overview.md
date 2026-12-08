---
sidebar_position: 1
title: CLI — نظرة عامة
description: مرجع أداة native-update لسطر الأوامر، من تهيئة المشروع وإنشاء الحزم وتوقيعها إلى النشر والمراقبة.
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — نظرة عامة

**أداة `native-update` لسطر الأوامر جزء من حزمة npm الخاصة بالإضافة.** تُنشئ ملف الإعدادات، ومفاتيح التوقيع، وحزم الويب، وتوقّع الحزم وتتحقق منها، وتنشر الإصدارات إلى الخادم المستضاف، وتقدّم الحزم محليًا لفحصها، وتقرأ إحصاءات النشر من الخادم، وتكتب خادم تحديثات ذاتي الاستضافة. يعمل SDK على الجهاز، بينما تعمل CLI على جهاز التطوير وفي CI.

لا تحتاج إلى تثبيت عام. تأتي الأداة ضمن مدخل `bin` لحزمة `native-update`، لذا يعمل `npx native-update <command>` بمجرد إدراج الحزمة في `package.json` لمشروعك.

## متى تستخدم CLI

| ما تريد فعله | الأمر | ملاحظات |
|---|---|---|
| إنشاء `native-update.config.js` بأسئلة تفاعلية | [`init`](./init.md) | يطلب معرّف التطبيق وعنوان الخادم ومفتاح API والقناة |
| إنشاء زوج مفاتيح RSA لتوقيع الحزم | [`keys generate`](./keys-generate.md) | يكتب `private-*.pem` و`public-*.pem` مع طابع زمني |
| تعبئة `./dist` أو `./www` في ZIP وملف JSON للبيانات الوصفية | [`bundle create`](./bundle-create.md) | مجموع تحقق SHA-256 والإصدار والقناة وبيانات إضافية |
| توقيع حزمة بمفتاح خاص | [`bundle sign`](./bundle-sign.md) | توقيع RSA-SHA256 وملف `.sig` JSON مرافق |
| التحقق من توقيع بالمفتاح العام | [`bundle verify`](./bundle-verify.md) | رمز الخروج 1 إذا كان التوقيع غير صالح |
| رفع حزمة موقعة ونشرها إلى الخادم المستضاف | [`deploy`](./deploy.md) | يدعم نسبة الإطلاق وانتظار المعالجة |
| تشغيل خادم Express صغير يقدم الحزم محليًا | [`server start`](./server-start.md) | لفحص الملفات وبياناتها؛ ليس خادم تحديث أجهزة v5 |
| قراءة إحصاءات النشر مرة واحدة من خادم يقدّم `/api/stats` | [`monitor`](./monitor.md) | قراءة واحدة ثم ينتهي |
| كتابة خادم تحديثات Express ذاتي الاستضافة على مضيف HTTPS خاص | [`backend create`](./backend-create.md) | تطبيق واحد، ومفتاح جهاز واحد، والحزم على القرص |

## تثبيت CLI

الأداة جزء من حزمة `native-update`. أمامك ثلاثة خيارات:

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

يعرض `npx native-update --version` إصدار الحزمة المثبتة.

## المساعدة العامة

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

يقبل CLI أيضًا `-V` و`--version` لعرض إصدار الحزمة الذي يتبعه.

## مسار البدء السريع

هذه أكثر الأوامر الأربعة استخدامًا في مشروع فعلي، بترتيب تنفيذها:

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

بعد الخطوة الثانية، شغّل [`npx native-update deploy`](./deploy.md) للخادم المستضاف، أو ارفع ملف ZIP الموقّع وملف `.sig` المرافق من خلال مسار النشر في خادمك. يتولى SDK على الجهاز العمل بعد النشر.

## رموز الخروج

تتبع جميع أوامر CLI العقد نفسه لرموز الخروج، لذا يمكن استخدامها في CI والنصوص الصدفية:

| رمز الخروج | المعنى |
|---|---|
| `0` | نجاح العملية. |
| `1` | خطأ تم التعامل معه، مثل وسيط غير صالح أو ملف مفقود أو فشل قراءة JSON أو عدم تطابق التوقيع أو تعذّر الوصول إلى الخادم. تُطبع رسالة الخطأ في `stderr` قبل الخروج. |

لا ينبغي أن يظهر تتبّع استثناء Node في المسارات الإنتاجية؛ تتعامل الأداة مع الأخطاء وتعرض رسالة مفهومة قبل `process.exit(1)`. إذا ظهر تتبّع، فأبلغ عنه بوصفه خللًا.

## طريقة عرض النتائج

- **رسائل الحالة** تبدأ برمز ملوّن: `🔨` للإنشاء، `🔏` للتوقيع، `🔍` للتحقق، `🔑` للمفاتيح، `🚀` للخادم والتهيئة، و`📊` للمراقبة.
- **النجاح** ينتهي بسطر `✅` أخضر، وغالبًا بتلميح للخطوات التالية.
- **الفشل** ينتهي بسطر `❌` أحمر في `stderr`. يحفظ `<cmd> 2>error.log` الأخطاء وحدها.
- **الأوامر المستمرة:** يطبع `server start` ترويسة ثم يبقى قيد التشغيل حتى إيقافه بـ`Ctrl+C`. أما `monitor` فيقرأ مرة واحدة ثم ينتهي.

## المواقع الافتراضية للحزم والمفاتيح والإعدادات

| الملف | الموقع الافتراضي | خيار التغيير |
|---|---|---|
| ملف الإعدادات | `./native-update.config.js` | لا يمكن تغييره |
| ملف مثال الدمج | `./native-update-example.js` عند استخدام `--example` | لا يمكن تغييره |
| مفاتيح التوقيع (`private-<ts>.pem` و`public-<ts>.pem`) | `./keys/` | `keys generate --output <dir>` |
| حزمة ZIP وملف JSON لبياناتها | `./update-bundles/` | `bundle create --output <dir>` |
| نسخة الحزمة الموقعة وملف `.sig` | بجانب الحزمة الأصلية | `bundle sign --output <path>` |
| خادم التحديثات ذاتي الاستضافة | `./native-update-backend/` | `backend create express --output <dir>` |

يمكنك نقل هذه الملفات أو إعادة تسميتها. لا يهم SDK أين كانت الحزمة على جهاز البناء، بل عنوان URL الذي يقدّمها.

## ما لا تفعله CLI

- **يرفع الأمر `deploy` الحزمة إلى الخادم المستضاف.** يقبل حزمة وتوقيعًا اختياريًا، ثم ينشئ الإصدار. تعمل أوامر `bundle create` و`sign` و`verify` محليًا.
- **لا تستدعي SDK على الجهاز.** لا تتوفر دوال مثل `NativeUpdate.checkForUpdate()` إلا على جهاز فعلي أو متصفح؛ تعمل CLI في Node.
- **لا تعدّل `AndroidManifest.xml` أو `Info.plist`.** إعداد المنصات موضح في [أدلة المنصات](/platforms/android)، بينما يكتب `init` إعدادات JavaScript فقط.
- **لا يبني `backend create` خدمة متعددة التطبيقات.** يجيب خادمه عن فحص التحديث لتطبيق واحد بمفتاح جهاز واحد ومن عملية واحدة؛ أما الحسابات ونِسب الطرح والرقع التفاضلية فهي من خصائص الخدمة المستضافة. التفاصيل في صفحة [`backend create`](./backend-create.md).

## أسئلة شائعة

### هل أحتاج إلى تثبيت CLI على مستوى النظام؟

لا. يجد `npx native-update` الأداة في `node_modules` لمشروعك عندما تكون الحزمة ضمن الاعتماديات. التثبيت العام ممكن، لكنه لا يضيف وظيفة وقد يسبب اختلاف الإصدارات بين المشاريع.

### هل يمكن تشغيل أمرين معًا؟

نعم لأوامر القراءة مثل `bundle verify` و`monitor`. تجنب تشغيل أوامر تكتب في مجلد الإخراج نفسه في الوقت ذاته، مثل `bundle create` و`keys generate`؛ تستخدم أسماء ملفات تعتمد على الطابع الزمني وقد تتصادم إن تطابقت المللي ثانية.

### هل يتصل CLI بالخادم تلقائيًا؟

لا يحتوي CLI على قياس استخدام أو تحليلات أو فحص تحديثات تلقائي. تحدث طلبات الشبكة عند تشغيل أوامر صريحة: يرفع `deploy` إلى API المستضاف المضبوط، ويقرأ `monitor --server <url>` العنوان المُمرَّر إليه مرة واحدة. لا يجري `bundle create` أي اتصال بالشبكة.

### ما إصدار Node المطلوب؟

Node 24.16 أو أحدث، بما يطابق `engines.node` للحزمة. يستخدم CLI وحدات ESM و`fetch`.

### أين الشيفرة المصدرية؟

توجد CLI في مجلد `cli/` من [مستودع `native-update`](https://www.npmjs.com/package/native-update). لكل أمر ملف `cli/commands/*.js`، ويتولى `cli/index.js` توزيع الأوامر باستخدام `commander`.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
