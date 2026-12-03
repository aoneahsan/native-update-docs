---
sidebar_position: 1
title: التثبيت
description: ثبّت إضافة native-update في مشروع Capacitor 9 جديد أو موجود. يشمل الدليل التثبيت ومزامنة Android وإعداد iOS والتحقق.
keywords: [تثبيت native-update, تثبيت إضافة capacitor, إعداد native-update, تثبيت OTA]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# التثبيت

يثبّت هذا الدليل `native-update` في مشروع Capacitor 9 موجود. إذا لم يكن لديك مشروع Capacitor بعد، فأنشئه أولًا وفق [توثيق Capacitor الرسمي](https://capacitorjs.com/docs/getting-started). الحد الأدنى للإصدار 5 هو Node.js 24.16+ وCapacitor 9 وiOS 16+ وAndroid API 26+.

## المتطلبات

| المتطلب | الحد الأدنى | ملاحظة |
|---|---|---|
| Node.js | 24.16.0 | تعلن الحزمة هذا الحد وتتحقق منه في نظام التكامل المستمر. |
| Yarn | 4.x (موصى به) | يستخدم هذا المستودع Yarn 4.18.1؛ ويمكن لمستخدمي الحزمة اتباع مدير حزم تطبيقاتهم. |
| Capacitor | `@capacitor/core ^9.0.0` | تبعية نظيرة للإضافة. لا يدعم الإصدار 5 الإصدارات الرئيسية الأقدم. |
| Xcode | 15+ | مطلوب لبناء iOS فقط؛ وتُدعم أجهزة Mac بمعالجات Apple Silicon. |
| Android Studio | Hedgehog (2023.1) أو أحدث | مطلوب لبناء Android فقط. |
| JDK | 21 | يستخدمه بناء Android ونظام التكامل المستمر. |
| Android | API 26+ | تُجمّع الإضافة مقابل API 37؛ ويحدد التطبيق المضيف SDK المستهدف. |

## الخطوة 1 — إضافة الحزمة

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

يُثبّت ذلك:

- SDK الخاص بـTypeScript في `dist/esm/`؛
- أداة CLI في `cli/index.js` باسم الأمر `native-update`؛
- مصادر Android في `android/src/main/`، التي تكتشفها إضافة Gradle الخاصة بـCapacitor تلقائيًا؛
- مصادر iOS في `ios/Plugin/`، المشار إليها من `NativeUpdate.podspec`.

## الخطوة 2 — مزامنة المشروعين الأصليين

```bash
npx cap sync
```

ينفّذ الأمر الواحد ما يلي:

- يسجّل وحدة Android الخاصة بالإضافة، بحيث يُدمج بيانها في بناء التطبيق؛
- يضيف الإضافة إلى `android/app/capacitor.build.gradle`؛
- يضيف إدخال pod إلى `ios/App/Podfile`؛
- يشغّل `pod install` على iOS إذا كان Xcode مثبتًا.

لمزامنة منصة واحدة فقط، استخدم `npx cap sync ios` أو `npx cap sync android`.

## الخطوة 3 — إعداد iOS

افتح مساحة عمل iOS مرة بعد `cap sync`:

```bash
cd ios/App && open App.xcworkspace
```

أصبحت حزمة pod في مشروعك. لا تحتاج عادة إلى تعديل `Info.plist` للتحديثات المباشرة، لكن **فحوص الخلفية** تتطلب الإمكانات ومفاتيح Info.plist الآتية، مع تفاصيلها في [دليل iOS](/platforms/ios):

- الإمكانية **Background Modes** ← **Background fetch**. يسجّل التنفيذ الحالي `BGAppRefreshTask`، وليس `BGProcessingTask`.
- مصفوفة `BGTaskSchedulerPermittedIdentifiers` في Info.plist، وتضم معرّف مهمة الإضافة.

## الخطوة 4 — إعداد Android

يسجّل `npx cap sync` وحدة الإضافة؛ افحص البيان المدمج بعد بناء Android. إذا فعّلت إشعارات الخلفية بأزرار إجراءات، فراجع إدخال المستقبِل في `android/manifest-additions.xml` داخل تطبيقك. تعلن الإضافة الصلاحيات التالية:

- `INTERNET`، وتُمنح دائمًا؛
- `ACCESS_NETWORK_STATE` لفحوص الخلفية التي تراعي الاتصال؛
- `POST_NOTIFICATIONS` في Android 13+، فقط إذا فعّلت إشعارات فحص الخلفية؛
- `FOREGROUND_SERVICE` في بيان الإضافة. تفحص عمليات الخلفية الحالية توفر التحديث فقط، ولا تنزّل الحزم أو تبدأ خدمة أمامية؛ راجع بيان تطبيقك المدمج وفق سلوكه الفعلي.

بعد البناء، افحص `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml` للتأكد. يوجد تدقيق الصلاحيات في [دليل Android](/platforms/android).

## الخطوة 5 — التحقق من التثبيت

أضف استدعاء تحقق إلى نقطة دخول تطبيقك:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

شغّل التطبيق:

```bash
npx cap run ios     # or: npx cap run android
```

عند نجاح التثبيت تظهر `[native-update] initialized? false`، لأنك لم تستدعِ `initialize()` بعد؛ ستفعل ذلك في [دليل البدء السريع](/getting-started/quick-start). إذا ظهرت رسالة «Plugin not implemented on android/ios»، فهذا يعني أن المصادر الأصلية لم تُضمّن. أعد تشغيل `npx cap sync` ونظّف بناء المنصة (`./gradlew clean` على Android أو `Product → Clean Build Folder` على iOS).

## الخطوة 6 — تثبيت CLI عالميًا، اختياريًا

تأتي أداة CLI ضمن حزمة `native-update` ويمكن تشغيلها عبر `npx native-update <command>` فور إتمام الخطوة 1. إذا أردت أمرًا عامًا:

```bash
npm install -g native-update

native-update --help
```

ستستخدم CLI في [دليل البدء السريع](/getting-started/quick-start) لإنشاء مفاتيح التوقيع وأول حزمة.

---

## أخطاء التثبيت الشائعة

### «Plugin not implemented on android»

شغّل `npx cap sync android`، ثم في Android Studio اختر **Build → Clean Project** وبعدها **Build → Rebuild Project**. إذا استمر الخطأ، افتح `android/app/build.gradle` وتأكد من وجود `implementation project(':native-update')`؛ يفترض أن تضيفه إضافة Gradle الخاصة بـCapacitor تلقائيًا.

### «Plugin not implemented on ios»

شغّل `cd ios/App && pod install --repo-update`. إذا كان جهازك بمعالج Apple Silicon وفشل تثبيت pod بأخطاء معمارية، أعد المحاولة مسبوقًا بـ`arch -x86_64`.

### «Cannot find module 'native-update' or its corresponding type declarations»

أعد تشغيل خادم TypeScript في المحرر. في VS Code: Cmd+Shift+P ← **TypeScript: Restart TS Server**. تتضمن الحزمة `dist/esm/index.d.ts`، ويصل إليه حقل `types` في `package.json`، لكن قد تتأخر ذاكرة المحرر المؤقتة.

### تحذير `peerDependencies` عند التثبيت

يتطلب `native-update` v5 وجود `@capacitor/core ^9.0.0`. إذا كان مشروعك على إصدار رئيسي أقدم من Capacitor، فحدّث غلافه الأصلي أولًا: `npx @capacitor/cli@latest migrate`.

### القلق بشأن حجم الحزمة

افحص حجم الإصدار الذي تثبّته في بناء الإنتاج لتطبيقك. لا توجد نسخة منفصلة «خفيفة» من الحزمة.

---

## الخطوة التالية

- **[البدء السريع](/getting-started/quick-start)** — جهّز أول تحديث OTA في 5 دقائق، منها نحو 3 دقائق لتنزيل أدوات البناء الأصلية.
- **[مرجع CLI](/reference/cli/overview)** — لأوامر `keys generate` و`bundle create` و`bundle sign`.
- **[نظرة عامة على الخادم](/backend/overview)** — الخدمة المستضافة أو خادمك الخاص.

---

<div className="nu-author-card">
يصون فريق Native Update هذا الدليل. وجدت عطلًا أو خطوة غير واضحة؟ <a href="https://nativeupdate.aoneahsan.com/contact">أخبرنا</a>.
</div>
