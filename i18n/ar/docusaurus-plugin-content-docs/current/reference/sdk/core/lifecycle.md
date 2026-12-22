---
sidebar_position: 1
title: النواة — دورة الحياة
description: مرجع دوال التهيئة وفحصها وضبط الإضافة وإعادة تعيينها وتنظيف مواردها، مع ترتيب الاستدعاء الصحيح.
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update lifecycle, plugin lifecycle]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# النواة — دورة الحياة

تدير خمس دوال في `NativeUpdatePlugin` دورة حياة الإضافة. تعتمد جميع دوال الواجهات الأخرى على اكتمال `initialize()`.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| الدالة | متى تُستدعى |
|---|---|
| [`initialize(config)`](#initialize) | مرة عند بدء التطبيق وقبل أي استدعاء آخر |
| [`isInitialized()`](#isinitialized) | للفحص الاحتياطي والاختبارات وشاشات التشخيص |
| [`configure(config)`](#configure) | صيغة بديلة للضبط الأول؛ تُقفل بعد التهيئة |
| [`reset()`](#reset) | لمسح الحزم والإعدادات ثم إتاحة التهيئة من جديد |
| [`cleanup()`](#cleanup) | لتحرير الموارد الحالية؛ يختلف التنفيذ بحسب المنصة |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

أول استدعاء. يهيئ التخزين ويتحقق من الإعدادات، ويكتمل الوعد عندما تصبح الإضافة جاهزة. تُضبط جدولة الخلفية منفصلة عبر `enableBackgroundUpdates()`.

**الوسيطات:** جميع حقول `PluginInitConfig` موضحة في [النواة — الإعدادات](./config.md).

**الأخطاء:** `INVALID_CONFIG` عند فقد حقل أو خروج قيمة عن المجال، و`STORAGE_ERROR` عند تعذر الوصول إلى مساحة التطبيق.

**تكرار الاستدعاء:** يقبل Android الإعدادات المطابقة ويرفض تغييرها بعد التهيئة. يرفض iOS استدعاء `initialize()` أصليًا مرة ثانية حتى `reset()`. يعود تنفيذ الويب إذا كان مهيأً بالفعل. استدعِ `initialize()` مرة في مسار بدء التطبيق، واستخدم `reset()` قبل تعديل إعدادات مقفلة عن قصد.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning موضع الاستدعاء
استدعِ `initialize()` من ملف دخول التطبيق، مثل `src/main.ts` أو`src/main.tsx` أو`App.vue`، **قبل** تركيب الواجهة. استدعاؤها من مكوّن عميق يجعل حالة الإضافة تعتمد على المكوّن الذي عُرض أولًا.
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

فحص غير متزامن يعيد `true` بعد اكتمال `initialize()`. يفيد في الشيفرة الاحتياطية والاختبارات.

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

يضبط الإضافة ويهيئها بإحدى الصيغتين المقبولتين. لا تصح الدالة إلا قبل التهيئة؛ بعدها ترفض بـ`INVALID_CONFIG` لأن إعدادات خادم التحديث والثقة ثابتة للجلسة.

```typescript
// Style A — pass a complete UpdateConfig directly:
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Style B — pass a full PluginInitConfig wrapped in { config: ... }:
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

فضّل `initialize()` في الشيفرة الجديدة. تظل `setChannel()` الطريقة المدعومة لتفضيل القناة وقت التشغيل. لتغيير عنوان الخادم أو مفتاح API أو المفتاح العام أو المضيفين المسموحين أو سياسة التوقيع، استدعِ `reset()` ثم هيّئ الإضافة ثانية. `setUpdateUrl()` دالة مهملة بلا أثر.

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

تلغي التنزيلات النشطة، وتحذف حزم OTA المنزّلة والإصدارات المخبأة، وتزيل المستمعين، وتعيد الإعدادات الافتراضية، وتضع الإضافة في حالة غير مهيأة. يعود التطبيق إلى حزمة الويب المضمّنة في نسخته الأصلية. استدعِ `initialize()` بعدها قبل استخدام دوال التحديث.

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

تلغي التنزيلات النشطة دون إلغاء تهيئة الإضافة. يزيل تنفيذ الويب الحزم المنتهية أيضًا، ويلغي Android عمل الخلفية المجدول، ويلغي iOS مهمة التنزيل النشطة. استدعِها عند إنهاء الاختبارات أو جلسة تحديث.

- عند تنظيف بيئة الاختبار.
- عندما لا يحتاج التطبيق التنزيلات النشطة.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

استخدم `reset()` إذا احتجت مسح الحزم المخزنة وإعادة التهيئة بإعدادات خادم أو ثقة مختلفة.

---

## ترتيب الاستدعاء

```mermaid
stateDiagram-v2
    state "غير مهيّأ" as Uninitialised
    state "مهيّأ" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: أي استدعاء آخر للإضافة
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

قواعد عملية:

- لا تستدعِ دالة ميزة قبل اكتمال `initialize()`؛ ستحصل على `NOT_CONFIGURED`.
- اجعل للتطبيق المضيف مسار تهيئة واحدًا؛ يختلف التعامل مع التكرار بحسب المنصة كما سبق.
- لا تُقبل `configure()` إلا قبل التهيئة.
- تُبقي `cleanup()` الإضافة مهيأة؛ تتطلب `reset()` إعادة التهيئة.

---

## مدير الإضافة للاستخدامات المتقدمة {#plugin-manager-power-user-export}

تصدّر الإضافة `PluginManager` مباشرة للسيناريوهات المتقدمة، مثل أدوات اختبار مخصصة أو دمج SDK في دورة حياة إطار آخر:

```typescript
import { PluginManager } from 'native-update';
```

يقدم `PluginManager` أدوات دورة حياة أدنى مستوى تغلفها الواجهة السابقة. لا تحتاجه معظم التطبيقات؛ ذُكر هنا للإحاطة.

---

<div className="nu-author-card">
تم التحقق من مرجع دورة الحياة مقابل <code>src/definitions.ts</code> في مستودع الإضافة بتاريخ <strong>2026-05-11</strong>. وثّقه فريق Native Update.
</div>
