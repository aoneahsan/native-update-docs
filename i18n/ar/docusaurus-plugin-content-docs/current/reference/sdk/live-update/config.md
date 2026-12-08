---
sidebar_position: 6
title: Live Update — الإعدادات
description: مرجع جميع حقول LiveUpdateConfig التي تضبط سلوك تحديث الويب، مع الأنواع والقيم الافتراضية وإعدادات الإنتاج.
keywords: [LiveUpdateConfig, native-update config, native-update options, native-update channel, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — الإعدادات

`LiveUpdateConfig` قسم Live Update في `UpdateConfig` الذي تقبله `NativeUpdate.configure({ liveUpdate: ... })` قبل التهيئة. أما `NativeUpdate.initialize()` فتقبل حقول `PluginInitConfig` المسطّحة. يحتاج مسار التحديث المستضاف في الإنتاج إلى معرّف التطبيق وعنوان خادم HTTPS ومفتاح API للتطبيق ومفتاح عام للتوقيع.

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## النوع الكامل

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## مرجع الحقول

### `appId`

| | |
|---|---|
| النوع | `string` |
| مطلوب | **نعم** |
| الافتراضي | — |

UUID الذي يصدره خادم Native Update للتطبيق. يحدد التطبيق الذي يسمح للجهاز بتنزيل حزمه، وهو منفصل عن معرّف الحزمة الأصلية في `capacitor.config.ts`.

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

---

### `serverUrl`

| | |
|---|---|
| النوع | `string` |
| مطلوب | **نعم عند استخدام Live Update** |
| الافتراضي | — |

عنوان HTTPS لخادم التحديث. **يُرفض HTTP** عند البدء؛ استخدم HTTPS حتى في التطوير. الشرطة المائلة الأخيرة اختيارية. تضيف الإضافة `/v1/updates/check` بنفسها؛ لذا يكون عنوان الخادم المستضاف:

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

---

### `apiKey`

| | |
|---|---|
| النوع | `string` |
| مطلوب | **نعم للخادم المستضاف**؛ يُتخطى أو يُرفض كل فحص بدونه |
| منذ | v3.1.3؛ كانت الإصدارات الأقدم تقبله عبر `initialize({ apiKey })` المسطحة فقط |
| الافتراضي | — |

مفتاح API للتطبيق، يُرسل في ترويس `X-API-Key` لكل فحص تحديث على الويب والمنصات الأصلية منذ v3.1.3. أنشئه أو انسخه أو دوّره أو احذفه في لوحة التحكم: **Apps ← تطبيقك ← API Keys**. الحد الأقصى ثلاثة مفاتيح نشطة للتطبيق، وتُقيّد عمليات إدارتها بالمعدل.

```typescript
apiKey: 'nu_app_…'
```

---

### `channel`

| | |
|---|---|
| النوع | `string` |
| مطلوب | لا |
| الافتراضي | `'production'` بحسب عرف الخادم؛ لا يفرض SDK قائمة |

قناة الإصدار التي يتابعها الجهاز. القيم الشائعة `production` و`staging` و`beta` و`dev`. يمكن التبديل أثناء التشغيل عبر [`setChannel()`](./methods.md#setchannel).

---

### `autoUpdate`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

باقٍ في النوع للتوافق. يفحص `sync()` على Android وiOS التوفر فقط مهما كانت قيمته. للتثبيت، استدعِ [`checkForUpdate()`](./methods.md#checkforupdate) ثم [`downloadUpdate()`](./methods.md#downloadupdateoptions) ثم [`applyUpdate()`](./methods.md#applyupdatebundleid) صراحة. أبقه `false` واختر موعد التنزيل في تطبيقك.

---

### `updateStrategy`

| | |
|---|---|
| النوع | [`UpdateStrategy`](./enums.md#updatestrategy) |
| مطلوب | لا |
| الافتراضي | `'background'` |

إعداد توافق. يفحص `sync()` الأصلي الحالي التوفر ولا يطبق الحزمة بحسب هذه القيمة. اختر موعد التنزيل والتطبيق في مسار الواجهة.

---

### `publicKey`

| | |
|---|---|
| النوع | `string` بصيغة PEM |
| مطلوب | عند `requireSignature: true` |
| الافتراضي | — |

مفتاح RSA عام بصيغة PEM ينشئه `npx native-update keys generate` بحجم 2048 أو 4096 بت. ضمّن الجزء **العام** في إعدادات التطبيق، وأبقِ الجزء **الخاص** في CI أو خادم التوقيع بعيدًا عن النسخة الأصلية.

---

### `requireSignature` {#requiresignature}

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

يجب أن تحمل كل حزمة منزّلة توقيع RSA-SHA256 صالحًا وفق `publicKey`. يتطلب تعطيله `allowUnsignedDevelopmentUpdates: true` صراحة، وتتجاهل النسخ الأصلية الإنتاجية هذا الاستثناء وتظل تطلب التوقيع.

---

### `checksumAlgorithm` {#checksumalgorithm}

| | |
|---|---|
| النوع | [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) |
| مطلوب | لا |
| الافتراضي | `'SHA-256'` |

خوارزمية التحقق من سلامة الحزمة. يجب أن تطابق مجموع التحقق في بيانات الحزمة. توقيع RSA-SHA256 فحص منفصل لبايتات ZIP الأصلية.

---

### `checkInterval`

| | |
|---|---|
| النوع | `number` بالمللي ثانية |
| مطلوب | لا |
| الافتراضي | `86400000`، أي 24 ساعة في الإعدادات المشتركة؛ لا يجدول Live Update الأصلي فحصًا |

خيار توافق يُقاس بالمللي ثانية. لا يجدول تنزيل Live Update أو فحص عامل الخدمة. استدعِ `checkForUpdate()` عند فتح التطبيق أو استئنافه؛ لدى [واجهة تحديث الخلفية](/reference/sdk/background-update/overview) مجدول وإعدادات مستقلان.

---

### `allowEmulator`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `false` |

مع `false`، تفشل المزامنة على المحاكيات بـ`PLATFORM_NOT_SUPPORTED`. اضبط `true` للاختبارات على المحاكي، وأبقها `false` في نسخ الإنتاج.

---

### `mandatoryInstallMode`

| | |
|---|---|
| النوع | [`InstallMode`](./enums.md#updatemode) |
| مطلوب | لا |
| الافتراضي | `'immediate'` |

إعداد توافق. لا يفرض `sync()` الأصلي الحالي إعادة تحميل أو تطبيق تحديث إلزامي. يجب أن ينفذ تطبيقك مسار الإلزام ويطبق الحزمة المنزّلة صراحة.

---

### `optionalInstallMode`

| | |
|---|---|
| النوع | [`InstallMode`](./enums.md#updatemode) |
| مطلوب | لا |
| الافتراضي | `'on_next_restart'` |

إعداد توافق. لا يجهز `sync()` الأصلي تحديثًا اختياريًا أو يطبقه؛ يختار تطبيقك متى ينزّله ويطبقه.

---

### `maxBundleSize`

| | |
|---|---|
| النوع | `number` بالبايت |
| مطلوب | لا |
| الافتراضي | 100 MB |

حد صارم لحجم التنزيل؛ تُرفض الحزم الأكبر قبل التثبيت.

---

### `maxUncompressedBundleSize`

| | |
|---|---|
| النوع | `number` بالبايت |
| مطلوب | لا |
| الافتراضي | 500 MB |

يحد الحجم الإجمالي بعد فك ZIP، مستقلًا عن `maxBundleSize`، ويحمي مثبّتات المنصات من الملفات المضغوطة الخبيثة.

---

### `enableDeltaUpdates`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | لا |
| الافتراضي | `true` |

يستخدم ترقيع `NUDELTA/1` موثقًا عندما يعلنه الخادم للحزمة الحالية. يعود تلقائيًا إلى ZIP الكامل الموقّع عند أي اختلاف أو فشل في الترقيع.

---

### `allowUnsignedDevelopmentUpdates`

| | |
|---|---|
| النوع | `boolean` |
| مطلوب | فقط عند `requireSignature: false` |
| الافتراضي | `false` |

استثناء صريح للتطوير فقط. تتجاهله النسخ الأصلية الإنتاجية؛ لا تفعّله في إعدادات الإنتاج.

---

### `allowedHosts`

| | |
|---|---|
| النوع | `string[]` |
| مطلوب | لا |
| الافتراضي | `[]`؛ تقبل كل مضيف HTTPS |

قائمة المضيفين المسموحين لتنزيل الحزم والترقيعات. عند عدم فراغها، يُرفض أي URL لمضيف غير مدرج بـ`INSECURE_URL`. `setUpdateUrl()` دالة مهملة بلا أثر؛ استدعِ `reset()` ثم أعد التهيئة لتغيير الإعدادات المقفلة.

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## إعدادات موصى بها للإنتاج

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## إعدادات موصى بها للتطوير

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning للتطوير فقط
وضع الحزم غير الموقعة لمسارات التصحيح الصريحة وحدها؛ تتجاهله النسخ الأصلية الإنتاجية. تظل عناوين Live Update تحتاج HTTPS في التطوير؛ استخدم TLS محليًا موثوقًا أو نفقًا.
:::

---

<div className="nu-author-card">
تم التحقق من مرجع الإعدادات مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-08-05</strong>. وثّقه فريق Native Update.
</div>
