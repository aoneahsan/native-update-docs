---
sidebar_position: 6
title: bundle verify — التحقق من الحزمة بالمفتاح العام
description: يتحقق native-update bundle verify من توقيع RSA-SHA256 لحزمة OTA بالمفتاح العام؛ استخدمه في CI قبل الرفع.
keywords: [native-update bundle verify, ota signature verification, capacitor bundle integrity, native-update ci safety net]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — التحقق من الحزمة الموقعة بالمفتاح العام

**يعيد `native-update bundle verify <bundlePath> --key <public-key>` التحقق من توقيع RSA-SHA256 للحزمة، على غرار SDK على الجهاز.** استخدمه ضمن CI قبل الرفع؛ إذا كان التوقيع غير صالح، فسيرفضه الجهاز. اكتشاف الخطأ على جهاز البناء يوفر دورة نشر وتصحيح.

يعمل الأمر على ملفات محلية فقط، دون **أي اتصال بالشبكة**.

## الصيغة

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## الوسيطات

| الوسيط | مطلوب | الوصف |
|---|---|---|
| `<bundlePath>` | نعم | مسار ZIP. يُقرأ ملف `.sig` المرافق تلقائيًا من الاسم نفسه مع استبدال الامتداد. |

## الخيارات

| الخيار | مطلوب | الافتراضي | الوصف |
|---|---|---|---|
| `-k, --key <path>` | **نعم** | — | مسار مفتاح **عام** بصيغة PEM (SPKI، الصيغة التي يكتبها `keys generate`). |
| `-h, --help` | — | — | يعرض المساعدة ويخرج. |

## كيف يعثر الأمر على التوقيع

يبحث عن الملف الناتج من استبدال `.zip` في `<bundlePath>` بـ`.sig`:

| مسار الحزمة | مسار التوقيع المتوقع |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

إذا غاب الملف المرافق، يخرج الأمر بالرمز `1` ورسالة `No signature file found at <path>`. لا يوجد خيار لتجاوز البحث؛ أعد تسمية الملف ليتطابق مع الحزمة.

## أمثلة

### التحقق من حزمة موقعة حديثًا

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

عند صحة التوقيع:

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

عند بطلان التوقيع:

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

ويخرج بالرمز `1`.

### استخدامه بوابة إصدار في CI

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

يكشف ذلك ثلاثة أخطاء قبل وصولها إلى الجهاز:

1. اختلاف المفتاح الخاص المستخدم للتوقيع عن المفتاح العام المضمَّن في التطبيق.
2. تلف الحزمة بين التوقيع والرفع، مثل تغيير الملف في خطوة نقل.
3. غياب ملف التوقيع المرافق أو ارتباطه بحزمة أخرى.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `No signature file found at <path>` | لا يوجد ملف `.sig` بجانب الحزمة. | شغّل `bundle sign` أو سمِّ الملف المرافق بما يطابق اسم الحزمة. |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | مسار الحزمة غير صحيح. | استخدم المسار الذي طبعه `bundle create` أو`bundle sign`. |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | ملف `--key` ليس PEM صالحًا أو هو مفتاح خاص. | مرّر `public-*.pem` المطابق الناتج عن `keys generate`. |
| `Failed to verify bundle: <other>` | خطأ في نظام الملفات أو OpenSSL. | اقرأ الرسالة؛ غالبًا يتعلق الأمر بالمسار أو الأذونات. |
| `Bundle signature is INVALID` (الخروج 1) | لا يطابق التوقيع بايتات الحزمة وفق المفتاح العام. | أعد التوقيع بالمفتاح الخاص **المطابق** أو افحص ما إذا تغيّرت الحزمة بعد التوقيع. |

## آلية التحقق

1. قراءة بايتات `<bundlePath>` الأصلية في الذاكرة.
2. قراءة ملف `.sig` المرافق وتحليل JSON واستخراج `signature` المشفر بـbase64.
3. قراءة `--key` كمفتاح عام بصيغة PEM.
4. تشغيل `crypto.createVerify('RSA-SHA256')` على بايتات الحزمة، ثم `.verify(publicKey, signature, 'base64')`.
5. عرض النتيجة والخروج بالرمز `0` للصالح أو`1` لغير الصالح.

يتبع SDK على الجهاز الخطوات نفسها، مع الحزمة في نظام ملفات الجهاز والمفتاح العام المضمَّن في التطبيق. إذا خرج `bundle verify` بالرمز `0` باستخدام مفتاحك العام، فسيقبل SDK التوقيع بشرط أن يكون المفتاح العام نفسه ضمن التطبيق.

## ملاحظات وحدود

- **يجب أن يطابق المفتاح العام مفتاح التوقيع الخاص.** اختلافهما سبب شائع لرسالة `INVALID`. افحص تطابق الطابع الزمني في اسمي `private-X.pem` و`public-X.pem`.
- **لا يوجد تحقق جزئي أو بالبث.** تُقرأ الحزمة كاملة في الذاكرة. يمكن لجهاز البناء عادة التعامل مع حزمة تزيد على 100 MB، لكن ضع ذلك في الحسبان.
- **لا يدعم توقيعات منفصلة لأجزاء الحزمة.** يغطي التوقيع ZIP كاملًا؛ إذا احتجت تحققًا مجزأً لحزم ضخمة، فأبلغ عن الحاجة.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
