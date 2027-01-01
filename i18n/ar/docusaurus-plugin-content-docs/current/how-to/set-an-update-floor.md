---
sidebar_position: 4.5
title: "تعيين حد أدنى للإصدار"
description: "تعيين أقدم إصدار لا تزال كل منصة من منصات تطبيقك تقبله. دونه يحدّث التطبيق نفسه أولًا، ثم يعرض إشعارًا، وفي وضع الحظر يتوقف إلى أن يُحدَّث."
keywords: [الحد الأدنى لإصدار التطبيق, فرض التحديث capacitor, الحد الأدنى للإصدار, شاشة التحديث الإلزامي, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# تعيين حد أدنى للإصدار

بعض الأجهزة لا تُحدَّث أبدًا: تحديث المتجر ينتظر شبكة Wi-Fi، أو يفشل التحديث المباشر مرة بعد مرة، أو لا يفتح أحد المتجر. لهذه الأجهزة وُجد الحد الأدنى للإصدار: أقدم إصدار لا تزال كل منصة من منصات تطبيقك تقبله.

إنه الطبقة الأخيرة. تعمل التحديثات المباشرة وتحديث Play داخل التطبيق أولًا، ولا يؤثر الحد الأدنى إلا في جهاز تأخر عنهما. ولا يتغير شيء في التطبيق إلى أن يُعيَّن حد أدنى.

## ما الذي يفعله جهاز دون الحد الأدنى؟

| متى | ما الذي يحدث |
|---|---|
| أول تشغيل دون الحد الأدنى | يحدّث الجهاز نفسه: تحديث Play الفوري على Android، وفحص التحديث المباشر. أمامه 10 دقائق لذلك، ثم يعرض تطبيقك الإشعار. |
| كل تشغيل لاحق | يحاول الجهاز من جديد، ويذكر الإشعار عدد مرات التشغيل المتبقية. |
| الثالث من مرات التشغيل هذه | يرسل إليك الجهاز تقريرًا واحدًا عن كونه عالقًا مع سجل تحديثه. وفي وضع الحظر يعرض تطبيقك أيضًا شاشة كاملة بزر واحد، «التحديث الآن». |
| بعد التحديث | يرسل الجهاز إشارة تعافٍ واحدة، ويظهر في تقريره «مُحدَّث». |

لا تُحسب العودة إلى التطبيق تشغيلًا أبدًا. ويُقرأ الحد الأدنى عند التشغيل وعند العودة، عند اتصال الجهاز بالإنترنت فقط، ومن دون مؤقّت إطلاقًا. أما إضافة المتصفح فتحسب الأيام بدلًا من مرات التشغيل، وهي 7 افتراضيًا. ولا يكون تطبيق الويب دون الحد الأدنى أبدًا لأنه يحدّث نفسه.

## 1. رسم الإشعار وشاشة الحظر

تقرر الإضافة، ويرسم تطبيقك. يعيد `checkUpdateFloor()` حكمًا، وتحتفظ شاشاتك بكلماتك وألوانك.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### تطبيقات سطح المكتب وإضافات المتصفح {#desktop-and-extensions}

لتطبيقات Tauri وإضافات المتصفح حزمة خاصة بها، [`native-update-client`](https://www.npmjs.com/package/native-update-client). لا تحتاج إلى Capacitor، وتقرأ الحد الأدنى في الوقت المناسب، وتخبرك بما ينبغي عرضه.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

تجد إعداد Tauri وجميع الخيارات في [ملف README للحزمة](https://www.npmjs.com/package/native-update-client).

## 2. تعيين الحد الأدنى

من لوحة التحكم يُفتح التطبيق، ثم **الحد الأدنى للإصدار** ← **تعيين حد أدنى**، ويُكتب الحد الأدنى للإصدار. يُقترح رمز الإصدار من الرقم الثاني في الإصدار، فيحصل `1.16.0` على `16`، ويمكنك تغييره إذا كانت رموزك تُحسب بطريقة أخرى.

تكون البداية بوضع **المراقبة والإبلاغ**: يعرض الجهاز العالق إشعارًا ويرسل سجله، ولا يُحظر شيء. وعندما يجب إيقاف إصدار قديم يمكنك الانتقال إلى **المراقبة والحظر**. ومن الطرفية أو CI:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. قراءة تقارير الأجهزة العالقة

تعرض صفحة **الأجهزة العالقة** الأجهزة التي بقيت دون الحد الأدنى بعد انتهاء مرات تشغيلها. يضم كل تقرير آخر 50 محاولة تحديث للجهاز مع نتائجها، والإصدارات، ونظام التشغيل، وطراز الجهاز. والجهاز مجرد تسمية مجهولة الهوية: لا يُرسل اسم ولا حساب ولا موقع. وتصلك رسالة بريد واحدة على الأكثر يوميًا لكل تطبيق.

## قبل تفعيل وضع الحظر

- يُنشر الإصدار الجديد أولًا. فالحد الأدنى الأعلى من أحدث إصداراتك يوقف أجهزة لا تجد ما تُحدَّث إليه.
- يحتاج وضع الحظر إلى صفحة في المتجر لأن الزر الوحيد على الشاشة يفتحها. ويمكن تركها فارغة على Android، فتُستخدم صفحة التطبيق في Play.
- تطبيقك هو الذي ينفّذ الحظر، فهو أداة دعم وليس حدًا أمنيًا. ومكان الفحوص التي تحمي البيانات هو خادمك.

## التطبيقات التي تدعمه

| التطبيق | المتطلبات |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 أو أحدث |
| Tauri وإضافات المتصفح | `native-update-client` 1.0.0 أو أحدث |
| Flutter وReact Native وiOS الأصلي | SDK 1.4.0 أو أحدث |
| Android الأصلي | SDK 1.3.0 أو أحدث |
| الويب | لا شيء: تطبيق الويب يحدّث نفسه |

يحصل عليه تطبيق Capacitor 8 بالانتقال إلى `native-update` 5 مع Capacitor 9.

## صفحات ذات صلة

- [التراجع عن حزمة معطوبة](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Android الأصلي](/frameworks/native-android#update-floor) · [iOS الأصلي](/frameworks/native-ios#update-floor)

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
