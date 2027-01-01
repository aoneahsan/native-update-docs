---
title: دليل الدمج باستخدام مساعدات التطوير
description: مرجع سريع لمساعدات التطوير التي تدمج Native Update في تطبيقات Capacitor.
sidebar_position: 9
mdx:
  format: md
---


مرجع سريع لمساعدات التطوير مثل Claude Code وCursor وCopilot عند دمج `native-update` في مشاريع Capacitor.

## التثبيت

```bash
yarn add native-update
```

## المفاهيم الأساسية

توفر Native Update خمس مجموعات من الوظائف:
1. **تحديثات الويب (OTA):** نشر تغييرات JS وHTML وCSS المتوافقة من دون إصدار ثنائي جديد عبر المتجر.
2. **تحديثات التطبيق:** إدارة تحديث النسخة الأصلية عبر Google Play أو App Store.
3. **تقييم التطبيق:** طلب التقييم من داخل التطبيق.
4. **التحديث الخلفي:** جدولة فحوص توفر التحديث الأصلية وإشعارات اختيارية.
5. **الحد الأدنى للإصدار (Update Floor):** أقدم إصدار لا تزال كل منصة تقبله؛ دونه يحدّث التطبيق نفسه، ثم يعرض إشعارًا، وفي وضع الحظر شاشة حظر كاملة.

## البدء السريع

### الإعداد الأساسي

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID issued by the dashboard; not the native package ID
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### تحديثات الويب (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### تحديثات المتجر

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

على Android، سجّل مستمع `appUpdateReady` قبل بدء التنزيل. عند جاهزية التحديث، اعرض خيار إعادة التشغيل، ولا تستدعِ `completeFlexibleUpdate()` إلا بعد موافقة المستخدم. على iOS، افتح صفحة التطبيق في App Store.

### تقييم التطبيق

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### الحد الأدنى للإصدار (الطبقة 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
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

يُعيَّن الحد الأدنى على الخادم لكل تطبيق ومنصة (`npx native-update floor set <app> --platform android --min-version 1.16.0`). ويحصل الويب دائمًا على `allow`. ودون الحد الأدنى تُجري الإضافة بنفسها تحديث Play الفوري وفحص OTA، وتنتظر حتى `firstRunWaitMinutes` (10) في التشغيل الأول، ثم تبلّغ `notice` مع `startsLeft`؛ وعند بلوغ `graceStarts` (3) من مرات التشغيل المحسوبة يبلّغ `mode: 'block'` القيمة `block`. ولنافذة Tauri أو إضافة متصفح تُستورد `createUpdateFloor` من `native-update/update-floor` (من دون استيراد Capacitor) مع `tauriUpdateStep` / `extensionUpdateStep`؛ وتحسب الإضافات `extensionGraceDays` (7) بدلًا من مرات التشغيل. صيغة الاتصال: `docs/protocol/CLIENT-PROTOCOL.md`، القسم 6.

**ما الذي تعرضه.** `opensLeft` هو عدد المرات التي سيُفتح فيها التطبيق قبل أن يُحظر. قيمته `null` في وضع observe الذي لا يحظر أبدًا: قل إن هناك تحديثًا مستحقًا ولا تذكر حدًا. ويعدّ `startsLeft` في وضع observe أيضًا، وآخر تشغيل فيه هو الذي يحظر. وفي الإضافات، لا تذكر `daysLeft` إلا عندما تكون قيمة `mode` هي `block`.

**الإضافات ونوافذ Tauri.** ثبّت [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` أو `/extension`): تقرأ في الأوقات المناسبة وتخبرك بما تعرضه. ولتتحكم بنفسك من هذه الحزمة، مرّر صفحتك وسيطًا ثالثًا: `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` أو `tauriUpdateNow(updater, openUrl, downloadUrl)`. تُفتح عندما لا يكون لدى الخادم رابط للمتجر؛ ومن دون أي منهما لا يجد Update Now ما يفتحه.

## مرجع API

### دوال تحديث الويب

| الدالة | الوصف | القيمة المعادة |
|--------|-------------|---------|
| `sync(options?)` | فحص التحديثات على Android وiOS؛ استخدم دوال التنزيل والتطبيق صراحةً | `Promise<SyncResult>` |
| `download(options)` | تنزيل إصدار محدد | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | تعيين حزمة التطبيق؛ تبدّل `'now'` (الافتراضي) فورًا، وتجهز `'next-start'` (من 4.4.5) للتشغيل البارد التالي | `Promise<void>` |
| `reload()` | إعادة تحميل التطبيق بالحزمة الحالية | `Promise<void>` |
| `reset()` | العودة إلى الحزمة الأصلية | `Promise<void>` |
| `current()` | جلب معلومات الحزمة الحالية | `Promise<BundleInfo>` |
| `list()` | عرض الحزم المنزّلة | `Promise<BundleInfo[]>` |
| `delete(options)` | حذف الحزم | `Promise<void>` |
| `notifyAppReady()` | تأكيد سلامة التحديث بعد الإقلاع | `Promise<void>` |
| `getLatest()` | فحص أحدث إصدار | `Promise<LatestVersion>` |
| `setChannel(channel)` | تغيير قناة التحديث | `Promise<void>` |
| `setUpdateUrl(url)` | دالة مهجورة لا تنفذ تغييرًا؛ استخدم إعادة الضبط والتهيئة | `Promise<void>` |

### دوال تحديث التطبيق

| الدالة | الوصف | القيمة المعادة |
|--------|-------------|---------|
| `getAppUpdateInfo()` | جلب معلومات تحديث المتجر | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | بدء مسار التحديث الفوري | `Promise<void>` |
| `startFlexibleUpdate()` | بدء التنزيل المرن في الخلفية | `Promise<void>` |
| `completeFlexibleUpdate()` | تثبيت التحديث المنزّل | `Promise<void>` |
| `openAppStore(options?)` | فتح صفحة التطبيق في المتجر | `Promise<void>` |

### دوال تقييم التطبيق

| الدالة | الوصف | القيمة المعادة |
|--------|-------------|---------|
| `requestReview()` | طلب التقييم داخل التطبيق | `Promise<ReviewResult>` |
| `canRequestReview()` | فحص أهلية طلب التقييم | `Promise<CanRequestReviewResult>` |

### دوال الحد الأدنى للإصدار

| الدالة | الوصف | القيمة المعادة |
|--------|-------------|---------|
| `checkUpdateFloor({ trigger })` | قراءة الحد الأدنى واتخاذ القرار؛ قيمة `trigger` هي `cold-start` أو `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | آخر قرار، من دون طلب | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | إخفاء الإشعار حتى التشغيل التالي (ولا تُخفى شاشة الحظر أبدًا) | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | فتح صفحة المتجر للتحديث | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | محو الحالة المحفوظة للحد الأدنى (للاختبار) | `Promise<void>` |

## خيارات الإعداد

تقبل `configure()` كائن `UpdateConfig` متداخلًا، مع قسم اختياري لكل ميزة:

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

راجع القائمة الكاملة لحقول كل قسم في `src/definitions.ts` أو [دليل الإعداد](https://docs.nativeupdate.com/reference/sdk/core/config/).

## مستمعو الأحداث

الأحداث المتاحة (أنواع البيانات في `src/definitions.ts`):

| الحدث | متى يصدر |
|-------|------------|
| `downloadProgress` | يتقدم تنزيل حزمة OTA (`{ percent, bytesDownloaded, totalBytes, bundleId }`) |
| `updateStateChanged` | تتغير حالة الحزمة من انتظار إلى تنزيل، ثم جاهزية أو تفعيل أو فشل |
| `backgroundUpdateProgress` | يتقدم الفحص الخلفي عبر مراحله |
| `backgroundUpdateNotification` | يُعرض إشعار التحديث الخلفي أو يُضغط عليه |
| `appUpdateStateChanged` / `appUpdateProgress` | تتغير حالة تحديث نسخة المتجر الأصلية أو تقدمه |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | تمر دورة تحديث المتجر بمراحلها |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | يتفاعل المستخدم مع إشعار تحديث التطبيق |
| `updateFloorChanged` | صدور قرار جديد بشأن الحد الأدنى (`UpdateFloorStatus`: ‏`verdict` و`opensLeft` و`startsLeft` و`daysLeft` و`noticeDismissed` وغيرها) |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## قنوات التحديث

| القناة | الاستخدام المعتاد |
|---------|-------------|
| `development` | بنى داخلية وحزم اختبار |
| `staging` | التحقق قبل الإصدار |
| `production` | المستخدمون الفعليون |

لا تحدد أسماء القنوات فاصلًا زمنيًا للفحص الآلي أو سياسة تثبيت. يختار التطبيق الأصلي موعد استدعاء `checkForUpdate()` و`downloadUpdate()` و`applyUpdate()`.

## متطلبات الخادم

أسهل طريق هو الخادم المستضاف في [nativeupdate.com](https://nativeupdate.com): سجّل التطبيق في لوحة التحكم، وارفع الحزم، واحصل على `serverUrl` ومفتاح API. إذا شغّلت خادمك، فعليه تطبيق هذا العقد؛ راجع [متطلبات الخادم](https://docs.nativeupdate.com/backend/overview/).

### GET {serverUrl}/v1/updates/check?channel={channel}

ترسل الإضافة الترويسات `X-API-Key` و`X-Device-ID` و`X-Current-Version` و`X-Platform`، إضافةً إلى `X-App-Version` عند معرفته. وترسل النسخ الأصلية ترويسات هوية العميل (`X-Android-Package` و`X-Android-Cert-Sha256` أو `-Sha1` و`X-Ios-Bundle-Id`)؛ راجع قسم تقييد المفتاح أدناه.

تعود الاستجابة `200` مع `available: false` عند عدم وجود تحديث، أو `200` مع البيانات الآتية:

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

يجب أن يكون `downloadUrl` رابط HTTPS يعيد ملف ZIP للحزمة.

يضيف الحد الأدنى ثلاثة مسارات للأجهزة بالمفتاح نفسه: `GET /v1/update-floor?platform=` الذي يجيب بـ `{"floor": {...}}` أو `{"floor": null}`، و`POST /v1/update-floor/reports` و`/v1/update-floor/recovered`. والخادم الذي لا يقدّمها يُبقي كل تطبيق على `allow`. الصيغ: `docs/protocol/CLIENT-PROTOCOL.md`، القسم 6.

## تقييد مفتاح API بعملائك

صُمم مفتاح API ذي البادئة `nu_app_…` ليُضمَّن **داخل تطبيقك**؛ ولا تحتاج خادمًا خاصًا لمجرد إخفائه. يمكنك تقييد كل مفتاح بالعملاء المسموحين من لوحة التحكم (**Apps → API Keys → Restrictions**):

- **الويب:** الأصول المسموحة، مثل `https://app.example.com` حرفيًا أو النمط `https://*.example.com`. يضيف المتصفح ترويسة `Origin`، فيمكن لتطبيق الويب استدعاء واجهة التحديث مباشرةً. لكن العميل غير المتصفح يستطيع تزوير هذه الترويسة؛ لذا يقيّد أصل الويب الاستخدام المعتاد في المتصفح ولا يثبت هوية المتصل. تسمح `/v1/*` بـ CORS، ويفرض قيد المفتاح الفحص في الخادم.
- **Android:** حدد اسم الحزمة وبصمة شهادة التوقيع SHA-256 أو SHA-1 باستخدام `keytool -list -printcert`. أضف شهادة مفتاح الرفع وشهادة Play App Signing معًا.
- **iOS:** حدد معرّف حزمة التطبيق.

يعمل المفتاح **بلا قيود** من أي مكان افتراضيًا. إذا لم يستوفِ العميل قيوده، تعود `403 { error: { code: "API_KEY_RESTRICTED", … } }`.

ترسل الإضافة الترويسات اللازمة تلقائيًا أثناء فحوص التحديث الأصلية. إذا نفذت طلب `fetch` **بنفسك**، فاقرأ الهوية وأضف الترويسات:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**المتطلبات وحدود الحماية:** لا تعمل قيود Android وiOS إلا مع التطبيقات المبنية باستخدام **native-update 3.2.0 أو أحدث**. لا ترسل النسخ الأقدم بيانات الهوية، ولذلك تُحجب عند تفعيل قيد Android أو iOS. أما قيود الويب فتعمل مع أي نسخة. ترويسات هوية التطبيق الأصلي **يصرّح بها العميل نفسه**، كما في قيود مفاتيح Google Maps؛ فتحد إعادة استخدام المفتاح العارضة وعبر المواقع وإساءة استهلاك الحصة، لكنها لا تمنع مهاجمًا يعيد إرسال الترويسات يدويًا. يتحكم المتصفح في `Origin` ضمن المتصفح فقط، ويمكن تزويرها خارجه.

## أدوات CLI

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

ارفع الحزمة الناتجة عبر لوحة التحكم أو واجهة الإدارة العامة أو أمر `deploy` أدناه.

## واجهة الإدارة العامة ورموز الوصول

تتوفر إجراءات لوحة التحكم عبر HTTP API أيضًا: إنشاء التطبيقات وإعدادها، وإنشاء مفاتيح API وتدويرها، وإدارة مفتاح التوقيع، ونسخ keystore احتياطيًا، ورفع الحزم ونشرها وترقيتها وتعديل إتاحتها. يمكنك إدارة دورة الإصدار من CI أو شيفرة تشغيلية أو مساعد.

**يوجد نوعان من الرموز ولا يحل أحدهما محل الآخر.**

| الرمز | البادئة | من يستخدمه | موضع حفظه |
|---|---|---|---|
| مفتاح API للتطبيق | `nu_app_…` | الإضافة داخل تطبيقك (`/api/v1/updates/check`) | يُضمّن في التطبيق ويُقيّد بالعملاء. |
| **رمز وصول إداري** | `nu_pat_…` | **أنت أو CI أو مساعد** (`/api/public/v1/*`) | **سر في الخادم أو CI فقط؛ لا تضعه في المتصفح أو المستودع.** |

رمز الوصول سر مرتبط بالمستخدم وبلا قيود أصل. يستطيع من يحوزه إدارة التطبيقات المشمولة به؛ فتعامل معه ككلمة مرور.

**إنشاء رمز:** لوحة التحكم ← **Access Tokens** ← **New token**. حدد التطبيقات المسموحة، أو فعّل **All apps** لتشمل تطبيقاتك الحالية والمستقبلية. امنح أذونات حذف البنى أو التطبيقات أو المفاتيح عند الحاجة فقط. يمكنك نسخ الرمز من الصفحة لاحقًا.

**تُدار رموز الوصول من لوحة التحكم فقط.** لا توجد نقطة API لإنشائها أو تدويرها أو حذفها؛ لذلك لا يستطيع رمز مسرّب إصدار رمز آخر أو توسيع نطاقه. يعيد `GET /token` قيمة `all_apps` وقائمة تطبيقات الرمز.

### المصادقة

```
Authorization: Bearer nu_pat_…
```

عنوان الأساس: `https://api.nativeupdate.com/api/public/v1`. ويمكن استخدام `X-Access-Token: nu_pat_…` إذا كانت طبقة النقل تستعمل ترويسة `Authorization` لغرض آخر.

**ابدأ من هنا:** يخبر `GET /token` المساعد بهويته والتطبيقات المسموح بها، فلا يحتاج تخمين معرّف التطبيق:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### نقاط الاتصال

تقبل `{app}` المعرّف الرقمي **أو** سلسلة `app_id` التي يصدرها الخادم بصيغة UUID، مثل `550e8400-e29b-41d4-a716-446655440000`.

| الطريقة | المسار | الوظيفة |
|---|---|---|
| GET | `/token` | هوية الرمز وقيمة `all_apps` والتطبيقات التي يديرها |
| GET · POST | `/apps` | عرض التطبيقات أو **إنشاء تطبيق** يُربط تلقائيًا بالرمز المحدود |
| GET · PATCH · DELETE | `/apps/{app}` | تفاصيل التطبيق وتعديل الاسم أو المنصة أو الوصف، أو الحذف بإذن `apps.delete` مع العناصر التابعة |
| GET · POST | `/apps/{app}/api-keys` | عرض بيانات المفاتيح الآمنة أو إنشاء مفتاح يعيد `plaintext_key` مرة واحدة؛ حد 3 مفاتيح نشطة |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | تفاصيل المفتاح أو حذفه بإذن `keys.delete` |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | سر جديد أو قراءة النص الصريح مجددًا؛ تعيد المفاتيح القديمة `409 PLAINTEXT_UNAVAILABLE` |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | تعيين قيود الويب وAndroid وiOS؛ الجسم الفارغ يزيل القيود |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | إبطال فوري أو وسم المفتاح للتقاعد |
| GET · POST | `/apps/{app}/signing-key` | المفتاح العام والبصمة (`{configured:false}` عند غيابه) أو إنشاء مفتاح؛ تعود `409 SIGNING_KEY_EXISTS` إن وجد |
| POST | `/apps/{app}/signing-key/rotate` | تدوير المفتاح؛ تعود `409 NO_ACTIVE_SIGNING_KEY` إذا غاب |
| GET · POST · DELETE | `/apps/{app}/keystore` | بيانات النسخة الاحتياطية، ورفع أو استبدال ZIP خاص حتى 10 MB، أو حذفه |
| GET | `/apps/{app}/keystore/download` | بث ZIP للتنزيل بوسيط `application/zip`، من دون رابط عام |
| GET | `/apps/{app}/builds` | عرض البنى مع مرشحي `?channel=` و`?status=` |
| GET | `/apps/{app}/builds/{build}` | تفاصيل البناء |
| POST | `/apps/{app}/builds` | **رفع حزمة في طابور عمل؛ تعود 202** مع دعم `mandatory` |
| PATCH | `/apps/{app}/builds/{build}` | ضبط `status` و`release_notes` و`mandatory`؛ تنشيط بناء غير جاهز يعيد `422 BUILD_NOT_READY` |
| POST | `/apps/{app}/builds/{build}/promote` | نسخ البناء إلى قناة أخرى (`target_channel`) |
| PATCH | `/apps/{app}/builds/{build}/rollout` | ضبط `rollout_percentage`، حيث 0 يوقف الإتاحة، أو `enabled` للإيقاف والاستئناف |
| DELETE | `/apps/{app}/builds/{build}` | حذف بإذن `builds.delete` |
| GET · PUT | `/apps/{app}/update-floor` | الحد الأدنى لكل منصة مع أجهزتها العالقة · ضبط منصة واحدة (`platform` مع أي من `min_version` و`min_version_code` و`mode` و`first_run_wait_minutes` و`grace_starts` و`extension_grace_days` و`store_url`؛ ما يُترك يبقى على حاله، و`null` يمحوه) |
| GET | `/jobs/{jobId}` | حالة العمل المدرج في الطابور |

المواصفة المقروءة آليًا (OpenAPI 3.1):
<https://docs.nativeupdate.com/openapi/public-api.json>

**Markdown خام للمساعدات:** تتوفر صفحات واجهة الإدارة ودمج المساعدات وسجل التغييرات أيضًا من دون بيانات الصفحة الأمامية عبر `/raw/<name>.md`. يسردها <https://docs.nativeupdate.com/raw/manifest.json>؛ استخدمها للتنفيذ مقابل API من دون استخراج النص من HTML المعروض.

### الرفع: تعود 202 أولًا ثم يكتمل النشر

قد يستغرق توقيع الحزمة وتخزينها أكثر من مهلة طلب HTTP، لذلك يدخل الرفع **طابور العمل دائمًا**. يعيد الرفع معرّف عمل، ثم يُقرأ العمل حتى يبلغ `completed` أو `failed`. وتحدّد كتلة `live` في جواب العمل المكان الذي تعلن فيه الخدمة عن كل تغيّر، فيستمع العميل بدل القراءة على مؤقّت.

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**للمساعدات: انتظار `completed` بدل افتراض اكتمال النشر.** تعني `202` قبول الطلب، لا إتاحة البناء للأجهزة. يظل البناء `processing` ولا تراه الأجهزة حتى يعيد العمل `completed`. عند `failed` يُقرأ `error`؛ فلن يصبح البناء متاحًا، وتُرسل رسالة إلى المالك. كتلة `live` قناة Supabase Realtime Broadcast: يكون الانضمام إلى `realtime:<topic>` بالمفتاح القابل للنشر `key`، ثم يُقرأ العمل مرة واحدة بعد الانضمام، ومرة أخرى مع كل `signal` قيمة `kind` فيها `jobs`. الرسالة مجرد تنبيه؛ والجواب هو قراءة العمل نفسه. تكون قيمة `live` هي `null` لرمز يخص حسابًا آخر أو لخادم لا يرسل إشارات؛ وعندها يُقرأ العمل على فترات متزايدة (ثانيتان، 4 ثوانٍ … 30 ثانية). يكتمل العمل عادةً في أقل من دقيقة، ويتولّى `npx native-update jobs status <id> --wait` كل ذلك تلقائيًا.

### أوامر CLI المقابلة

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### الأخطاء

تستخدم الأخطاء كلها صيغة واحدة:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| الحالة | الرمز | المعنى |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | الرمز غائب أو مشوه أو غير معروف أو مبطل أو منتهي الصلاحية |
| 403 | `TOKEN_PERMISSION_DENIED` | يفتقر الرمز إلى إذن حذف اختياري مثل `builds.delete` أو `apps.delete` أو `keys.delete`؛ راجع `details.required_permission` |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | العنصر غائب **أو** خارج نطاق تطبيقات الرمز؛ لا تميز الاستجابة بين الحالتين عمدًا |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | تعارض أو شرط مسبق غير متحقق |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | رفض بسبب معنى الطلب؛ ارفع رقم الإصدار أو أخلِ مكانًا أو اضغط keystore حسب الحالة |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | تجاوز حد 120 طلبًا في الدقيقة أو 30 رفعًا في الساعة أو حد إجراء المفتاح؛ راجع `Retry-After` |

**لا تعني 404 دائمًا أن العنصر غير موجود.** تعيد أخطاء النطاق 404 عمدًا حتى لا تُستخدم API لاستكشاف تطبيقات الآخرين. إذا عاد 404 لمعرّف تطبيق تعرفه، فتحقق من قائمة تطبيقات الرمز عبر `GET /token` قبل الحكم بفقدان التطبيق.

## إعدادات المنصات

### Android

تتضمن إعدادات Gradle للإضافة مكتبتي Google Play App Update وPlay Review؛ فلا تضف الحزمة القديمة `com.google.android.play:core`. للفحوص الخلفية، راجع الأذونات المدمجة وإعداد العامل في [دليل Android](https://docs.nativeupdate.com/platforms/android/).

### iOS

تستخدم روابط المتجر وطلبات التقييم واجهات النظام الأصلية. تتطلب الفحوص الخلفية إدخال `BGTaskSchedulerPermittedIdentifiers` وقدرة Background fetch في التطبيق المضيف؛ راجع [دليل iOS](https://docs.nativeupdate.com/platforms/ios/).

### Web

يمكن لتنفيذ الويب فحص تسجيلات service worker بحثًا عن تحديثات، ويوفر واجهات لتنزيل الحزم. تسجل `applyUpdate()` حزمة متحققًا منها وتعيد تحميل الصفحة الحالية؛ ولا تثبت ملفات في WebView أصلي أو تستبدل ملفات الموقع المنشورة. استخدم تدفقات Android Play وiOS App Store على منصتيهما الأصليتين.

## ممارسات الأمان

1. **استخدم HTTPS دائمًا** لروابط التحديث.
2. **أبقِ التحقق من التوقيع مفعلًا** بمفتاح RSA (`RSA-SHA256`، PKCS#1 v1.5).
3. **تحقق من بصمات الحزم** لاكتشاف تغيير البايتات.
4. **اختبر التراجع** قبل الإنتاج.
5. **استدعِ `notifyAppReady()`** حتى لا يُتراجع عن التحديث السليم تلقائيًا.

## أنماط شائعة

### الفحص عند بدء التطبيق

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### طلب التقييم بعد إتمام مهمة

```typescript
async function handleTaskComplete() {
  // Call only after the user finishes an ordinary task in your app.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## استكشاف الأخطاء

| المشكلة | الحل |
|-------|----------|
| لا يُطبق التحديث | استدعِ `notifyAppReady()` بعد نجاح الإقلاع بالحزمة |
| تراجع عند إعادة التشغيل | قد تكون الحزمة السابقة تعطلت؛ افحص سجلات الخطأ |
| فشل التنزيل | تحقق من الشبكة وصيغة استجابة الخادم |
| التوقيع غير صالح | تحقق من زوج المفاتيح وأعد توقيع الحزمة |

## روابط

- [التوثيق الكامل](https://docs.nativeupdate.com/)
- [مرجع API](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [أمثلة التطبيقات](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [مرجع CLI](https://docs.nativeupdate.com/reference/cli/overview/)
- [دليل الأمان](https://docs.nativeupdate.com/concepts/security-model/)
