---
sidebar_position: 5
title: bundle sign — توقيع حزمة OTA بالمفتاح الخاص
description: ينشئ native-update bundle sign توقيع RSA-SHA256 في ملف .sig محلي، ويرفع CLI قيمة التوقيع مع الحزمة للتحقق منها على الجهاز.
keywords: [native-update bundle sign, rsa sha256 ota signing, capacitor bundle signature, native-update sig sidecar]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — توقيع حزمة بالمفتاح الخاص

**يحسب `native-update bundle sign <bundlePath> --key <private-key>` توقيع RSA-SHA256 لملف ZIP ويكتبه في ملف JSON محلي مرافق بامتداد `.sig`.** عند النشر، يقرأ CLI هذا الملف ويرفع قيمة التوقيع مع ZIP. يسجل الخادم التوقيع في بيانات البناء؛ ويتحقق الجهاز من التوقيع في استجابة فحص التحديث باستخدام مفتاحه العام الموثوق.

يعمل الأمر على ملفات محلية فقط، دون **أي اتصال بالشبكة**.

## الصيغة

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## الوسيطات

| الوسيط | مطلوب | الوصف |
|---|---|---|
| `<bundlePath>` | نعم | مسار ملف ZIP الناتج عن `bundle create`. |

## الخيارات

| الخيار | مطلوب | الافتراضي | الوصف |
|---|---|---|---|
| `-k, --key <path>` | **نعم** | — | مسار مفتاح **خاص** بصيغة PEM (PKCS#8، الصيغة التي يكتبها `keys generate`). |
| `-o, --output <path>` | لا | استبدال `.zip` في `<bundlePath>` بـ`.signed.zip` | مسار نسخة الحزمة الموقعة. يُكتب ملف `.sig` بجانبها. |
| `-h, --help` | — | — | يعرض المساعدة ويخرج. |

## أمثلة

### التوقيع بمفتاح خاص في الموقع الافتراضي

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

ينتج ملفان:

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip`، نسخة مطابقة لمحتوى الحزمة الأصلية بايتًا ببايت.
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig`، ملف JSON المرافق للتوقيع.

### التوقيع مع مسار إخراج مخصص

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

ينتج `./releases/bundle-v1.2.0.zip` و`./releases/bundle-v1.2.0.sig`.

### التوقيع في CI

```bash
# Assume the private key was placed at ./keys/ci-private.pem by a secret-decryption step
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## محتوى ملف التوقيع المرافق

ملف `.sig` هو JSON عادي يُكتب بجانب نسخة ZIP الموقعة:

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

التوقيع هو RSA-SHA256 لبايتات ZIP الأصلية، مشفّر بـbase64. ويسجل الملف مجموع تحقق ZIP ليرفض CLI توقيعًا قديمًا أو غير مطابق قبل الرفع. **لا يقرأ الجهاز `.sig`**؛ يتلقى التوقيع في استجابة فحص التحديث ويتحقق من ZIP المنزّل باستخدام المفتاح العام الموثوق الذي يقدمه التطبيق المضيف.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | مسار الحزمة خاطئ أو لم تُنشأ بعد. | شغّل `bundle create` أولًا، وانسخ المسار الدقيق من رسالة النجاح. |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | مسار `--key` غير موجود. | شغّل `keys generate` أو صحح المسار. |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | الملف ليس مفتاح PEM الصحيح أو صيغته لا تطابق PKCS#8. | استخدم المفتاح الخاص الذي ينشئه `keys generate`. |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | المفتاح الخاص مبتور أو تالف. | أعد تصديره أو استعده من مخزن الأسرار. |
| `Failed to sign bundle: <other>` | فشل على مستوى النظام، مثل الأذونات أو امتلاء القرص. | افحص رسالة الخطأ وأصلح السبب. |

رمز الخروج `1` عند الخطأ و`0` عند النجاح.

## ما يطبعه الأمر عند النجاح

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI picks up the sibling .sig and uploads its signature value.
```

## مهم: أدرج التوقيع في بيانات البناء

أبقِ ملف `.sig` بجانب ZIP الموقّع عند تشغيل `native-update deploy`؛ يقرأه CLI تلقائيًا أو يقبل مساره عبر `--signature`. يخزن الرفع المستضاف قيمة التوقيع في سجل البناء ويعيدها ضمن بيانات فحص التحديث. يجب أن يفعل الخادم المخصص الشيء نفسه؛ لا يلزمه تقديم ملف `.sig` مستقل. ويوقّع الخادم الذي يكتبه [`backend create`](./backend-create.md) كل رفع بنفسه، ويعيد التوقيع ضمن استجابة الفحص.

إذا كان التحقق من التوقيع مطلوبًا وغاب توقيع صالح عن بيانات التحديث، يرفض الجهاز الحزمة.

## سير العمل الموصى به

بعد التوقيع، شغّل [`bundle verify`](./bundle-verify.md) بالمفتاح **العام** المطابق ضمن CI. يكشف ذلك عدم تطابق المفتاحين قبل وصول الحزمة إلى جهاز:

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# If verify exits 0, you are safe to upload.
```

## ملاحظات وحدود

- **الخوارزمية ثابتة.** يدعم v5.x خوارزمية `RSA-SHA256` فقط، بمفاتيح RSA من 2048 أو 4096 بت. ترفض أدوات CLI والخادم والويب وAndroid وiOS مفاتيح EC.
- **محتوى الحزمة لا يتغير.** ZIP الموقّع نسخة مطابقة بايتًا ببايت للأصل، أو الملف الأصلي نفسه إذا لم تمرّر `--output` وتطابق الاسمان. التوقيع هو الملف الجديد الوحيد.
- **تكرار النتيجة.** يعطي توقيع الحزمة نفسها بالمفتاح نفسه التوقيع ذاته؛ RSA-SHA256 حتمي في `crypto` الخاص بـNode.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
