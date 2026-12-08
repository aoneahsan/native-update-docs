---
sidebar_position: 4
title: الانتقال من CodePush
description: دليل عملي للانتقال من Microsoft CodePush (App Center) إلى native-update، يطابق المفاهيم ويشرح التشغيل المتوازي أثناء الانتقال والأخطاء الشائعة.
keywords: [الانتقال من codepush, native-update vs codepush, إيقاف app center, بديل codepush لتطبيقات capacitor]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# الانتقال من CodePush

أوقفت Microsoft خدمة App Center في 31 مارس 2025. إذا كنت تستخدم CodePush في الإنتاج، فقد احتجت بالفعل إلى بديل. يشرح هذا الدليل استبداله بـ`native-update`. معظم العمل مباشر، مثل تغيير استدعاءات API وتوجيه التطبيق إلى خادم جديد، لكن ينبغي فهم اختلاف بنية توقيع الحزم قبل البدء.

## متى ينطبق الدليل؟

لديك تطبيق Capacitor أو Cordova يستخدم CodePush عبر `cordova-plugin-code-push` أو إحدى أغلفة Capacitor، وتريد إبقاء تحديثات OTA عاملة بأقل انقطاع. يحتاج مستخدمو React Native الذين يستخدمون `react-native-code-push` إلى مسار انتقال مختلف لأن تنسيق الحزمة مختلف، لكن خريطة المفاهيم أدناه ما زالت مفيدة لهم.

إذا كان اعتمادك الأساسي على CodePush للتحليلات أو تقسيم النشر إلى بيئات، فلهذه الوظائف نظائر في `native-update`، لكن اقرأ أدلة الخادم والقنوات بتفصيل أكبر قبل الانتقال.

## خريطة المفاهيم

| مفهوم CodePush | المقابل في `native-update` |
|---|---|
| النشر (`Staging` / `Production`) | القناة (`staging` / `production`). |
| مفتاح النشر | مفتاح API واحد لكل تطبيق، يشمل جميع القنوات. |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()` ثم `downloadUpdate()` و`set({ ...bundle, applyOn: 'next-start' })` أو `applyUpdate()`. يفحص `sync()` الأصلي التوفر فقط. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `codePush.allowRestart()` / `disallowRestart()` | غير متاحين حاليًا؛ راجع [مرجع دورة الحياة](/reference/sdk/core/lifecycle). |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| التحديثات الإلزامية | قيمة `mandatory` في الحزمة، من لوحة التحكم أو واجهة الرفع. |
| نسب الطرح | حقل `Rollout %` لكل إصدار. |
| إيقاف طرح معطوب | اضبط `Rollout %` على `0` أو عطّل `Is Active` لمنع التسليم الجديد. تحتاج الأجهزة التي ثبّتت الحزمة إلى تراجع محلي أو إصدار إصلاحي؛ راجع [التراجع عن حزمة معطوبة](./roll-back-bundle.md). |
| حزم الفروقات | ترقيعات جزئية تنقل التغييرات فقط وتعود إلى الحزمة الكاملة إذا تعذر تطبيق الترقيع. |
| التوقيع، الاختياري في CodePush | مدعوم بتوقيع يقدمه المستدعي أو مفتاح يديره الخادم؛ اضبط تحقق الجهاز بمفتاح عام موثوق و`requireSignature` عندما يلزم. |

## الخطوة 1 — إعداد الخادم

اختر خادم `native-update`؛ يشرح [عقده ودوافع الاختيار](/backend/overview):

- [الخدمة المستضافة](https://nativeupdate.aoneahsan.com) أقرب إلى CodePush كخدمة. لها خطة Free وخطط مدفوعة، ولا تشغّل الخادم بنفسك.
- خادمك الذي يطبّق [عقد API](/backend/api-contract) إذا أردت التحكم بالبيانات كما في CodePush المحلي.

استخدم قناة اختبار منفصلة على الخادم المستضاف أو خادمك لاختبار الانتقال. لا ينفّذ خادم فحص CLI المحلي عقد تحديث أجهزة v5.

أنشئ تطبيقًا في لوحة التحكم المستضافة. انسخ معرّف `app_id` بصيغة UUID الذي يصدره الخادم ومفتاح API المعروض عند الإنشاء. معرّف التطبيق المستضاف منفصل عن معرّف الحزمة الأصلية في `capacitor.config.ts`.

## الخطوة 2 — تثبيت `native-update` بجانب CodePush

```bash
yarn add native-update
npx cap sync
```

أبقِ `cordova-plugin-code-push` أو غلاف Capacitor الذي تستخدمه مثبتًا أثناء اختبار الانتقال الأول. عطّل أحد مساري التحديث عند اختبار الآخر، وتحقق من دورة حياة الإضافتين في تطبيقك قبل توسيع الطرح.

## الخطوة 3 — إنشاء مفاتيح التوقيع

يستطيع Native Update التحقق من التوقيع عندما يقدّم التطبيق المضيف مفتاحًا عامًا موثوقًا ويفعّل `requireSignature`. يمكن للخدمة المستضافة توقيع الحزم بمفتاح يديره الخادم، أو يمكنك التوقيع محليًا قبل النشر. للمسار الذي يوقّع فيه المستدعي، أنشئ زوج مفاتيح:

```bash
npx native-update keys generate --type rsa --size 4096
```

احفظ `keys/private-*.pem` في مخزن أسرار نظام التكامل المستمر. مرّر PEM العام إلى التهيئة الموثوقة في `NativeUpdate.initialize()`، وفعّل `requireSignature`. إذا أنشأ CLI ملف `native-update.config.js`، فاستورده في شيفرة بدء التطبيق؛ لا تفترض أن SDK يقرأه تلقائيًا. أضف `keys/private-*.pem` إلى `.gitignore`.

احتفظ بالمفتاح الخاص خارج التطبيق والمستودع. يكتب CLI ملف `.sig` محليًا؛ ويقرأ `deploy` قيمة توقيعه ويضمّنها الخادم في بيانات التحديث. لا يقرأ الجهاز الملف الجانبي.

## الخطوة 4 — استبدال مواضع الاستدعاء

هذان الاستدعاءان موجودان في معظم تكاملات CodePush:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

تختلف دورة التحديث: فالفحص الأصلي لا ينزّل ولا يثبت في الاستدعاء نفسه. راجع كل موضع استدعاء لـCodePush واختر وقت التنزيل والتطبيق. تختلف بنية النتائج أيضًا؛ راجع [أنواع Live Update](/reference/sdk/live-update/types).

### مطابقة خيارات `sync`

| خيار CodePush | المقابل في `native-update` |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | استدعِ `applyUpdate(bundle.bundleId)` بعد التنزيل؛ سيُعاد تحميل التطبيق. |
| `installMode: InstallMode.ON_NEXT_RESTART` | استدعِ `set({ ...bundle, applyOn: 'next-start' })` بعد التنزيل. |
| `installMode: InstallMode.ON_NEXT_RESUME` | لا مقابل تلقائي له في `sync()` الأصلي؛ نفّذ معالجًا لعودة التطبيق وطبّق التحديث حينها. |
| `mandatoryInstallMode` | قيمة `mandatory: true` على مستوى الحزمة عند الرفع. |
| `updateDialog` | غير متاح؛ ابنِ واجهة React أو Vue أو غيرها تستدعي `checkForUpdate()` ثم `downloadUpdate()` عند التأكيد. |

## الخطوة 5 — بناء أول حزمة وتوقيعها ورفعها

كان تدفق CodePush هو `code-push release ...`. ينشئ تدفق Native Update الآتي الحزمة ويوقّعها محليًا وينشرها عبر CLI للإدارة:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

لنظام التكامل المستمر، راجع [دليل CI/CD](./ci-cd-github-actions.md) الذي يؤتمت البناء والتوقيع والرفع.

## الخطوة 6 — تشغيل المسارين معًا ثم إزالة CodePush

انتقل تدريجيًا:

1. انشر إصدارًا يضم `cordova-plugin-code-push` و`native-update`. يبقى CodePush مسار OTA النشط، و`native-update` ساكنًا دون فحص أو تنزيل.
2. داخليًا، انقل مجموعة التطوير أو الاختبار المرحلي إلى `native-update`. تتلقى التحديثات من المسار الجديد، مع إيقاف CodePush لها.
3. راقب المقاييس نحو أسبوع. قارن معدلات التعطل ونجاح التثبيت والتراجع بخط الأساس التاريخي لـCodePush.
4. إذا كانت النتائج سليمة، انشر إصدارًا يستخدم `checkForUpdate()` و`downloadUpdate()` ثم `set({ ...bundle, applyOn: 'next-start' })` أو `applyUpdate()`. أزل استدعاءات CodePush؛ وتبقى إضافته مثبتة لكنها غير مستخدمة.
5. بعد نحو أسبوعين آخرين حتى يصل التحديث إلى الأجهزة الأبطأ، انشر إصدارًا يزيل إضافة CodePush بالكامل.

اختبر التثبيت المزدوج على أجهزتك المدعومة قبل نقل مجموعة. للإضافتين واجهتا تحديث منفصلتان، لكن بدء التطبيق ومحتوى WebView وسلوك التراجع تعتمد على تكاملك. راقب التخزين أثناء الانتقال، وأزل الحزم غير المستخدمة عبر مسار التنظيف الذي تدعمه كل إضافة.

## أخطاء انتقال شائعة

**لا تقابل مفاتيح نشر App Center وCodePush مفاتيحنا مباشرةً.** أصدر CodePush مفتاحًا لكل بيئة نشر؛ أما نموذج `native-update` الافتراضي فهو مفتاح واحد لكل تطبيق يشمل جميع القنوات. إذا احتجت إلى مفتاح لكل قناة، فأبلغ عن طلب؛ تدعم البنية ذلك لكن واجهة لوحة التحكم غير موصولة به بعد.

**يؤدي استدعاء `sync()` وظيفتين مختلفتين.** قد ينزّل CodePush ويطبّق في استدعاء واحد. على Android وiOS، يفحص `native-update.sync()` التوفر فقط. استخدم `checkForUpdate()` ثم `downloadUpdate()` و`set({ ...bundle, applyOn: 'next-start' })`، أو `applyUpdate()` عندما تناسب إعادة التحميل الفورية. راجع كل استدعاء قديم عند الانتقال.

**تعود التحديثات الجزئية إلى الحزمة الكاملة عند الحاجة.** عندما يحتفظ الخادم بإصدار الجهاز الحالي ويعرض ترقيع `NUDELTA/1` متوافقًا، ينزّله Native Update ويفحصه، ثم يفحص الحزمة المعاد بناؤها. وإلا ينزّل ZIP الكامل. يعتمد توفير الحجم على التغييرات بين الإصدارين.

**تحتاج التحديثات الإلزامية إلى تدفق داخل التطبيق.** كان CodePush يستطيع فرض التحديث بـ`sync({mandatoryInstallMode: IMMEDIATE})`. يعيد Native Update قيمة `mandatory` في فحص التحديث؛ ويقرر تطبيقك متى ينزّل ويطبّق وكيف يشرح إعادة التشغيل اللازمة. لا يوجد تثبيت مماثل ضمن استدعاء `sync()` أصلي واحد.

**لنشر المتصفح مساره الخاص.** لا يثبّت تنفيذ الويب في Native Update ملف تطبيق أصليًا ولا يدير عامل خدمة موقعك. راجع [دليل منصة الويب](/platforms/web) قبل استخدامه في بناء متصفح.

## التحقق

بعد الخطوة 4 من مرحلة التشغيل المتوازي:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

يعرض الإصدار في لوحة التحكم زيادة التنزيلات والتثبيتات مع تحديث مجموعة الاختبار. إذا ظل CodePush يقدّم تحديثات لتلك المجموعة، تتنافس الحزمة الجديدة معه؛ لكن مسار الشيفرة النشط داخل تطبيقك هو وحده الذي يطبّق الحزمة.

## صفحات ذات صلة

- [أول تحديث OTA](/tutorials/first-ota-update): المسار الكامل الذي تعيد تطبيقه لكل تطبيق.
- [مرجع استدعاءات Live Update](/reference/sdk/live-update/methods): قائمة الاستدعاءات لمطابقة بقية مواضع CodePush.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
