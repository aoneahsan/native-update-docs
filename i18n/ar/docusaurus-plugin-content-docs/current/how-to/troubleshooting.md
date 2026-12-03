---
sidebar_position: 7
title: استكشاف أخطاء التحديثات
description: "شخّص أعطال native-update الشائعة: عدم اكتشاف التحديثات، وفشل التنزيل، ورفض التثبيت، والتراجع بعد التعطل، واختلاف لوحة التحكم، باستخدام استدعاءات SDK الفعلية."
keywords: [استكشاف أخطاء native-update, تعطل capacitor ota, عدم اكتشاف التحديث, فشل التنزيل, التراجع]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# استكشاف أخطاء التحديثات

ابدأ من الأعلى: معظم حالات «التحديث لا يعمل» سببها عدم تطابق القناة أو معرّف التطبيق، لا عطل في الإضافة.

## لم يُكتشف التحديث

1. **يجب أن تطابق القناة قناة الرفع.** يفحص الجهاز قناة واحدة؛ ويجب أن يكون الإصدار نشطًا فيها.

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **يجب أن يطابق معرّف التطبيق ومفتاح API تطبيق لوحة التحكم.** قد يعيد مفتاح تطبيق آخر عدم وجود تحديث أو `401`.
3. **يجب أن يكون إصدار الحزمة الجديدة أعلى** من الإصدار الذي يبلّغ عنه الجهاز؛ ولا تُعرض النسخ المساوية أو الأقدم.
4. **نسبة الطرح:** في طرح تدريجي، يرى الجهاز خارج النسبة الحالية `UP_TO_DATE` بشكل صحيح. ارفع النسبة من لوحة التحكم لإدخاله.
5. **افحص الطلب مباشرةً:** يستدعي SDK `GET {serverUrl}/v1/updates/check?channel=…` مع ترويسات `X-API-Key` و`X-Device-ID` و`X-Current-Version` و`X-Platform`:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   تعني `{"available": false}` أن الخادم لا يملك إصدارًا أحدث لهذه القناة؛ أصلح الرفع لا التطبيق.

## فشل التنزيل

1. **راقب أحداث التقدم والحالة**، وهي أحداث التنزيل ذات الصلة:

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **عدم تطابق البصمة يوقف التثبيت عمدًا.** أعد إنشاء الحزمة ورفعها، بدل تكرار محاولة تنزيل الملف نفسه.
3. **HTTPS إلزامي في الإنتاج؛** يُرفض `downloadUrl` الذي يستخدم `http` غير المشفّر. قدّم الحزم عبر HTTPS.
4. **اتصال غير مستقر:** أعد محاولة التنزيل الفاشل بفواصل متزايدة، بدل تكرار فحص الخادم:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## فشل التثبيت أو رُفض

1. **تحقق من الحزمة صراحةً** عند تشخيص مشاكل التوقيع أو البصمة:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **التحقق من التوقيع:** يجب أن يقابل المفتاح العام المضبوط في `liveUpdate.publicKey` المفتاح الخاص الذي وقّع الحزمة. إذا كنت تدوّر المفاتيح، فاتبع [دليل التدوير](/how-to/rotate-signing-keys).
3. **حارس `minNativeVersion`:** يمنع الخادم عرض الحزم التي تحتاج إلى ملف تطبيق أصلي أحدث مما يعمل على الجهاز. انشر تحديث المتجر أولًا.

## تعطل التطبيق بعد تحديث: التراجع

1. **استدعِ `notifyAppReady()` عند كل بدء ناجح.** بدونه قد تعتبر الإضافة الحزمة الجديدة معطوبة وتتراجع تلقائيًا:

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **الاسترداد اليدوي:** يمسح `await NativeUpdate.reset()` الحزم المنزّلة وحالة التهيئة، ويعيد الأجهزة الأصلية إلى الحزمة المضمّنة في ملف التطبيق. أعد تهيئة الإضافة قبل فحص تحديث آخر. لاستخدام حزمة منزّلة محددة بدلًا من ذلك، افحص `NativeUpdate.list()` وطبّق الحزمة المختارة دون إعادة الضبط أولًا.
3. للاستراتيجية الكاملة، التلقائية ومن الخادم وعلى الجهاز، راجع [التراجع عن حزمة معطوبة](/how-to/roll-back-bundle).

## فحوص لوحة التحكم

- **إصدار عالق في «المعالجة»:** لم يكتمل تجهيز الرفع؛ أعد الرفع إذا لم يصبح «نشطًا».
- **الإصدار لا يصل إلى الجهاز:** تحقق من القناة، ثم معرّف التطبيق، ثم الحالة النشطة، ثم نسبة الطرح.
- **مشاكل تسجيل الدخول:** تستخدم لوحة التحكم تسجيل Google؛ امسح ملفات تعريف الارتباط لنطاقها أو جرّب نافذة خاصة.

## سجلات التشخيص

فعّل سجلات SDK المفصلة أثناء التطوير عند تهيئة الإضافة:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

ثم افحص الحالة الحالية بالاستدعاءات الفعلية:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## ملاحظات المنصات

- **طلبات تقييم iOS** خاضعة لحدود عرض Apple. اختبر `requestReview()` على جهاز؛ تشير `result.shown` أو قيمة التوافق `displayed` إلى اكتمال الطلب، لا إلى ظهور واجهة التقييم فعلًا.
- **تحديثات Google Play داخل تطبيق Android**، مثل `getAppUpdateInfo()` و`performImmediateUpdate()`، تتطلب تثبيت التطبيق من Play Store على جهاز يضم خدمات Play.
- **فحوص iOS في الخلفية** تحتاج إلى تفعيل Background App Refresh وإمكانية Background fetch في Xcode. يفحص الاستدعاء التوفر فقط؛ ولا ينزّل أو يثبت حزمة والتطبيق مغلق.

## إذا استمرت المشكلة

اجمع إصدار الإضافة والمنصة وإصدار نظام التشغيل وحالة نتيجة `sync()` وأحداث `updateStateChanged`، ثم أرسلها إلينا عبر [صفحة الاتصال](https://nativeupdate.aoneahsan.com/contact).
