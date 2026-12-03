---
sidebar_position: 4
title: bundle create — تعبئة بناء الويب في حزمة OTA
description: يعبّئ native-update bundle create مجلد بناء الويب في ZIP ذي إصدار، مع ملف JSON لبيانات الحزمة ومجموع تحقق SHA-256.
keywords: [native-update bundle create, ota bundle zip, capacitor live update package, native-update sha256, ota bundle metadata]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — تعبئة بناء الويب في حزمة OTA

**يضع `native-update bundle create <webDir>` مجلد الويب المبني، مثل `./dist` أو`./www`، في ملف ZIP يحمل الإصدار، ويكتب بجانبه ملف JSON للبيانات الوصفية ومجموع تحقق SHA-256.** هذه أول خطوة في نشر كل إصدار: ابنِ التطبيق، وأنشئ الحزمة، ووقّعها، ثم ارفعها.

لا يجري الأمر **أي اتصال بالشبكة**؛ يعمل على ملفات محلية فقط. يتم الرفع بالطريقة التي يدعمها خادمك، مثل لوحة التحكم أو مسار CI.

## الصيغة

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

## الوسيطات

| الوسيط | مطلوب | الوصف |
|---|---|---|
| `<webDir>` | نعم | مسار مجلد الويب المبني. يجب أن يكون مجلدًا موجودًا يحوي `index.html`، ولا يمكن أن يكون جذر المشروع (راجع فحص الأمان). |

## الخيارات

| الخيار | الافتراضي | الوصف |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | مجلد ملفي ZIP وJSON؛ يُنشأ عند الحاجة. |
| `-v, --version <version>` | يقرأ `version` من أقرب `package.json`، ثم يستخدم تاريخ اليوم بصيغة `YYYY.MM.DD` إن تعذر ذلك. | إصدار الحزمة في البيانات الوصفية؛ يُفضّل أن يكون SemVer. |
| `-c, --channel <channel>` | `production` | قناة الإصدار؛ مثل `production` و`staging` و`beta` و`canary`. |
| `-m, --metadata <json>` | `{}` | بيانات إضافية كسلسلة JSON تُدمج مع `version` و`channel` و`created` و`platform` و`checksum` و`size` و`filename`. |
| `-h, --help` | — | يعرض المساعدة ويخرج. |

## أمثلة

### إنشاء حزمة من مجلد البناء الافتراضي

```bash
npx native-update bundle create ./www
```

يكتب `./update-bundles/bundle-<version>-<epoch>.zip` وملف JSON بالاسم نفسه.

### تحديد الإصدار والقناة لنسخة تجريبية

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### إرفاق ملاحظات الإصدار عبر `--metadata`

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

تُدمج المفاتيح التي تمررها في بيانات الحزمة. يعيد CLI كتابة المفاتيح المحجوزة (`version` و`channel` و`created` و`platform` و`checksum` و`size` و`filename`) حتى إن مررتها؛ استخدم مفاتيحك الإضافية فقط.

### إنشاء الحزمة في CI مع قراءة الإصدار من `package.json`

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

إذا حذفت `--version`، يقرأ CLI الإصدار من `package.json` للمشروع. وإن لم يجده، يستخدم التاريخ بصيغة مثل `2026.05.11`.

## محتويات الحزمة

يضم ZIP كل ملفات `<webDir>` في جذر الأرشيف؛ يصبح `<webDir>/index.html` الملف `index.html` داخله. يستخدم كاتب ZIP مستوى الضغط 9 من zlib.

شكل ملف JSON المجاور، مع دمج مفاتيح `--metadata` التي تضيفها:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` هو SHA-256 لملف ZIP مكتوب بالنظام الست عشري. يستخدمه SDK أثناء التنزيل لكشف التغيير ولتجنب تنزيل الحزمة نفسها إذا كانت موجودة على الجهاز.

## الأمان: المجلدات المرفوضة

يرفض `bundle create` تعبئة مجلد يحوي أيًا من الإدخالات التالية في مستواه الأعلى، حتى لا تتسرّب الشيفرة أو الأسرار إلى الجهاز:

- `node_modules`
- `.git`
- `.env` و`.env.local` و`.env.production`

إذا ظهر هذا الخطأ، فمن المرجح أنك أشرت إلى جذر المشروع بدل مجلد البناء. استخدم `./dist` أو`./www` أو مجلد إخراج البناء لديك. فحص الأمان مقصود ولا يمكن تعطيله.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `<webDir> is not a directory` | المسار ملف أو غير موجود. | حدّد مجلد إخراج البناء. |
| `No index.html found in <webDir>` | المجلد موجود لكن لا يحوي `index.html` في جذره. | اضبط أداة البناء لإخراج الملف في جذر المجلد، لا في مجلد فرعي. |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | أشرت إلى جذر المشروع بدل الناتج المبني. | استخدم `./dist` أو`./www` بدل `.`. |
| `Invalid JSON in --metadata: <reason>` | قيمة `--metadata` ليست JSON صالحًا. | ضع المفاتيح والقيم النصية بين علامتي اقتباس مزدوجتين، واهرب علامات الاقتباس الداخلية حسب الصدفة. |
| `Failed to create bundle: EACCES …` | أذونات مجلد الإخراج أو الويب تمنع الوصول. | أصلح الأذونات أو مرّر مجلدًا قابلًا للكتابة عبر `--output`. |

رمز الخروج `1` عند الخطأ و`0` عند النجاح.

## ما يطبعه الأمر عند النجاح

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## ملاحظات

- **حساب SHA-256 بالبث.** يحسب `crypto.createHash` مجموع التحقق أثناء قراءة ZIP، فلا يُحمَّل حتى ملف يزيد على 100 MB كاملًا إلى الذاكرة.
- **صيغة معرّف الحزمة.** `bundle-<version>-<epoch_ms>`؛ يضمن الطابع الزمني بالمللي ثانية التفرد إذا أُنشئت حزمتان للإصدار نفسه بسرعة.
- **إعادة البناء.** ينتج تشغيلان للأمر على الملفات المصدر نفسها **مجموعي تحقق مختلفين** بسبب طابع `created` وترتيب `archiver`. اعتبر الحزمة ثابتة منذ إنشائها.
- **لا توجد إزالة للتكرار.** لا يتحقق CLI مما إذا كنت نشرت الإصدار من قبل. ينبغي أن يرفض خادمك تكرار `version` مع `channel`؛ يفعل الخادم المستضاف ذلك.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
