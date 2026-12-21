---
sidebar_position: 2
title: بدء سريع
description: "أصدر أول تحديث OTA باستخدام native-update في خمس دقائق: التثبيت والتهيئة والمزامنة ومتابعة أحداث التنزيل."
keywords: [بدء native-update السريع, بدء تحديثات capacitor ota, أول تحديث OTA, دليل تحديث capacitor المباشر]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# بدء سريع

يربط هذا الدليل SDK من البداية إلى النهاية بخدمة Native Update المستضافة أو بخادم HTTPS آخر يطبّق عقد التحديث الحالي. عند انتهائه، سيفحص تطبيق Capacitor التحديثات وينزّل حزمة ويتحقق من توقيعها ويطبقها.

:::info المتطلبات
أكملت [التثبيت](./installation.md)، ولديك مشروع Capacitor 9 يعمل على جهاز واحد أو محاكٍ على الأقل.
:::

## ما الذي سنبنيه؟

```mermaid
sequenceDiagram
    participant App as تطبيق Capacitor
    participant SDK as native-update SDK
    participant Server as خادم التحديثات
    Note over App,SDK: بدء التطبيق
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: فحص البصمة والتوقيع
    SDK->>App: الحدث 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() بعد بدء الحزمة الجديدة
```

## الخطوة 1 — تهيئة الإضافة (نحو 30 ثانية)

أضف الشيفرة إلى ملف دخول التطبيق، مثل `src/main.ts` أو `src/main.tsx` أو `App.vue`:

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id issued by the backend
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

استدعِ `initialize()` مرة واحدة عند بدء التطبيق. تُقفل التهيئة بعد ذلك؛ استخدم `reset()` قبل تهيئتها من جديد بقيم مختلفة.

:::tip لا يوجد خادم بعد؟
لـ[خدمة Native Update المستضافة](https://nativeupdate.aoneahsan.com)، اضبط `serverUrl` على `https://nativeupdatebe.aoneahsan.com/api`. يضيف SDK المسار `/v1/updates/check`. إذا استضفت الخادم بنفسك، فاستخدم عنوان API عبر HTTPS. `setUpdateUrl()` دالة مهملة بلا أثر عمدًا؛ اختر الخادم عند التهيئة.
:::

## الخطوة 2 — إبلاغ SDK بنجاح بدء التطبيق (نحو 30 ثانية)

بعد أول عرض مفيد للتطبيق، مثل اكتمال التوجيه وإغلاق شاشة البداية، أكّد أن الحزمة الحالية سليمة. دون هذا التأكيد، قد تؤدي محاولات البدء الجديدة الفاشلة المتكررة إلى تراجع تلقائي.

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## الخطوة 3 — الفحص والتنزيل ومتابعة الأحداث (نحو دقيقة)

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## الخطوة 4 — تطبيق التحديث (نحو 30 ثانية)

اختر وقت تطبيق الحزمة المنزّلة وفق تدفق تطبيقك:

| الطريقة | وقت تفعيل الحزمة الجديدة | مناسبة لـ |
|---|---|---|
| **التطبيق الآن** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | ينتقل التطبيق إلى الحزمة المتحقق منها فورًا. | لحظة لا يكون لدى المستخدم فيها عمل غير محفوظ. |
| **التهيئة للبدء التالي** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | تُحمّل الحزمة المتحقق منها عند بدء تشغيل جديد. | المهام التي ينبغي إكمالها دون إعادة تحميل. |

يطبّق مثال الخطوة 3 التحديث فورًا. إذا أردت تأجيله، فاستبدل استدعاء `applyUpdate()` بـ`set({ ...bundle, applyOn: 'next-start' })`. استدعِ `notifyAppReady()` بعد بدء الحزمة الجديدة.

## الخطوة 5 — بناء الحزمة ونشرها (نحو 3 دقائق)

تفترض هذه الخطوة وجود تطبيق ويب مبني لديك في `dist/` أو `build/` أو `www/`. قبل أمر `deploy` المستضاف، أنشئ رمز وصول للإدارة في لوحة التحكم ومرّره عبر `NATIVE_UPDATE_TOKEN` في الطرفية أو مخزن أسرار نظام التكامل المستمر. هذا منفصل عن مفتاح API الذي تستخدمه الأجهزة.

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

تجد قائمة الأوامر الكاملة في [مرجع CLI](/reference/cli/overview). ينشئ `bundle sign` نسخة ZIP مطابقة بايتًا ببايت وملف `.sig` محليًا بجوارها؛ يقرأ `deploy` قيمة التوقيع من الملف المجاور ويرفعها، بينما يتحقق الجهاز من البيانات التي يتلقاها من الخادم ولا يقرأ ملف `.sig` المحلي.

## التحقق من نجاح التحديث

1. ارفع رقم `version` للحزمة في الخطوة 5، مثلًا من `1.0.0` إلى `1.0.1`.
2. أعد تشغيل التطبيق.
3. شغّل `installAvailableUpdate()` وراقب سجلات تقدم التنزيل من الخطوة 3.
4. بعد تشغيل `notifyAppReady()` على الحزمة الجديدة، يُثبَّت الإصدار.

إذا واجهت مشكلة، راجع **[الأخطاء الشائعة](#common-errors)** قبل الإبلاغ.

---

## الأخطاء الشائعة {#common-errors}

| رمز الخطأ | معناه | الحل |
|---|---|---|
| `NETWORK_ERROR` | تعذّر الوصول إلى `serverUrl`. | تحقق من إمكانية الوصول إليه من الجهاز أو المحاكي؛ يمنع App Transport Security في iOS اتصال HTTP غير المشفّر. |
| `VERIFICATION_ERROR` | لا تتطابق بصمة الحزمة. | تغيّرت الحزمة بعد التوقيع؛ وقّعها وارفعها من جديد. |
| `SIGNATURE_ERROR` | لم يتحقق المفتاح العام من التوقيع. | تأكد من مطابقة المفتاح العام في `initialize()` للمفتاح الخاص المستخدم في `bundle sign`. |
| `QUOTA_EXCEEDED` | امتلأت الذاكرة المؤقتة المحلية. | استدعِ `NativeUpdate.delete()` لإزالة الحزم القديمة. |
| `PERMISSION_DENIED` | تعذرت الكتابة في ملفات التطبيق. | إضافة Capacitor `@capacitor/filesystem` مطلوبة أثناء التشغيل؛ وتأتي ضمن تبعيات Capacitor الأساسية. |

جميع رموز الأخطاء والفئات التي تطابقها موجودة في [مرجع رموز الأخطاء](/reference/sdk/security/error-codes).

---

## ما أصبح لديك

بعد هذه الخطوات، يفعل تطبيقك ما يلي:

- يفحص التحديثات عند تشغيل `installAvailableUpdate()`؛
- ينزّلها ضمن تدفق الواجهة الموضّح دون حجب التفاعل؛
- يتحقق من الحزم بالتوقيع والبصمة قبل تطبيقها؛
- يتراجع تلقائيًا إذا تعطلت الحزمة قبل استدعاء `notifyAppReady()`؛
- يطلق أحداثًا يمكنك ربطها بواجهة «أعد التشغيل الآن لتطبيق التحديث».

لم يغطِّ هذا الدليل الموضوعات التالية، وتجدها في بقية التوثيق:

- **إدارة القنوات:** `production` و`staging` و`beta` والقنوات المخصصة؛ [الدليل](/how-to/manage-channels).
- **فحوص الخلفية:** فحص توفر التحديث وفق جدول نظام التشغيل حين يكون التطبيق مغلقًا؛ لا تنزّل عمليات الخلفية الحالية الحزمة أو تثبّتها؛ [المرجع](/reference/sdk/background-update/overview).
- **طلبات تحديث المتجر داخل التطبيق:** توجيه المستخدم إلى App Store أو Play Store؛ [المرجع](/reference/sdk/app-update/overview).
- **طلبات التقييم داخل التطبيق:** عرض واجهة التقييم الأصلية في الوقت المناسب؛ [المرجع](/reference/sdk/app-review/overview).
- **خادم الإنتاج:** الخدمة المستضافة أو خادمك؛ [نظرة عامة على الخادم](/backend/overview).

لرؤية كل ذلك وهو يعمل، شغّل [المشاريع التجريبية](https://github.com/aoneahsan/native-update-examples): تطبيق Capacitor وخادم Express الذي يقدّم تحديثاته.

---

<div className="nu-author-card">
يطوّر فريق Native Update هذه الأدوات ويصونها. لديك سؤال؟ <a href="https://nativeupdate.aoneahsan.com/contact">اتصل بنا</a>.
</div>
