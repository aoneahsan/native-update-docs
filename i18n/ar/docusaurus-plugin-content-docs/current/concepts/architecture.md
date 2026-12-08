---
sidebar_position: 4
title: البنية
description: بنية Native Update وتدفق البيانات وقت البناء والنشر والتشغيل، وحدود الثقة بين CLI والخادم وSDK والتخزين والأجهزة.
keywords: [بنية Native Update, تحديثات OTA, تدفق البيانات, حدود الثقة]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# البنية

يتألف نظام `native-update` من CLI وSDK وخادم ومخزن ملفات، لكن البيانات تعبر عدة حدود ثقة، ويؤثر ترتيب اتصال الأجزاء في تحليل الأعطال. تعرض هذه الصفحة تدفق البناء والنشر والتشغيل وحدود الثقة في أربعة رسوم. تستخدم الرسوم [Mermaid](https://mermaid.js.org/) وتظهر داخل الصفحة عند تفعيل `@docusaurus/theme-mermaid` في Docusaurus.

## المكوّنات

**واجهة الأوامر (CLI)** تعمل على أجهزة المطورين وفي CI؛ تنشئ الحزم وتوقعها وتتحقق منها محليًا، ثم تنشرها عبر الخادم باستخدام رمز وصول إداري. لا تعمل على جهاز المستخدم.

**الخادم** هو خدمة Native Update المستضافة أو خادمك المتوافق مع العقد. يحتفظ ببيانات الإصدارات والقنوات، ويتحقق من مفاتيح الأجهزة وجلسات لوحة التحكم، ويسجل التحليلات.

**مخزن الملفات** يحفظ ملفات ZIP الخام. تستخدم الخدمة المستضافة FilesHub، ويمكن لخادمك استخدام S3 أو R2 أو قرص محلي. تمر تنزيلات الأجهزة المعتادة عبر مسار موقّع قصير الأجل في الخادم. ملفات FilesHub المستضافة عامة؛ ويمكن قراءة رابط الملف المباشر إذا كُشف.

**SDK على الجهاز** هي شيفرة JavaScript والشيفرة الأصلية ضمن تطبيق Capacitor. تتصل بالخادم، وتنزّل الحزم، وتتحقق منها، وتجهزها وتطبّقها. تعمل طبقة TypeScript في `src/web.ts` داخل WebView، وطبقة Kotlin في `android/src/main/java/com/aoneahsan/nativeupdate/*.kt`، وطبقة Swift في `ios/Plugin/*.swift`.

**لوحة التحكم** هي واجهة الويب في `website/` التي يستخدمها المشغلون لرفع الحزم وإدارة الإتاحة ومتابعة التحليلات. تصل إلى `/api/dashboard/*` بمصادقة Sanctum، بينما تستخدم الأجهزة `/api/v1/*` مع مفاتيح API الخاصة بالتطبيقات.

## تدفق البناء: قبل وصول الحزمة إلى الجهاز

```mermaid
flowchart LR
    DEV[Developer code]
    CI[CI runner]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(CI secrets:<br/>private key)]
    OUT[Signed bundle<br/>+ .sig sidecar<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|exit 0 on valid| OUT
```

تبني CI ملفات الويب الثابتة باستخدام `yarn build`، ثم تشغّل ثلاث خطوات من CLI. تُنشئ `bundle create` ملف ZIP وبياناته الوصفية وبصمة SHA-256. تقرأ `bundle sign` المفتاح الخاص من مدير أسرار CI، فلا يدخل المستودع، وتنتج ملف `.sig` المنفصل. أما `bundle verify` فهو حاجز إصدار: يفشل إذا لم يطابق المفتاح العام المعتمد المفتاح الخاص في الأسرار، ويمنع نشر حزمة غير قابلة للتحقق.

تخرج ثلاثة ملفات: ZIP الموقّع، وملف `.sig` المحلي، وJSON البيانات الوصفية. تكفي هذه الملفات لخطوة النشر.

## تدفق النشر: رفع إصدار مصرح به

```mermaid
sequenceDiagram
    autonumber
    participant CI as Release CLI
    participant BE as Backend API
    participant DB as Database<br/>(builds table)
    participant OS as Object store<br/>(FilesHub/S3/Drive)
    participant DASH as Dashboard

    CI->>BE: Management API upload<br/>{signed bundle, metadata, nu_pat token}
    BE->>BE: Hash uploaded bytes and validate metadata
    BE->>OS: Stream bundle bytes,<br/>visibility=public
    OS-->>BE: Storage URL + ID
    BE->>DB: INSERT build row<br/>(version, channel, storage_path,<br/>checksum, signature, is_active)
    DB-->>BE: build_id
    BE-->>CI: Upload job accepted; CLI waits for result
    Note over DASH: Operator opens dashboard
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: Build rows
    BE-->>DASH: Render build list
```

تحسب واجهة الرفع الإدارية بصمة الملف، وتتحقق من بياناته الوصفية، وتحفظ بايتاته، وتنشئ سجل بناء. تستخدم CLI رمز وصول إداريًا؛ ولا يستطيع مفتاح API الخاص بجهاز نشر بناء. إذا قدّم المرسل توقيعًا، يحفظه الخادم المستضاف من دون فحصه بمفتاح التطبيق العام؛ ويتحقق منه التطبيق المثبت قبل التفعيل.

هناك حدّان مهمان. تستخدم ملفات التحديث حاليًا كائنات FilesHub عامة. يمر التنزيل المعتاد عبر مسار خادم موقّع يسجل التنزيل ويتحقق من الوصول، لكن رابط ملف FilesHub المباشر إذا تسرّب يتجاوز ذلك المسار. يحمي التوقيع سلامة البايتات ولا يحجب قراءتها. ويمكن للخادم توقيع الحزمة بمفتاحه المضبوط عندما لا يقدّم المرسل توقيعًا، لكنه لا يستطيع فحص توقيع المرسل بمفتاح عام لم يُسجل لديه ويكون مضمّنًا في التطبيق.

## تدفق التشغيل: عند فتح التطبيق على الجهاز

تجري SDK الخطوات الآتية من لحظة التشغيل حتى ظهور الحزمة الجديدة:

```mermaid
sequenceDiagram
    autonumber
    participant APP as Your app code
    participant SDK as native-update SDK
    participant BE as Backend API
    participant OS as Object store
    participant FS as Local filesystem

    Note over APP,FS: First launch on installed binary
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read previously-staged bundle?
    FS-->>SDK: None (first run)
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: Update metadata
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET <signed downloadUrl>
    BE->>OS: Read stored bundle
    OS-->>BE: Bundle ZIP bytes
    BE-->>SDK: Bundle ZIP bytes (streamed)
    SDK->>SDK: SHA-256 check (rejects on mismatch)
    SDK->>SDK: RSA-SHA256 verify when required<br/>against the app's trusted public key
    SDK->>FS: Verify and store bundle as READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Verified bundle
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Mark bundle for next cold start
    Note over APP,FS: App process ends; user starts it again
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Read pending bundle path
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Load staged WebView root<br/>from /bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Flip 1.4.0 from `pending` to `verified`
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

يُجهز المثال الحزمة للتشغيل البارد التالي. يفحصها التشغيل الأول وينزّلها ويتحقق منها، ثم يطبّقها التشغيل الثاني. يؤكد `notifyAppReady()` نجاح عرض الحزمة؛ ويؤدي تشغيلان باردان من دونه إلى التراجع. للتطبيق الفوري بدلًا من ذلك، استدعِ `applyUpdate(bundle.bundleId)` بعد التنزيل؛ فسيعيد تحميل التطبيق في الجلسة الحالية.

## حدود الثقة

يساعد تحديد الجهة التي تملك كل خطوة على فهم أثر اختراق أي جزء:

```mermaid
flowchart TB
    subgraph TRUSTED[Your control]
        DEV[Developer machine]
        CI[CI runner<br/>+ secret manager]
        BE[Backend server]
        DB[Database]
    end

    subgraph SEMI[Operated by you, exposed to attackers]
        OS[Object store]
    end

    subgraph DEVICE[End-user device]
        APP[Your app's WebView]
        NATIVE[Capacitor native layer]
    end

    subgraph HOSTILE[Hostile environment]
        NET[Network<br/>ISP, WiFi, captive portals]
    end

    DEV -->|push code| CI
    CI -->|signed bundle + .sig| BE
    BE -->|metadata write| DB
    BE -->|store bytes| OS
    BE -->|API contract| NET
    OS -->|bundle bytes via signed URL| NET
    NET -->|HTTPS-secured payloads| APP
    APP -->|bridge calls| NATIVE
```

ملفات FilesHub العامة قابلة للقراءة مباشرةً عند كشف روابطها. يحمي مسار الخادم الموقّع التنزيل المعتاد، بينما يتيح توقيع الحزمة للجهاز رفض البايتات المعدلة. لا يجعل أي منهما رابط الملف العام خاصًا.

الحد بين الشبكة والجهاز هو HTTPS مع تثبيت شهادة اختياري. قد يستطيع وسيط شبكة يملك شهادة TLS صالحة للنطاق اعتراض الاتصال من دون التثبيت. ومع [تثبيت الشهادة](/reference/sdk/security/certificate-pinning)، ترفض SDK شهادة لا تطابق البصمة المضبوطة حتى إن وثق بها النظام.

داخل الجهاز، يربط جسر Capacitor شيفرة WebView بالطبقة الأصلية المسؤولة عن التخزين والشبكة. يستخدم Android WorkManager لفحوص التوفر المجدولة، ويسجل iOS مهمة Background App Refresh. تعامل مع واجهات الجسر بوصفها جزءًا موثوقًا من التطبيق.

## توافق إصدارات الأجزاء

يتغير **إصدار SDK الأصلي** عندما يصدر ثنائي متجر جديد؛ فلا يصل تغيير Kotlin أو Swift إلى الأجهزة عبر حزمة الويب وحدها. قد تحتوي الحزمة اللاحقة على JavaScript من نسخة npm أحدث، بشرط توافقه مع الشيفرة الأصلية المثبتة.

ويتغير **إصدار الخادم** عند نشر خادمك أو عند تحديث الخدمة المستضافة. يجب أن يدعم عقد الاتصال أقدم إصدار SDK لا يزال مستخدمًا. إضافة حقل تتجاهله SDK القديمة عادةً آمنة، لكن حذف حقل تتوقعه يكسرها. قد تبقى نسخ متجر من الأشهر 6–12 الماضية نشطة، أو لسنوات في بيئات المؤسسات. خطط لذلك عند تعديل العقد؛ راجع [عقد API](/backend/api-contract).

## الخطوة التالية

- [كيف تعمل تحديثات OTA](./how-ota-updates-work.md) لتسلسل الخطوات.
- [نموذج الأمان](./security-model.md) للتهديدات وحدود الحماية.
- [الخادم ← عقد API](/backend/api-contract) لصيغة الاتصال بين SDK والخادم.

## الصيانة

يصون [فريق Native Update](/about) حزمة `native-update` وهذه الصفحة.
