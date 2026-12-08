---
sidebar_position: 1
title: الأمان — نظرة عامة
description: شرح طبقات الأمان في native-update وgetSecurityInfo وSecurityConfig وتثبيت الشهادات والتوقيع والتحقق من المدخلات.
keywords: [native-update security, getSecurityInfo, SecurityConfig, certificate pinning, capacitor security, OTA security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# الأمان — نظرة عامة

**تكشف واجهة الأمان في `native-update` إعدادات الحماية الجارية عبر `getSecurityInfo()`، وتتيح تقييد النقل بتثبيت الشهادات عبر `CertificatePinning`، وتقدم رموز `UpdateErrorCode` للتعامل مع أنواع الفشل.** يدخل توقيع الحزم والتحقق من مجموعها ضمن الأمان أيضًا، لكنهما يُضبطان في [`LiveUpdateConfig`](../live-update/config.md) لأنهما متعلقان بدورة حياة الحزمة.

ابدأ هنا لفهم النموذج، ثم راجع:

- [رموز الأخطاء](./error-codes.md): قائمة `UpdateErrorCode` الكاملة وأسبابها ومعالجتها.
- [تثبيت الشهادة](./certificate-pinning.md): نوعا `CertificatePinning` و`CertificatePin` وخطوات استخراج البصمة.

## ثلاث طبقات للأمان

يمكن ضبط كل طبقة على حدة، وتعمل معًا:

| الطبقة | ما تحميه | طريقة الضبط |
|---|---|---|
| **النقل**: HTTPS وتثبيت الشهادة | هجمات الشبكة، مثل الوسيط واختطاف DNS وشبكات Wi-Fi الخبيثة | [`SecurityConfig.enforceHttps`](#enforcehttps) و[`SecurityConfig.certificatePinning`](#certificatepinning) |
| **سلامة الحزمة**: مجموعات التحقق | اختلاف بايتات التنزيل عن المجموع في بيانات التحديث | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **أصالة الحزمة**: التوقيع | التحقق بمفتاح التوقيع الذي يثق به التطبيق المضيف | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) مع `publicKey` |

يكشف مجموع التحقق عدم التطابق مع بيانات الخادم، لكنه لا يثبت مستقلًا من اختار تلك البايتات. عند تفعيل التحقق من التوقيع، تربط صحة التوقيع الحزمة بالمفتاح الخاص المطابق للمفتاح العام الموثوق في التطبيق. إذا أدار الخادم مفتاح التوقيع، صار الخادم جزءًا من حد الثقة هذا.

## ما تعيده `getSecurityInfo()`

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

تتيح فحص الإعدادات التي تُبلغ بها الإضافة. عند تقييم الدمج، افحص إعدادات التهيئة الحقيقية ونتيجة التحقق على جهاز؛ لا تثبت الاستجابة وحدها أن كل تنزيل خضع للتحقق.

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| الحقل | النوع | الوصف |
|---|---|---|
| `enforceHttps` | `boolean` | `true` إذا كانت عناوين HTTP مرفوضة. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | إعدادات تثبيت الشهادة؛ `enabled: false` عند تعطيله. |
| `validateInputs` | `boolean` | قيمة إعداد التحقق من المدخلات؛ الافتراضي الحالي `true`، لكنها لا تضمن فحص كل قيمة مقدمة من المستدعي. |
| `secureStorage` | `boolean` | قدرة التخزين الآمن الأصلية. تشفّر أداة Android قيمها بـAES-GCM ومفتاح AndroidKeyStore قبل حفظها في تفضيلات خاصة، ولـiOS أداة Keychain. لا يعني ذلك أن كل حالة في SDK تستخدم الأداة. |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

مرّره تحت المفتاح الأعلى `security` في `PluginInitConfig`.

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps` {#enforcehttps}

| | |
|---|---|
| النوع | `boolean` |
| الافتراضي | `true` |

يجب أن تستخدم جميع عناوين الخادم والحزم والترقيعات HTTPS. يُرفض ضبط الحقل على `false`؛ استخدم نقطة TLS محلية موثوقة أو نفقًا أثناء التطوير.

```typescript
security: { enforceHttps: true }
```

### `certificatePinning` {#certificatepinning}

| | |
|---|---|
| النوع | [`CertificatePinning`](./certificate-pinning.md) |
| الافتراضي | `{ enabled: false, pins: [] }` |

عند `enabled: true`، يقارن SDK الأصلي تجزئات `sha256/<base64>` للمفاتيح العامة SPKI في سلسلة TLS الموثقة بقيم `pins`. راجع [تثبيت الشهادة](./certificate-pinning.md) للاستخراج والتدوير.

### `validateInputs`

| | |
|---|---|
| النوع | `boolean` |
| الافتراضي | `true` |

يوفر مدير الأمان الأصلي فحص العناوين والمسارات، وتفحص معالجة الحزم إدخالات الأرشيف وحدود الحجم. تعرض `getSecurityInfo()` هذا الحقل بقيمة `true` حاليًا؛ تحقق من مسار البيانات الذي تعتمد عليه بدل اعتبار العلم دليلًا على فحص كل وسيط عبر الجسر.

### `secureStorage` *(مهمل)*

| | |
|---|---|
| النوع | `boolean` |
| الافتراضي | `true` دائمًا |

الإعداد مهمل منذ v2 ولا يستطيع تعطيل أداة التخزين الآمن الأصلية:

- **Android:** تشفّر القيم المكتوبة عبر الأداة بـAES-GCM ومفتاح AndroidKeyStore، ثم تحفظها في `SharedPreferences` خاصة.
- **iOS:** تستخدم القيم المكتوبة عبر الأداة Keychain، وتخزن الإضافة أيضًا حالة الحزم غير السرية في `UserDefaults`.
- **الويب:** افحص إعدادات التطبيق المضيف ومسارات التخزين مستقلًا؛ لا يصف هذا العلم الأصلي تخزين المتصفح.

تُتجاهل قيمة `false` لهذا الحقل.

### `logSecurityEvents`

| | |
|---|---|
| النوع | `boolean` |
| الافتراضي | `false` |

عند تفعيله، يمكن لمديري الأمان الأصليين تسجيل معلومات تشخيص محلية لإخفاقات التحقق المدعومة. لا يرسل العلم قياس استخدام إلى خدمة مراقبتك، ولا يضمن حدثًا لكل فشل أمني. أبقِ مفاتيح API وأسرار الحزم خارج السجلات.

---

## إعدادات موصى بها للإنتاج

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

وتحت `LiveUpdateConfig`:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## تغطية التهديدات بإيجاز

| التهديد | التخفيف |
|---|---|
| اعتراض تنزيل التحديث | HTTPS، مع تثبيت الشهادة اختياريًا إذا استطعت إدارة تدوير البصمات بأمان |
| إصدار هيئة شهادات مخترقة شهادة زائفة لنطاق التحديث | يضيّق تثبيت الشهادة المضبوط مفاتيح TLS المقبولة |
| خادم مخترق ينشر حزمة خبيثة على قناة | قد يرفضها التحقق من حزمة يوقعها المستدعي إذا بقي مفتاح التوقيع خارج الخادم؛ التوقيع الذي يديره الخادم لا يفصل حد الثقة |
| تغير بايتات أو تنزيل ناقص | التحقق من مجموع الحزمة، وهو مفعّل دائمًا |
| اجتياز مسار داخل ZIP | تنقية الأرشيف المفعّلة دائمًا وترمي `PATH_TRAVERSAL` |
| تجاوز حجم الحزمة للحد | `maxBundleSize` ويرمي `SIZE_LIMIT_EXCEEDED` |
| تسرب عنوان HTTP إلى الإعدادات | يرفضه `enforceHttps` مع `INSECURE_URL` |
| اختراق مفتاح التوقيع | أنشئ مفتاحًا جديدًا ووقّع الحزم ثانية واشحن `publicKey` الجديد في نسخة أصلية |
| إعادة تشغيل حزمة قديمة ضعيفة | يرفض الخادم تنزيل إصدار أقدم. يفحص مدير تحديث الويب الإصدار النشط وأعلى إصدار مطبق محفوظًا للقناة؛ لا يوجد خيار `LiveUpdateConfig.allowDowngrade` |

## أسئلة شائعة

### هل يمكن تعطيل فحص التوقيع مؤقتًا لإصلاح عاجل؟

لا يُنصح بذلك؛ قيمة التحقق من التوقيع تأتي من تطبيقه دون استثناء. إذا تعطل التوقيع في CI، فأصلحه بدل تجاوز الفحص على الأجهزة.

### كيف أدوّر مفتاح التوقيع دون تعطيل النسخ القديمة؟

تقبل إعدادات التطبيق الحالية مفتاحًا عامًا واحدًا لتوقيع حزم OTA. انشر نسخة أصلية جديدة تحمل المفتاح الجديد، واستمر بتوقيع إصدارات النسخ القديمة بمفتاحها حتى تنتقل إلى النسخة الجديدة. التفاصيل في [تدوير مفاتيح التوقيع](/how-to/rotate-signing-keys).

### هل يكسر تجديد الشهادة تثبيتها؟

فقط إذا لم تطابق أي بصمة SPKI مضبوطة السلسلة الموثقة. قد تحتفظ الشهادة النهائية المجددة بمفتاحها؛ وقد تبقى بصمة الوسيط صالحة عند تجديدها. ضمّن بصمة احتياطية وخطط للتدوير قبل إزالة المفتاح القديم.

### ماذا لو كانت ساعة المستخدم خاطئة كثيرًا؟

لا يعتمد التوقيع ومجموع التحقق على الوقت، لكن التحقق من صلاحية شهادة TLS يعتمد عليه. إذا كانت الساعة متأخرة أو متقدمة بسنوات، قد يرفض HTTPS الاتصال. لا يخفي SDK هذا الخطأ؛ على المستخدم تصحيح الساعة.

### هل الحزم مشفرة على الجهاز؟

تُخزَّن الأرشيفات في مجلد بيانات التطبيق المعزول، داخل التخزين الداخلي على Android وحاوية التطبيق على iOS. تشفّر أنظمة التشغيل الحديثة هذا التخزين افتراضيًا (iOS 8+ وAndroid 7+ مع Direct Boot). لا يضيف SDK طبقة تشفير أخرى، لأن من يستطيع قراءة بيانات التطبيق المعزولة يكون قد اخترق عزل النظام.

### أين تذهب بيانات `logSecurityEvents`؟

إلى المسجّل المضبوط عبر `enableLogging`. لا يرسل SDK البيانات إلى جهة خارجية؛ اربط المسجّل بنظام مراقبتك مثل Sentry أو خادمك.

---

<div className="nu-author-card">
وثّق فريق Native Update هذه الصفحات اعتمادًا على <code>src/definitions.ts</code> في مستودع الإضافة. هل وجدت اختلافًا؟ <a href="https://nativeupdate.aoneahsan.com/contact">أخبرنا</a>.
</div>
