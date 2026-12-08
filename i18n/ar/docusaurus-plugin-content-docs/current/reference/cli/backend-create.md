---
sidebar_position: 9
title: backend create — كتابة خادم تحديثات Express ذاتي الاستضافة
description: يكتب أمر native-update backend create express خادم Express صغيرًا يجيب عن فحص التحديث الذي تجريه الإضافة، ويوقّع كل حزمة مرفوعة، ويرسلها إلى الأجهزة من خلف وكيل HTTPS.
keywords: [native-update backend create, خادم OTA ذاتي الاستضافة, خادم تحديثات Capacitor, خادم Express لـnative-update, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — كتابة خادم تحديثات Express ذاتي الاستضافة

**يكتب `native-update backend create express` خادم Node.js صغيرًا يجيب عن فحص التحديث الذي تجريه الإضافة (`GET /v1/updates/check`)، ويوقّع كل حزمة تُرفع إليه بالمفتاح الخاص، ويرسل ملف ZIP إلى الأجهزة.** يخدم تطبيقًا واحدًا بمفتاح جهاز واحد، ويحفظ الحزم على القرص مع فهرس JSON، ويعمل خلف وكيل عكسي خاص يعمل بـHTTPS. ومنذ الإصدار 5.0.4 تطابق شيفرته شيفرة `example-apps/node-express` في مستودع الحزمة؛ ويُفشل اختبارٌ بناءَ الحزمة إذا اختلفت النسختان.

لا يتضمن حسابات ولا لوحة تحكم ولا نِسب طرح ولا رقعًا تفاضلية ولا تخزين كائنات؛ فهذه متاحة في الخدمة المستضافة [Native Update](/backend/overview).

## الصيغة

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## الوسيطات والخيارات

| الوسيطة أو الخيار | القيمة الافتراضية | الوصف |
|---|---|---|
| `<type>` | — | `express`، القالب الوحيد. |
| `-o, --output <dir>` | `./native-update-backend` | المجلد الذي تُكتب فيه الملفات. إذا كان موجودًا مسبقًا يتوقف الأمر برمز الخروج `1` دون الكتابة فوق أي شيء. |
| `-h, --help` | — | عرض المساعدة ثم الخروج. |

## الملفات الناتجة

```
native-update-backend/
├── server.js        # الخادم كاملًا
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # كل إعداد يقرؤه الخادم
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # الإعداد وأوامر الرفع والفحص
```

## المسارات

| المسار | الجهة المستدعية | الوظيفة |
|---|---|---|
| `GET /v1/updates/check?channel=production` | الإضافة | يتطلب `X-API-Key` و`X-Device-ID`، ويقرأ `X-Current-Version`. يعرض أحدث حزمة نشطة في القناة فقط إذا كانت أحدث من إصدار الجهاز. |
| `GET /v1/bundles/:id/download` | الإضافة | يرسل ملف ZIP للحزمة. |
| `POST /api/bundles/upload` | المسؤول، مع `X-Admin-Key` | يستقبل ملف ZIP واحدًا حتى 100 ميغابايت مع رقم إصدار دلالي، ويحسب مجموع SHA-256 الاختباري، ويوقّع البايتات نفسها بخوارزمية RSA-SHA256. |
| `GET /api/bundles` | المسؤول، مع `X-Admin-Key` | يسرد كل الحزم المرفوعة. |
| `GET /api/health` | أداة المراقبة | يعيد `{ "status": "ok" }`. |

يتضمن عرض التحديث الحقول `version` و`bundleId` و`downloadUrl` و`checksum` و`signature` و`signatureAlgorithm` (`RSA-SHA256`) و`payloadType` (`web_bundle`) و`size` و`mandatory` و`releaseNotes`، وهي الحقول الموصوفة في [عقد API](/backend/api-contract).

## الإعداد

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

تُملأ قيم `.env` على النحو التالي:

| الإعداد | القيمة |
|---|---|
| `PUBLIC_BASE_URL` | أصل HTTPS للوكيل، مثل `https://updates.example.com`. تُبنى منه روابط التنزيل. |
| `API_KEY` | قيمة عشوائية طويلة يرسلها التطبيق في `X-API-Key`. |
| `ADMIN_KEY` | قيمة عشوائية طويلة أخرى مختلفة، للرفع وعرض القائمة. |
| `SIGNING_PRIVATE_KEY_FILE` | ملف `private-….pem` الذي كتبه `keys generate`. |
| `PORT` و`HOST` | المكان الذي يصل منه الوكيل إلى العملية: `3000` و`127.0.0.1` افتراضيًا. لا يُضبط `HOST=0.0.0.0` إلا إذا كان الوكيل يعمل في حاوية أخرى. |

بعد ذلك يُشغَّل `npm start`. إذا غابت قيمة مطلوبة، أو لم يكن `PUBLIC_BASE_URL` بنظام HTTPS، يتوقف الخادم فورًا ويذكر سبب المشكلة. ترفض الإضافة اتصال HTTP غير المشفّر حتى على localhost، لذلك تصل الأجهزة إلى الخادم دائمًا عبر الوكيل.

## رفع إصدار وفحصه

```bash
npx native-update bundle create ./www --version 1.1.0
# يُستخدم مسار "File:" الذي يطبعه الأمر، مثل:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

يجيب الفحص بـ`available: true` مع الحقول السابقة. أما الجهاز الذي يعمل بالإصدار `1.1.0` أصلًا، أو الفحص في قناة أخرى، فيتلقى `available: false`.

## ربط التطبيق بالخادم

يُضاف المفتاح العام المطابق إلى التطبيق، وتُضبط الإضافة مرة واحدة. قيمة `serverUrl` هي قيمة `PUBLIC_BASE_URL`، وقيمة `apiKey` هي `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## الاستجابات التي لا تعرض تحديثًا

| الحالة | المحتوى | متى |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | فحص دون `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | فحص بمفتاح مختلف. تُقارن المفاتيح في زمن ثابت. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | فحص دون `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | رفع أو طلب قائمة دون مفتاح الإدارة. |
| `400` | السبب، مثل `Only ZIP bundles are accepted` | رفع ليس ملف ZIP واحدًا، أو ليس معه رقم إصدار دلالي. |
| `413` | `Bundle exceeds the 100 MB limit` | حزمة أكبر من 100 ميغابايت. |
| `404` | `Bundle not found` | معرّف حزمة غير معروف. أما المعرّف المعروف الذي اختفى ملفه من القرص فيُجاب بـ`Not Found`. |

## قبل الاعتماد عليه

- يُشغَّل مثيل واحد فقط؛ فقد تضيع عملية رفع إذا كتبت عمليتان في `metadata.json` في الوقت نفسه.
- يُحتفظ بنسخ احتياطية من `bundles/` و`metadata.json`. يُبقيها ملف `.gitignore` خارج git، ومعها `.env` و`keys/`.
- يبقى المفتاح الخاص على الخادم؛ فكل من يملكه يستطيع توقيع حزمة يقبلها التطبيق.
- تشترك الأجهزة كلها في `API_KEY` واحد، ويعمل رابط التنزيل لكل من يملكه. تسرد صفحة [خادم Node وExpress المرجعي](/backend/node-express-minimal) ما يُضاف لنشر أوسع.

## قبل الإصدار 5.0.4

حتى الإصدار 5.0.3 كان الأمر يكتب هياكل أولية لـExpress وFirebase وVercel لا تجيب أبدًا عن فحص التحديث الذي تجريه الإضافة، وكان `--with-monitoring` و`--with-admin` يضيفان مسارات تعيد أرقامًا مختلقة. وفي الإصدار 5.0.4 حلّ الخادم العامل الموصوف في هذه الصفحة محلّ قالب Express، وأُلغي الباقي:

| الملغى | ما يحدث الآن |
|---|---|
| `backend create firebase` و`backend create vercel` | يتوقف الأمر برمز الخروج `1`، ويشير إلى `backend create express` أو إلى الخدمة المستضافة. |
| `--with-monitoring` و`--with-admin` | يُعرض تنبيه، ولا يتغير شيء. |

## أخطاء شائعة

| الرسالة | السبب | الحل |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | مجلد الإخراج موجود مسبقًا. | تمرير قيمة أخرى إلى `--output`. |
| `The firebase template was retired in 5.0.4: …` | نوع ملغى (`firebase` أو `vercel`). | استخدام `express` أو الخدمة المستضافة. |
| `Unknown backend type "<type>". The one template is express.` | أي نوع آخر. | استخدام `express`. |
| `Could not write the server: <message>` | خطأ في نظام الملفات، مثل رفض الإذن أو امتلاء القرص. | معالجة السبب ثم إعادة التشغيل. |

رمز الخروج `1` في كل هذه الحالات، و`0` عند النجاح.

## ما يطبعه الأمر عند النجاح

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
