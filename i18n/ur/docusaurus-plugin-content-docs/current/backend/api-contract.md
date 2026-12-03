---
sidebar_position: 4
title: 'API کا معاہدہ'
description: 'وہ مکمل HTTP معاہدہ جس پر ہر native-update بیک اینڈ کو عمل کرنا ہے: چھ endpoints، درخواست اور جواب کی ساخت، توثیق، اسٹیٹس کوڈ، غلطی کی ساخت اور SDK کی نافذ کردہ فیلڈز۔'
keywords: [native-update api contract, capacitor ota api spec, native-update http endpoints, native-update signed url, native-update api key auth]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# API کا معاہدہ

یہ صفحہ v5 میں ڈیوائس کی اپ ڈیٹ جانچ اور ہوسٹڈ سروس کے متعلقہ راستوں کی وضاحت کرتا ہے۔ اپنا ہوسٹ کیا ہوا بیک اینڈ بھی یہی ڈیوائس معاہدہ نافذ کر سکتا ہے، مگر مختصر Express مثال میں ہوسٹڈ سروس کے کنٹرول شامل نہیں؛ اس کا اپ لوڈ راستہ بھی ہوسٹڈ Management API سے مختلف ہے۔

معاہدہ مختصر ہے مگر عین مطابق ہونا ضروری ہے۔ کسی فیلڈ کا نام بدلنے سے SDK کی parsing خاموشی سے ٹوٹ سکتی ہے، اور خراب جواب کے لیے SDK ہمیشہ واضح لاگ نہیں دیتا۔ بیک اینڈ لکھنے یا اس کی جانچ سے پہلے پورا صفحہ پڑھیں۔

:::note یہ صفحہ ڈیوائس کے لیے ہے
یہ وہ endpoints ہیں جنہیں آپ کی **ایپ**، app API key (`nu_app_…`) کے ساتھ کال کرتی ہے۔

ریلیز کا انتظام—بنڈل اپ لوڈ کرنا، شائع یا promote کرنا، اور CI یا اسکرپٹ سے rollout بدلنا—ہوسٹڈ بیک اینڈ کا الگ حصہ ہے۔ اس میں access token (`nu_pat_…`) استعمال ہوتا ہے۔ [Public Management API](/public-api/overview) دیکھیں۔ دونوں قسم کے ٹوکن ایک دوسرے کی جگہ استعمال نہیں ہو سکتے۔
:::

## عمومی اصول

ڈیوائس کو اپ ڈیٹ فراہم کرنے والے سرور اور بنڈل ڈاؤن لوڈ کے لیے HTTPS استعمال کریں۔ SDK غیر HTTPS اپ ڈیٹ URL مسترد کرتا ہے۔ CLI کا مقامی inspection server، v5 ڈیوائس بیک اینڈ نہیں ہے۔

بنیادی URL وہ `serverUrl` ہے جو `NativeUpdate.initialize()` کو دیا جاتا ہے۔ نیچے دیے گئے ڈیوائس راستے اسی کے نسبت سے ہیں۔ ہوسٹڈ سروس کے لیے `https://nativeupdatebe.aoneahsan.com/api` استعمال کریں؛ SDK اس کے ساتھ `/v1/updates/check` لگاتا ہے۔ Express مثال کی طرح اپنا ہوسٹ کیا ہوا سرور `/api` کے بغیر بھی origin استعمال کر سکتا ہے۔

اپ ڈیٹ نہ ہونے پر بھی کامیاب جواب `200 OK` ہے۔ SDK، جواب کے `available` فلیگ سے ’’اپ ڈیٹ نہیں‘‘ اور ’’endpoint خراب ہے‘‘ میں فرق کرتا ہے، HTTP اسٹیٹس سے نہیں۔ اصل ناکامی کے لیے `4xx` اور `5xx` محفوظ رکھیں۔

اختیاری expiry فیلڈز، مثلاً `expiresAt`، میں timezone کے ساتھ ISO 8601 وقت دیں۔

## توثیق

app API key اور management token کے کام الگ ہیں:

| راستہ | توثیق | استعمال |
|---|---|---|
| `{serverUrl}/v1/updates/check` | `X-API-Key: <key>` ہیڈر | ڈیوائس پر اپ ڈیٹ کی دستیابی دیکھنا۔ |
| جانچ کے جواب کا signed `downloadUrl` | URL query string میں دستخط | ہوسٹڈ بنڈل ڈاؤن لوڈ؛ SDK مکمل URL کھولتا ہے۔ |
| ہوسٹڈ Management API | `nu_pat_…` access token | CLI سے ریلیز کا انتظام؛ [Public Management API](/public-api/overview) دیکھیں۔ |

SDK، app API key سے اپ ڈیٹ کی جانچ کرتا ہے اور واپس ملنے والے download URL پر جاتا ہے۔ app key سے بنڈل اپ لوڈ یا شائع نہیں ہو سکتا۔ ہوسٹڈ dashboard اور اس کی توثیق، ڈیوائس کے اس معاہدے سے الگ ہیں۔

### API key کی شرائط {#api-key-requirements}

API key ایک غیر شفاف string ہے جسے SDK، `X-API-Key` میں بھیجتا ہے۔ ہوسٹڈ سروس یہ اصول نافذ کرتی ہے:

ہر key صرف ایک ایپ کے لیے ہوتی ہے۔ middleware، key کے ابتدائی 12 حروف (`key_prefix`) سے `apps.api_keys` تلاش کرتا ہے، پھر مکمل key کی `key_hash` سے bcrypt کے ذریعے تصدیق کرتا ہے۔ حاصل شدہ `App` درخواست کے ساتھ منسلک ہوتا ہے۔ ہر اگلا handler، صارف کی بھیجی ہوئی app ID پر بھروسہ کرنے کے بجائے `$app->id` سے query کرتا ہے۔

ہر key کی `rate_limit` ہوتی ہے؛ پہلے سے طے شدہ حد 15 منٹ میں 600 درخواستیں ہے۔ حد سے تجاوز پر middleware، `Retry-After` ہیڈر کے ساتھ `429 Too Many Requests` دیتا ہے۔ اضافی تحفظ کے لیے route کی سطح کا `throttle:600,15` بھی middleware سے پہلے چلتا ہے؛ یوں key افشا ہونے پر بھی فی IP حد لاگو رہتی ہے۔

key `revoked` ہو سکتی ہے (فوری مسترد)، `deprecated` ہو سکتی ہے (انتباہ لاگ ہوتا ہے مگر کام کرتی ہے)، یا اس کی مدت ختم ہو سکتی ہے (`expires_at` < موجودہ وقت)۔ key افشا ہو تو revocation فوری حفاظتی قدم ہے؛ key بدلتے وقت deprecation نرم منتقلی کا ذریعہ ہے۔

اپنے بیک اینڈ میں بھی یہی رویہ رکھیں۔ keys کو سادہ متن میں محفوظ نہ کریں؛ `production` اور `development` builds میں ایک ہی key نہ دیں؛ ایک tenant کی key سے دوسرے tenant کے بنڈلز تک رسائی نہ دیں۔

## Endpoint: `GET /api/health`

دستیابی کی سادہ جانچ۔ توثیق نہیں چاہیے۔ بیرونی uptime monitors اور deploy کے بعد مختصر جانچ اسے استعمال کرتے ہیں۔

**درخواست:** URL کے علاوہ کچھ نہیں۔

**جواب:** `200 OK`

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

اپنے بیک اینڈ میں یہ چاروں فیلڈز اختیاری ہیں۔ SDK یہ endpoint نہیں پڑھتا؛ صرف آپ کی نگرانی اسے استعمال کرتی ہے۔ ایسا جواب دیں جو رکا ہوا deploy سمجھنے میں مدد دے۔

## Endpoint: `GET {serverUrl}/v1/updates/check`

SDK ہر `sync()` یا `checkForUpdate()` پر یہ endpoint کال کرتا ہے۔ پورے معاہدے میں یہی سب سے اہم endpoint ہے۔

**ہیڈرز (SDK سے لازمی):**

| ہیڈر | لازمی | وضاحت |
|---|---|---|
| `X-API-Key` | ہاں | ایپ کی شناخت؛ غائب یا غلط ہونے پر `401`۔ |
| `X-Device-ID` | ہاں | ڈیوائس کی مستحکم، غیر شفاف شناخت؛ SDK پلیٹ فارم کی device ID hash کرتا ہے۔ MAU اور rollout میں استعمال ہوتی ہے؛ غائب ہونے پر `400 MISSING_DEVICE_ID`۔ |
| `X-Current-Version` | ہاں | ڈیوائس پر اس وقت فعال بنڈل ورژن؛ `current_version == latest.version` ہو تو سرور مزید عمل نہیں کرتا۔ |
| `X-Platform` | ہاں | `ios` / `android` / `web` / `all`؛ پلیٹ فارم کے لحاظ سے build چننے کے لیے۔ |
| `X-App-Version` | نہیں | ایپ اسٹور سے نصب مقامی binary کا ورژن، مثلاً `1.4.0`؛ `minNativeVersion` کی شرط کے لیے۔ |

**Query string:**

| پیرامیٹر | لازمی | وضاحت |
|---|---|---|
| `channel` | نہیں | پہلے سے `production`؛ SDK اسے `config.channel` سے لیتا ہے۔ |

**جواب (اپ ڈیٹ نہیں):** `200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

SDK، `message` کی کوئی بھی قدر قبول کرتا ہے؛ صرف `available` دیکھتا ہے۔ سرور ان صورتوں میں ’’اپ ڈیٹ نہیں‘‘ کا جواب دیتا ہے:

- چینل کے لیے build موجود نہ ہو۔
- ڈیوائس کا hash، rollout فیصد میں شامل نہ ہو۔
- موجودہ ورژن پہلے ہی تازہ ترین ورژن ہو۔
- بنڈل کی platform فیلڈ میں ڈیوائس کا پلیٹ فارم شامل نہ ہو۔
- `min_native_version` کے لیے اسٹور سے نیا build درکار ہو۔

**جواب (بلنگ کی وجہ سے فراہمی رکی ہوئی، صرف ہوسٹڈ سروس):** `200 OK`۔ نئی ریلیز موجود ہے، مگر developer account رعایتی مدت سے زیادہ عرصے سے اپنے plan کی حد سے اوپر ہے، اس لیے بنڈل فراہم نہیں کیا جاتا۔ SDK ورژن 4.2.0 سے یہ `held` / `heldMessage` کی صورت میں ظاہر ہوتا ہے؛ پرانے SDK اسے ’’اپ ڈیٹ نہیں‘‘ سمجھتے ہیں۔

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

آپ کے اپنے سرور کو یہ جواب بھیجنے کی ضرورت نہیں۔

**جواب (اپ ڈیٹ دستیاب):** `200 OK`

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

فیلڈز کا مطلب:

`version` (string، لازمی) — بنڈل کا SemVer ورژن۔ کامیاب تنصیب کے بعد SDK اسی سے `current_version` مقرر کرتا ہے، اس لیے قدر بغیر تبدیلی آگے پیچھے منتقل ہو۔

`bundleId` (string، لازمی) — بنڈل کا UUID۔ analytics endpoints اسی سے شناخت کرتے ہیں۔ ہوسٹڈ سروس UUIDv7 بناتی ہے؛ کوئی بھی UUID چلتا ہے، مگر ہر بنڈل کے لیے مستحکم اور تمام بنڈلز میں منفرد ہو۔

`downloadUrl` (string، لازمی) — مکمل URL۔ **یہ نسبتی راستہ نہیں ہو سکتا۔** SDK اسے براہ راست کھولتا ہے۔ پروڈکشن میں اس کی مدت مختصر رکھیں؛ SDK اسے تازہ نہیں کرتا۔

`checksum` (string، دستخط کی تصدیق کے لیے لازمی) — بنڈل ZIP کا SHA-256، چھوٹے حروف والے hex میں۔ SDK ڈاؤن لوڈ شدہ ZIP کو دوبارہ hash کرتا ہے اور hash مختلف ہو تو اسے لاگو نہیں کرتا۔

`signature` (string، پہلے سے لازمی) — بنڈل کے bytes پر RSA-SHA256 دستخط، base64 میں۔ SDK ایپ میں شامل public key سے تصدیق کرتا ہے۔ بغیر دستخط کے موڈ کے لیے development میں واضح اجازت درکار ہے؛ مقامی release builds میں وہ بند رہتا ہے۔

`signatureAlgorithm` (string، `signature` موجود ہو تو لازمی) — عین `RSA-SHA256`۔

`size` (number، لازمی) — bytes کی تعداد؛ ڈاؤن لوڈ progress callback کی فیصد اسی سے بنتی ہے۔

`mandatory` (boolean، اختیاری) — میزبان ایپ کی اپ ڈیٹ پالیسی کے لیے metadata۔ مقامی `sync()` صرف دستیابی دیکھتا ہے؛ بنڈل کب ڈاؤن لوڈ اور لاگو کرنا ہے، ایپ طے کرتی ہے۔ پہلے سے `false`۔

`releaseNotes` (string، اختیاری) — انسان کے پڑھنے کے لیے آزاد متن۔ SDK اسے بغیر تبدیلی ایپ کے اپ ڈیٹ پیغام تک پہنچاتا ہے۔

`minNativeVersion` (string، اختیاری) — موجود ہو تو SDK اسے `X-App-Version` سے ملاتا ہے؛ ڈیوائس کی اسٹور binary پرانی ہو تو عمل روک دیتا ہے۔ اس سے ایسے JS کی فراہمی ممکن ہوتی ہے جو نئے اسٹور release کے مقامی کوڈ پر انحصار کرتا ہو۔

`expiresAt` (string، ISO 8601، اختیاری) — `downloadUrl` کی مدت ختم ہونے کا وقت۔ SDK کے لیے صرف معلوماتی فیلڈ ہے؛ مدت سرور نافذ کرتا ہے، SDK ختم شدہ URL دوبارہ آزمانے کی کوشش نہیں کرتا۔

`delta` (object یا `null`) — ڈیوائس کے موجودہ ورژن کے لیے اختیاری `NUDELTA/1` patch metadata۔ patch اور دوبارہ بنے بنڈل کی سالمیت الگ الگ جانچی جاتی ہے؛ کسی بھی ناکامی پر `downloadUrl` سے مکمل بنڈل لیا جاتا ہے۔

**جواب (غلطیاں):**

`X-Device-ID` خالی ہو تو `400 Bad Request` اور `MISSING_DEVICE_ID`۔ API key غائب، منسوخ یا مدت ختم ہو تو middleware سے `401 Unauthorized`۔ حد سے زیادہ درخواستیں ہوں تو `429 Too Many Requests`۔

تمام endpoints میں غلطی کی ساخت یکساں ہے:

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## Endpoint: signed `GET /v1/bundles/{build}/download`

بنڈل ZIP کو stream کرتا ہے۔ توثیق signed query string سے ہوتی ہے: `signature=`، `expires=` اور URL بناتے وقت شامل کردہ payload (`app_id`، `checksum`، `device`)۔

**ہیڈرز:** OS کا HTTP client جو بھی بھیجے، اس کے علاوہ کچھ نہیں۔ جواب میں `X-Bundle-Checksum` اور `Content-Length` آتے ہیں؛ SDK دونوں سے رکے ہوئے ڈاؤن لوڈ کو جاری رکھتا ہے۔

**جواب:**

`200 OK` کے ساتھ بنڈل bytes stream ہوتے ہیں۔ `Content-Type: application/zip`۔ `Content-Disposition: attachment; filename="bundle-<version>.zip"`۔

دستخط غائب، غلط یا ختم شدہ ہوں، شامل `app_id`، build کے `app_id` سے نہ ملے، یا شامل `checksum` سرور کے build record سے مختلف ہو تو `403 Forbidden`۔ **یہ 403 اضافی حفاظتی اقدام ہے:** افشا شدہ یا بدلا ہوا URL دوسرے tenant کا بنڈل دینے کے بجائے 403 دیتا ہے۔

اسٹوریج بیک اینڈ فائل نہ ڈھونڈ سکے، مثلاً بنڈل archive ہو اور اصل فائل حذف ہو چکی ہو، تو `404 Not Found`۔

ہوسٹڈ سروس کے signed URLs کی مدت 30 منٹ ہے۔ اپنے سرور پر بھی کم از کم اتنی مدت رکھیں؛ 5 منٹ کی مدت نے سست موبائل کنکشن پر 20 MB سے بڑے ڈاؤن لوڈ خراب کیے تھے۔

## Endpoint: `POST /api/v1/analytics/mau`

MAU کی ایسی اطلاع جس کا جواب آنے کا انتظار نہیں کیا جاتا۔ SDK، ایپ کے پیش منظر میں آنے پر اسے بھیجتا ہے، مناسب وقفے کی پابندی کے ساتھ۔ SaaS میں MAU بلنگ اسی سے ہوتی ہے۔

**ہیڈرز:** `X-API-Key`، `X-Device-ID`، `X-Platform`، `X-App-Version`، `X-Bundle-Version`۔

**درخواست کا متن:** ضروری نہیں۔ حوالہ جاتی نفاذ صرف ہیڈرز پڑھتا ہے۔

**جواب:** `200 OK`

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

**غلطی:** `X-Device-ID` خالی ہو تو `400 MISSING_DEVICE_ID`۔

اس endpoint کی نیٹ ورک غلطیاں SDK نظر انداز کرتا ہے؛ MAU اطلاع ناکام ہونے سے اپ ڈیٹ نہیں رکتی۔ فوراً `200` دیں؛ درخواست کے دوران پائیدار طور پر لکھ نہ سکیں تو queue میں ڈال کر فوراً تصدیق کریں۔

## Endpoint: `POST /api/v1/analytics/download`

بنڈل ڈاؤن لوڈ مکمل یا ناکام ہونے کا record رکھتا ہے۔ ہر ڈاؤن لوڈ کوشش کے بعد SDK اسے کال کرتا ہے۔

**ہیڈرز:** `X-API-Key`، `X-Device-ID`، `X-Platform`، `X-App-Version`۔

**درخواست کا متن:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id` (UUID، لازمی) — `/updates/check` سے ملا `bundleId`۔
- `status` (string، لازمی) — `complete` یا `failed`۔
- `error` (string، زیادہ سے زیادہ 500 حروف، اختیاری) — صرف `status: failed` پر؛ SDK کا آزاد غلطی متن۔

**جواب:** `200 OK` اور `{"success": true}`؛ یا کال کرنے والی ایپ میں بنڈل ID نامعلوم ہو تو `404 BUILD_NOT_FOUND`۔

ہوسٹڈ سروس کامیاب event پر `builds.downloads_count` بھی بڑھاتی ہے۔ اپنا بیک اینڈ یہ شمار چھوڑ سکتا ہے یا اپنا شمار رکھ سکتا ہے۔

## Endpoint: `POST /api/v1/analytics/install`

SDK کے بنڈل لاگو کرنے کی کوشش کے بعد تنصیب کی کامیابی، ناکامی یا rollback درج کرتا ہے۔

**ہیڈرز:** `/analytics/download` جیسے۔

**درخواست کا متن:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id` (UUID، لازمی)۔
- `status` (string، لازمی) — `complete`، `failed` یا `rollback`۔ SDK نئے بنڈل پر آغاز کی ناکامی پہچان کر پچھلے بنڈل پر واپس جائے تو `rollback` ہوتا ہے۔
- `error` (string، زیادہ سے زیادہ 500 حروف، اختیاری) — صرف `status: failed` پر۔
- `previous_version` (string، زیادہ سے زیادہ 50 حروف، اختیاری) — موزوں صورت میں وہ ورژن جس سے SDK نے rollback کیا۔

**جواب:** `200 OK` اور `{"success": true}`؛ یا `404 BUILD_NOT_FOUND`۔

ہوسٹڈ سروس `complete` پر `builds.installs_count` اور `rollback` پر `builds.rollbacks_count` بڑھاتی ہے۔ dashboard ہر build کی تفصیل میں یہ شمار دکھاتا ہے۔

## غلطی کے جواب کی ساخت

ہر غلطی کا جواب اسی ساخت میں ہوتا ہے:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` ایک مستحکم string ہے جس کے مطابق SDK عمل چن سکتا ہے، مثلاً `MISSING_DEVICE_ID`، `BUILD_NOT_FOUND`، `INVALID_API_KEY`، `RATE_LIMITED`، `SIGNATURE_VERIFICATION_FAILED`۔ `message` پڑھنے کے لیے متن ہے اور ریلیز کے ساتھ بدل سکتا ہے؛ اسے parse نہ کریں۔

شک ہو تو [SDK Reference → Security → Error Codes](/reference/sdk/security/error-codes) کے موجودہ کوڈ استعمال کریں۔ ہر بیک اینڈ میں نئے کوڈ بنانے سے SDK اور سرور کی غلطی سنبھالنے کا طریقہ مختلف ہو جاتا ہے۔

## فیلڈ ناموں کی یاددہانی

اپنا بیک اینڈ لکھتے وقت کبھی `version` کی جگہ `latestVersion`، `downloadUrl` کی جگہ `url` یا `checksum` کی جگہ `sha256` جیسے نام بہتر لگتے ہیں۔ **انہیں نہ بدلیں۔** SDK ہوسٹڈ سروس کے عین فیلڈ نام دیکھتا ہے؛ نام بدلنے سے parsing ایسی صورت میں ٹوٹ سکتی ہے جس کی واضح غلطی تلاش بھی نہ ہو سکے۔

اصل نام دوبارہ ملاحظہ کریں:

| فیلڈ | قسم |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string (UUID) |
| `downloadUrl` | string (مکمل URL) |
| `checksum` | string (hex SHA-256) |
| `signature` | string (base64 RSA-SHA256) |
| `size` | number (bytes) |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string (SemVer) |
| `expiresAt` | string (ISO 8601) |

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
