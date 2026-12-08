---
sidebar_position: 4
title: "ساخت"
description: "native-update کی CLI، backend، SDK، platform modules اور storage کی تہوں کے نقشے؛ build، deploy اور runtime data flows۔"
keywords: [native-update architecture, ota system architecture, capacitor live update diagram, native-update data flow, ota trust boundaries]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# ساخت

`native-update` میں CLI، SDK، backend اور object store ہیں، مگر معلومات کئی اعتماد کی حدود سے گزرتی ہیں۔ کس وقت کون کس سے بات کرتا ہے، خرابی سمجھنے کے لیے اہم ہے۔ اس صفحے کے چار نقشے build، deploy، runtime اور ان سب کے اعتماد کی حدود دکھاتے ہیں۔ نقشے [Mermaid](https://mermaid.js.org/) میں ہیں اور Docusaurus پر inline کھلتے ہیں۔

## حصے

پانچ حصے شریک ہیں، ہر ایک کا الگ کام ہے۔

**CLI**، developer machine یا CI پر بنڈل بناتا، دستخط اور تصدیق کرتا ہے۔ ڈیوائس پر نہیں چلتا؛ runtime میں backend سے بات نہیں کرتا۔

**Backend** ہوسٹڈ Native Update سروس یا اسی contract والا آپ کا سرور ہے۔ یہ release metadata، ڈیوائس API keys، dashboard sign-in اور analytics writes سنبھالتا ہے۔

**Object store** خام ZIP رکھتا ہے۔ ہوسٹڈ سروس FilesHub استعمال کرتی ہے؛ اپنا سرور S3، R2 یا مقامی disk استعمال کر سکتا ہے۔ عام ڈیوائس download مختصر مدت کے دستخط شدہ backend route سے ہے۔ ہوسٹڈ FilesHub objects public ہیں؛ براہ راست URL افشا ہو تو اس route کے باہر بھی پڑھا جا سکتا ہے۔

**ڈیوائس SDK**، Capacitor ایپ کے JavaScript اور native code میں ہے۔ یہ backend سے پوچھتا، بنڈل لیتا، تصدیق، staging اور apply کرتا ہے۔ `src/web.ts` کی TypeScript layer، WebView؛ `android/src/main/java/com/aoneahsan/nativeupdate/*.kt`، Android؛ اور `ios/Plugin/*.swift`، iOS پر چلتی ہے۔

**Dashboard**، `website/` کا web frontend ہے؛ لوگ اس سے بنڈل اپ لوڈ، rollout اور analytics دیکھتے ہیں۔ یہ SDK ہی کا backend استعمال کرتا ہے، مگر الگ `/api/dashboard/*` endpoints اور Firebase ID token کے ساتھ؛ ڈیوائس `/api/v1/*` اور API key استعمال کرتی ہے۔

## Build کے دوران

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

CI، `yarn build` سے جامد ویب بنڈل بناتا، پھر CLI کے تین مراحل چلاتا ہے۔ `bundle create`، ZIP، metadata اور SHA-256 checksum بناتا ہے۔ `bundle sign`، CI secret manager سے private key لے کر `.sig` لکھتا ہے؛ key repository میں نہیں جاتی۔ `bundle verify`، public اور private keys کا فرق پکڑ کر غلط بنڈل شائع ہونے سے پہلے عمل روکتا ہے۔

نتیجے میں signed ZIP، `.sig` اور metadata JSON ملتے ہیں۔ Deploy کے لیے یہی فائلیں کافی ہیں۔

## Deploy کے دوران

```mermaid
sequenceDiagram
    autonumber
    participant CI as Release CLI
    participant BE as Backend API
    participant DB as Database<br/>(builds table)
    participant OS as Object store<br/>(FilesHub/S3/Drive)
    participant DASH as Dashboard

    CI->>BE: Management API upload<br/>{signed bundle, metadata, nu_pat token}
    BE->>BE: Validate upload and signing metadata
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

Management upload بنڈل کا hash بناتا ہے، metadata جانچتا ہے، bytes object store میں رکھتا ہے اور build record بناتا ہے۔ CLI کو management access token چاہیے؛ ڈیوائس app API key build شائع نہیں کر سکتی۔ کال کرنے والا دستخط دے تو ہوسٹڈ بیک اینڈ اسے اس کی public key سے تصدیق کیے بغیر درج کرتا ہے۔ نصب ایپ بنڈل فعال کرنے سے پہلے دستخط کی تصدیق کرتی ہے۔

ہوسٹڈ FilesHub update objects فی الحال public ہیں۔ عام download مختصر مدت کے signed backend route سے ہوتا ہے، جو اجازت اور record سنبھالتا ہے۔ براہ راست FilesHub URL افشا ہو تو یہ route نظر انداز ہو سکتا ہے؛ دستخط bytes کی سالمیت بچاتے ہیں، ان تک رسائی محدود نہیں کرتے۔ نصب ایپ بنڈل فعال کرنے سے پہلے دستخط کی تصدیق کرتی ہے۔ کال کرنے والا دستخط نہ دے تو بیک اینڈ اپنی ترتیب والی key سے دستخط کر سکتا ہے، مگر وہ کال کرنے والے کے دستخط کی ایسی public key سے تصدیق نہیں کر سکتا جو صرف ایپ میں شامل ہے اور اس کے پاس نہیں۔

## ڈیوائس کے آغاز پر runtime

```mermaid
sequenceDiagram
    autonumber
    participant APP as Your app code
    participant SDK as native-update SDK
    participant BE as Backend API
    participant OS as Object store
    participant FS as Local filesystem

    Note over APP,FS: First launch on installed binary
    APP->>SDK: NativeUpdate.configure({...})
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
    SDK->>SDK: RSA-SHA256 verify against<br/>compiled-in public key
    SDK->>FS: Verify and store bundle as READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Verified bundle
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Mark bundle for next cold start
    Note over APP,FS: App process ends; user starts it again
    APP->>SDK: NativeUpdate.configure({...})
    SDK->>FS: Read pending bundle path
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Load staged WebView root<br/>from /bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Flip 1.4.0 from `pending` to `verified`
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

یہ مثال بنڈل اگلے cold start کے لیے رکھتی ہے۔ پہلا آغاز check، download اور verify کرتا ہے؛ دوسرے پر بنڈل لگتا ہے۔ `notifyAppReady()` نئے بنڈل کے render کی تصدیق کرتا ہے۔ مسلسل دو cold starts میں تصدیق نہ آئے تو rollback ہو سکتا ہے۔ فوری نفاذ کے لیے download کے بعد `applyUpdate(bundle.bundleId)` ایپ اسی session میں دوبارہ کھولتا ہے۔

## اعتماد کی حدود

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

Storage کی حد پر public FilesHub URL افشا ہو تو براہ راست پڑھا جا سکتا ہے۔ مختصر signed backend route عام download کو محفوظ کرتا ہے؛ بنڈل دستخط بدلی bytes ڈیوائس پر مسترد کرتے ہیں۔ دونوں میں سے کوئی بھی افشا ہوا public object URL نجی نہیں بنا سکتا۔

نیٹ ورک اور ڈیوائس کے درمیان HTTPS اور اختیاری certificate pinning ہے۔ Domain کے لیے درست مگر غلط certificate رکھنے والا نیٹ ورک آپریٹر، pinning نہ ہو تو درمیان میں آ سکتا ہے۔ [Certificate Pinning](/reference/sdk/security/certificate-pinning) سے غیر متعلق CA کا درست certificate بھی مسترد ہو سکتا ہے۔

ڈیوائس کے اندر WebView اور native layer کے درمیان Capacitor bridge ہے۔ Native layer filesystem، networking اور BGTaskScheduler/WorkManager کو بلاتی ہے؛ JS پلگ اِن methods سے اس تک پہنچتا ہے۔

## Versions کا باہمی تعلق

**ڈیوائس SDK version** آخری App Store/Play Store binary میں شامل npm package کا ہے۔ صرف npm package بڑھا کر `yarn build` کرنا native SDK نہیں بدلتا؛ نئی اسٹور binary چاہیے۔

**Backend version** اپنے سرور کے redeploy یا ہوسٹڈ سروس کی نئی ریلیز سے بدلتا ہے۔ Wire contract کو فعال پرانے SDK versions کی مطلوبہ fields قائم رکھنی چاہییں؛ پرانا SDK نئی غیر متعلق fields نظر انداز کر سکتا ہے، مگر اس کی مطلوبہ field غائب ہو تو ٹوٹتا ہے۔

Backend کو صارفین کی ڈیوائسز پر چلنے والا سب سے پرانا فعال SDK بھی معاونت دینا ہوگی۔ بعض ایپس میں یہ 6–12 ماہ پرانی binary، enterprise میں کئی سال پرانی ہو سکتی ہے۔ [API Contract](/backend/api-contract) دیکھیں۔

## آگے کیا پڑھیں

- [OTA اپ ڈیٹس کیسے کام کرتی ہیں](./how-ota-updates-work.md)
- [سیکیورٹی ماڈل](./security-model.md)
- [Backend API Contract](/backend/api-contract)

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
