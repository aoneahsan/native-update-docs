---
sidebar_position: 2
title: النواة — إعدادات PluginInitConfig
description: مرجع حقول PluginInitConfig التي تمرر إلى NativeUpdate.initialize() عند بدء التطبيق، بما فيها الخادم والأمان والتحديث والمراجعة.
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update config, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# النواة — إعدادات `PluginInitConfig`

`PluginInitConfig` كائن إعدادات مسطّح يمرر إلى [`NativeUpdate.initialize()`](./lifecycle.md#initialize). تمتد حقوله إلى اتصال الخادم والأمان وLive Update وApp Update ومسار المراجعة الاحتياطي. حقول TypeScript اختيارية، لكن مسار التحديث المستضاف العامل يحتاج `appId` و`serverUrl` و`apiKey` ومفتاح التوقيع العام `publicKey`.

```typescript
import type { PluginInitConfig } from 'native-update';
```

لإعدادات كل واجهة منفصلة (`LiveUpdateConfig` و`AppUpdateConfig` و`AppReviewConfig` و`BackgroundUpdateConfig` و`SecurityConfig`)، راجع صفحاتها. تقبل `initialize()` حقول `PluginInitConfig` المسطحة؛ ويمكن لـ`configure()` تحويل بنية `UpdateConfig` قبل التهيئة.

بدءًا من الإصدار 5.0.1 على Android، تقرأ الإضافة أيضًا إعدادات `plugins.NativeUpdate` من `capacitor.config.ts`. إذا اكتمل هذا القسم، تُهيَّأ الإضافة قبل تشغيل JavaScript، ويمكن للقيم الممرّرة إلى `initialize()` تجاوز كل حقل على حدة. يُضمَّن هذا القسم في التطبيق؛ لذا قيّد مفتاح API بحزمة Android وشهادة توقيعها من لوحة التحكم. أما نسخة الويب فتستخدم القيم الممرّرة إلى `initialize()`.

---

## الخادم والاتصال

### `appId`

| | |
|---|---|
| النوع | `string` |
| مطلوب | **نعم** |
| الافتراضي | — |

UUID الذي يصدره خادم Native Update للتطبيق. يحدد التطبيق الذي يسمح للجهاز بتنزيل حزمه، وهو منفصل عن معرّف الحزمة الأصلية في `capacitor.config.ts`.

### `serverUrl`

| | |
|---|---|
| النوع | `string` |
| مطلوب | نعم في الإنتاج |
| الافتراضي | — |

عنوان HTTPS لخادم التحديث. يُرفض HTTP عند بدء التشغيل.

### `baseUrl`

| | |
|---|---|
| النوع | `string` |
| مطلوب | لا |
| الافتراضي | `serverUrl` |

اسم قديم لعنوان الخادم. استخدم `serverUrl` في SDK الحالي. تأتي عناوين تنزيل الحزم من استجابة التحديث وتُفحص مقابل `allowedHosts` إن ضُبطت.

### `apiKey`

| | |
|---|---|
| النوع | `string` |
| مطلوب | نعم للخدمة المستضافة أو لخادمك إذا فرض المفاتيح |
| الافتراضي | — |

مفتاح API مرتبط بالتطبيق تصدره لوحة Native Update أو خادمك. يُرسل في ترويس `X-API-Key` لكل طلب إلى الخادم.

:::warning لا يُحفظ منفصلًا
لا تخزّن الإضافة مفتاح API في تفضيلاتها. مرّره عند كل تشغيل للويب، أو ضمّنه في قسم إعدادات Capacitor الخاص بإضافة Android. تعامل معه كمفتاح عميل وطبّق قيود التطبيق من لوحة التحكم.
:::

### `allowedHosts`

| | |
|---|---|
| النوع | `string[]` |
| مطلوب | لا |
| الافتراضي | `[]`، أي قبول كل مضيف HTTPS |

قائمة المضيفين المسموحين لتنزيل الحزم والترقيعات التفاضلية. عند عدم فراغها، يُفحص كل عنوان تنزيل وتُرمى `INSECURE_URL` لغير المطابق. تُقفل إعدادات الخادم بعد التهيئة، و`setUpdateUrl()` دالة مهملة بلا أثر.

---

## سلوك Live Update

تضبط هذه الحقول المسطحة المسار عند تمريرها إلى `initialize()`. ويمكن تمرير [`LiveUpdateConfig`](../live-update/config.md) منفصلًا عبر `configure({ liveUpdate: ... })` قبل التهيئة.

### `channel`

| | |
|---|---|
| النوع | `string` |
| مطلوب | لا |
| الافتراضي | `'production'` بحسب عرف الخادم |

قناة الإصدار التي يتابعها الجهاز.

### `autoCheck`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

علم توافق. لا يجدول `sync()` الأصلي فحصًا متكررًا. استدعِ `checkForUpdate()` عند فتح التطبيق أو استئنافه إذا احتجت نتيجة في الواجهة.

### `autoUpdate`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

خيار قديم باقٍ في النوع. يعيد `sync()` على Android وiOS نتيجة الفحص دون تنزيل؛ استخدم `downloadUpdate()` و`applyUpdate()` للتثبيت عبر المنصات.

### `updateStrategy`

| | |
|---|---|
| النوع | `UpdateStrategy` |
| مطلوب | لا |
| الافتراضي | `'background'` |

إعداد توافق. يفحص `sync()` الأصلي التوفر فقط؛ ينزّل تطبيقك الحزمة المختارة ويطبقها صراحة.

### `requireSignature`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

التحديثات الموقعة هي الافتراضية. يتطلب تعطيلها أيضًا `allowUnsignedDevelopmentUpdates: true`، وتتجاهل النسخ الأصلية الإنتاجية هذا الاستثناء التطويري. راجع [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature).

### `checksumAlgorithm`

| | |
|---|---|
| النوع | `ChecksumAlgorithm` |
| مطلوب | لا |
| الافتراضي | `'SHA-256'` |

راجع [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm).

### `publicKey`

| | |
|---|---|
| النوع | `string` بصيغة PEM |
| مطلوب | عند `requireSignature: true` |
| الافتراضي | — |

المفتاح العام للتحقق من توقيعات الحزم.

### `checkInterval`

| | |
|---|---|
| النوع | `number` **بالمللي ثانية** |
| مطلوب | لا |
| الافتراضي | `86400000`، أي 24 ساعة في الإعدادات المشتركة |

:::warning جدولة الفحص
تستخدم `PluginInitConfig.checkInterval` و`LiveUpdateConfig.checkInterval` المللي ثانية. لا يجدول أي منهما فحوص Live Update الأصلية. `BackgroundUpdateConfig.checkInterval` إعداد منفصل للجدولة؛ راجع سلوكه بحسب المنصة. استدعِ `checkForUpdate()` عند فتح التطبيق أو استئنافه لفحص متوقع.
:::

---

## ضبط التنزيل

### `maxBundleSize`

| | |
|---|---|
| النوع | `number` بالبايت |
| مطلوب | لا |
| الافتراضي | `100 * 1024 * 1024`، أي 100 MB |

الحد الأقصى لحجم الحزمة. ترمي الحزم الأكبر `SIZE_LIMIT_EXCEEDED` بغض النظر عن حدود المنصة.

### `maxUncompressedBundleSize`

| | |
|---|---|
| النوع | `number` بالبايت |
| مطلوب | لا |
| الافتراضي | `500 * 1024 * 1024`، أي 500 MB |

يحد الحجم الكلي بعد فك ZIP لمنع تمدد الملفات المضغوطة الخبيثة.

### `enableDeltaUpdates`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

يقبل ترقيعات `NUDELTA/1` المتحقق منها، مع الرجوع التلقائي إلى الحزمة الكاملة الموقعة.

### `downloadTimeout`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | لا |
| الافتراضي | `30_000`، أي 30 ثانية |

مهلة كل طلب تنزيل.

### `retryAttempts`

| | |
|---|---|
| النوع | `number` |
| مطلوب | لا |
| الافتراضي | `3` |

عدد إعادة محاولات التنزيل الفاشل.

### `retryDelay`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | لا |
| الافتراضي | `1_000`، أي ثانية |

الفاصل بين محاولات الإعادة.

### `cacheExpiration`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | لا |
| الافتراضي | `86_400_000`، أي 24 ساعة |

مدة الاحتفاظ بالحزم المنزّلة غير المطبقة في مخبأ الجهاز قبل تنظيفها.

---

## الأمان والتحقق

### `enableSignatureValidation`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

مفتاح عام للتحقق من التوقيع. يُنصح باستخدام `requireSignature` الأدق للتحكم فيه؛ بقي الحقل للتوافق مع الإصدارات السابقة.

### `security`

| | |
|---|---|
| النوع | [`SecurityConfig`](../security/overview.md) |
| مطلوب | لا |
| الافتراضي | `{ enforceHttps: true, validateInputs: true }` |

إعدادات أمان متداخلة. راجع [الأمان — نظرة عامة](../security/overview.md).

---

## حقن نظام الملفات والتفضيلات

### `filesystem`

| | |
|---|---|
| النوع | `typeof Filesystem` من `@capacitor/filesystem` |
| مطلوب | لا؛ يُكتشف تلقائيًا |
| الافتراضي | يُستورد عند الحاجة |

مرّر نسخة `@capacitor/filesystem` للتحكم في تنفيذ نظام الملفات الذي تستخدمه الإضافة، مثل بديل اختباري. تتركه معظم التطبيقات `undefined`.

### `preferences`

| | |
|---|---|
| النوع | `typeof Preferences` من `@capacitor/preferences` |
| مطلوب | لا؛ يُكتشف تلقائيًا |
| الافتراضي | يُستورد عند الحاجة |

مثل `filesystem`، لكن لـ`@capacitor/preferences` المستخدم لحفظ حالة الإضافة.

---

## تحديث التطبيق الأصلي ومراجعته

### `appStoreId`

| | |
|---|---|
| النوع | `string` |
| مطلوب | نعم لتحديث التطبيق ومراجعته على iOS |
| الافتراضي | — |

معرّف App Store الرقمي لنسخة iOS. راجع [`AppUpdateConfig.appStoreId`](../app-update/config.md).

### `packageName`

| | |
|---|---|
| النوع | `string` |
| مطلوب | نعم لتحديث التطبيق ومراجعته على Android |
| الافتراضي | لا يوجد؛ اضبط اسم حزمة Android لمسارات المتجر |

اسم حزمة بنمط Java. راجع [`AppUpdateConfig.packageName`](../app-update/config.md).

### `webReviewUrl`

| | |
|---|---|
| النوع | `string` |
| مطلوب | موصى به لتغطية المنصات |
| الافتراضي | — |

عنوان مراجعة احتياطي للمنصات التي لا تملك واجهة مراجعة أصلية. راجع [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl).

---

## السجلات

### `enableLogging`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

عند `true`، يصدر SDK سجلات تشخيص منظمة عبر المسجّل المضبوط. اجمعه مع `SecurityConfig.logSecurityEvents` للأحداث الأمنية.

```typescript
enableLogging: import.meta.env.DEV
```

---

## إعدادات موصى بها للإنتاج

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
تم التحقق من مرجع الإعدادات مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-12-03</strong>. وثّقه فريق Native Update.
</div>
