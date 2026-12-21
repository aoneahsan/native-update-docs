---
sidebar_position: 2
title: 'Public API — Endpoints'
description: 'Public Management API کے تمام راستے اور curl مثالیں: token کی شناخت، app CRUD، API keys، دستخطی keys، keystore backup، builds، upload، promote، rollout، حذف اور کام کی حالت۔'
keywords: [native-update api endpoints, ota upload api, create app api, api key management api, signing key api, keystore backup api, promote build api, rollout api, curl native update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Endpoints

بنیادی URL: `https://nativeupdatebe.aoneahsan.com/api/public/v1`۔ ہر درخواست میں توثیقی ہیڈر: `Authorization: Bearer nu_pat_…`۔

مثالوں میں یہ متغیرات فرض ہیں:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` عددی ID **یا** ایپ کی `app_id` قبول کرتا ہے۔ Native Update ایپ بناتے وقت یہ ID بناتا ہے، مثلاً `07a6b603-fefc-4d0d-941e-8989a59ca780`۔ CI میں `app_id` استعمال کریں؛ ایپ کی عمر بھر یکساں رہتی ہے۔ نئی ایپ کو نئی `app_id` ملتی ہے۔ `com.example.app` جیسی قدر ایپ کی `bundle_id` ہے۔

## ٹوکن

### `GET /token`

ٹوکن کی شناخت اور اس کی مجاز چیزیں۔ اسے پہلے کال کریں تاکہ agent کو app IDs کا اندازہ نہ لگانا پڑے اور حذف کرنے کی اجازت بھی معلوم ہو۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

`all_apps: true` کا مطلب ہے ٹوکن آپ کی ہر ایپ تک پہنچ سکتا ہے۔ اس صورت میں `apps` موجودہ فہرست کا عکس ہے؛ آئندہ ایپس بھی شامل ہوں گی۔ ٹوکن کی خفیہ قدر یہاں کبھی نہیں ملتی؛ اسے dashboard سے نقل کریں۔

## ایپس

### `GET /apps`

ٹوکن کے زیر انتظام ایپس، صفحات میں؛ پہلے سے 20، زیادہ سے زیادہ 50۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — بنائیں

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| فیلڈ | لازمی | وضاحت |
|---|---|---|
| `name` | ہاں | دکھایا جانے والا نام |
| `bundle_id` | نہیں | Reverse-DNS package ID؛ پورے پلیٹ فارم پر منفرد اور مقرر ہونے کے بعد ناقابل تبدیلی |
| `platform` | نہیں | `ios` · `android` · `both`؛ پہلے سے `both` |
| `description` | نہیں | آزاد متن |

نئی ایپ کے ساتھ **201** دیتا ہے۔ **مخصوص ایپس** کے لیے بنا ٹوکن نئی ایپ کو خود اپنے دائرے میں شامل کر لیتا ہے، اس لیے اسے فوراً سنبھالا جا سکتا ہے۔

| اسٹیٹس | Code | وجہ |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | یہ `bundle_id` پہلے کسی اور ایپ کی ہے |
| 422 | `APP_LIMIT_REACHED` | آپ کے plan کی ایپس کی حد پوری ہے |

### `PATCH /apps/{app}` — ترمیم

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

`name`، `platform` اور `description` بدلتا ہے۔ **`bundle_id` ناقابل تبدیلی ہے**؛ یہاں قبول نہیں ہوتی۔ ترمیم شدہ ایپ کے ساتھ **200** آتا ہے۔

### `DELETE /apps/{app}`

**`apps.delete`** والا ٹوکن درکار ہے؛ ورنہ 403 `TOKEN_PERMISSION_DENIED`۔

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

حذف مستقل ہے اور **متعلقہ ریکارڈز تک پھیلتا ہے**؛ ایپ کے builds اور API keys بھی ہٹ جاتے ہیں۔

## Builds

### `GET /apps/{app}/builds`

نئے builds پہلے آتے ہیں۔ `channel` اور `status` سے چھانٹیں۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| پیرامیٹر | قدریں |
|---|---|
| `channel` | `production` · `staging` · `development` |
| `status` | `uploading` · `processing` · `active` · `archived` · `failed` · `paused` |
| `per_page` | 1–50؛ پہلے سے 20 |
| `page` | صفحہ نمبر |

نامعلوم `channel` یا `status` پر چھانٹی خاموشی سے نظر انداز کرنے کے بجائے 422 آتا ہے۔

### `GET /apps/{app}/builds/{build}`

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — اپ لوڈ

ہمیشہ queue میں جاتا ہے۔ ایک job کے ساتھ **202** دیتا ہے جس کی پیش رفت دیکھی جا سکتی ہے؛ [قطار میں کام](/public-api/async-jobs) دیکھیں۔

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

| فیلڈ | لازمی | وضاحت |
|---|---|---|
| `file` | ہاں | `.zip` بنڈل؛ پہلے سے زیادہ سے زیادہ 100 MB |
| `version` | ہاں | سخت semver، مثلاً `1.2.0`؛ چینل کے موجودہ ورژن سے **نیا** ہو |
| `channel` | ہاں | `production` · `staging` · `development` |
| `release_notes` | نہیں | زیادہ سے زیادہ 5000 حروف |
| `min_native_version` | نہیں | مقامی ایپ کا کم از کم ورژن |
| `payload_type` | نہیں | `web_bundle` پہلے سے؛ Capacitor یا React Native کوڈ۔ `assets` مقامی Android یا Flutter ایپ کی پڑھی جانے والی فائلیں، کوڈ نہیں۔ ڈیوائس کو صرف قابل اطلاق build دیا جاتا ہے۔ |
| `rollout_percentage` | نہیں | 1–100؛ پہلے سے 100 |
| `mandatory` | نہیں | ڈیوائس metadata میں لازمی ریلیز کی نشان دہی؛ میزبان ایپ پالیسی نافذ کرتی ہے، SDK خود نصب نہیں کرتا۔ پہلے سے `false` |
| `signature` | نہیں | بنڈل bytes کے الگ base64 RSA-SHA256 دستخط (**4.1.0+**) |

:::tip دستخط کے دو طریقے؛ `signature` آپ کی private key اپنے پاس رکھتا ہے
ایپ کی **سرور والی دستخطی key** ہو تو سرور ہر بنڈل پر دستخط کرتا ہے اور آپ یہ فیلڈ چھوڑ سکتے ہیں۔ **مقامی طور پر** `native-update bundle sign` سے دستخط کریں، private key اپنے پاس رکھیں اور public حصہ binary میں شامل کریں، تو بنے ہوئے دستخط یہاں بھیجیں۔ آپ کی بھیجی قدر **سرور کے دستخط پر فوقیت** رکھتی ہے اور بدلی نہیں جاتی۔

CLI یہ کام آسان کرتی ہے: `deploy` بنڈل کے ساتھ موجود `.sig` خود اٹھاتا ہے اور جس کا درج checksum بھیجے جانے والے بنڈل سے نہ ملے، اسے اپ لوڈ کرنے سے **انکار** کرتا ہے۔

سرور آپ کے دستخط کی تصدیق **نہیں** کرتا؛ اس کے پاس آپ کی public key نہیں ہوتی۔ ڈیوائس، ایپ میں شامل key سے تصدیق کرتی ہے اور غلط دستخط پر بنڈل مسترد کرتی ہے۔ 4.1.0 سے پہلے دستخط بھیجنے کا راستہ ہی نہیں تھا، اس لیے مقامی دستخط کے ساتھ `requireSignature: true` پورا نہیں ہو سکتا تھا۔
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

job بننے سے پہلے ہی دو صورتیں مسترد ہوتی ہیں:

| اسٹیٹس | Code | وجہ |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | یہ ورژن چینل میں پہلے موجود ہے |
| 422 | `VERSION_NOT_NEWER` | چینل کے فعال ورژن سے نیا نہیں |

ورژن کا مسلسل بڑھنا فعال چینل پر downgrade روکتا ہے؛ یہ عام غلطی بھی ہو سکتی ہے اور پہلے درست کیے گئے ورژن کو دوبارہ بھیجنے کا راستہ بھی۔

### `PATCH /apps/{app}/builds/{build}` — روکنا، دوبارہ چلانا، archive

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| فیلڈ | قدریں |
|---|---|
| `status` | `active` · `paused` · `archived` |
| `release_notes` | زیادہ سے زیادہ 5000 حروف |
| `min_native_version` | string یا null |
| `mandatory` | boolean |

صرف `active` builds نئی جانچ پر ڈیوائسز کو پیش ہوتے ہیں، اس لیے روکنے کا اثر اگلی اپ ڈیٹ جانچ سے ہوتا ہے۔ پہلے سے نصب ڈیوائسز کا بنڈل برقرار رہتا ہے۔

ابھی `uploading`، `processing` یا `failed` build کو `status: active` کرنے پر **422 `BUILD_NOT_READY`** آتا ہے۔ build صرف اپ لوڈ job مکمل ہونے پر فعال ہو سکتا ہے، ہاتھ سے نہیں۔

### `POST /apps/{app}/builds/{build}/promote`

دوبارہ اپ لوڈ کیے بغیر build دوسرے چینل میں نقل کرتا ہے؛ نئی row اسی محفوظ بنڈل کو ظاہر کرتی ہے۔

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

نئے build کے ساتھ **201** آتا ہے؛ `promoted_from_id` اصل build کی طرف اشارہ کرتا ہے۔ اسی چینل میں promote کرنے پر 422 `ALREADY_IN_CHANNEL` آتا ہے۔

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| فیلڈ | قدریں |
|---|---|
| `rollout_percentage` | 0–100؛ ریلیز بتدریج بڑھائیں: 10 → 25 → 50 → 100۔ `0` نئی فراہمی روکتا ہے |
| `enabled` | boolean؛ فیصد بدلے بغیر rollout روکیں (`false`) یا چلائیں (`true`) |

ایک یا دونوں فیلڈز بھیجیں۔ rollout روکنے سے نئی ڈیوائسز build نہیں لیتیں؛ دوبارہ شروع ہونے پر وہی فیصد برقرار رہتا ہے۔

### `DELETE /apps/{app}/builds/{build}`

**`builds.delete`** والا ٹوکن درکار ہے؛ ورنہ 403 `TOKEN_PERMISSION_DENIED`۔

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

حذف مستقل ہے اور محفوظ بنڈل پس منظر میں صاف ہوتا ہے۔ دوسرے چینل میں promote کیا گیا build چلتا رہتا ہے؛ promotions ایک ہی محفوظ object استعمال کرتی ہیں اور صفائی اس تعلق کا خیال رکھتی ہے۔

## API keys

App API keys (`nu_app_…`) آپ کی ایپ کے پلگ اِن کی ڈیوائس اپ ڈیٹ endpoints پر توثیق کرتی ہیں۔ یہاں انہیں بنائیں، بدلیں، دوبارہ دیکھیں، محدود یا بند کریں۔ خفیہ قدر صرف بناتے، بدلتے یا reveal کرتے وقت دکھتی ہے۔

### `GET /apps/{app}/api-keys`

ایپ کی keys صرف محفوظ فیلڈز کے ساتھ دکھاتا ہے؛ خفیہ قدر کبھی نہیں۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — بنائیں

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

**201** دیتا ہے۔ `plaintext_key` مکمل key ہے؛ یہ صرف دو جگہوں میں سے ایک ہے جہاں یہ دکھتی ہے (دوسری `reveal` ہے)۔

| اسٹیٹس | Code | وجہ |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | ایپ کی زیادہ سے زیادہ **3 فعال keys** ہو سکتی ہیں؛ پہلے کوئی بدلیں یا بند کریں |
| 429 | `KEY_ACTION_RATE_LIMITED` | مقررہ وقت میں بہت زیادہ key اعمال؛ `Retry-After` ہیڈر کے مطابق انتظار کریں |

### `GET /apps/{app}/api-keys/{key}`

ایک key، صرف محفوظ فیلڈز کے ساتھ؛ ساخت اوپر جیسی ہے۔

### `POST /apps/{app}/api-keys/{key}/rotate`

نئی خفیہ قدر جاری کرتا ہے اور پرانی فوراً غیر مؤثر ہوتی ہے۔ جواب **200**۔

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

دوبارہ دیکھی جا سکنے والی key کا plaintext واپس دیتا ہے۔ جواب **200**۔

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

plaintext دوبارہ پڑھنے کی سہولت سے پہلے بنی key پر **409 `PLAINTEXT_UNAVAILABLE`** آتا ہے؛ نئی نقل کی جا سکنے والی خفیہ قدر کے لیے key بدلیں۔

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

key کو اپنے clients تک محدود کرتا یا پابندی ہٹاتا ہے۔ مکمل طریقہ [API keys محدود کریں](/how-to/restrict-api-keys) میں ہے۔

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

| فیلڈ | وضاحت |
|---|---|
| `origins` | مجاز web origins۔ scheme اور port **عین** ملیں؛ `http://` صرف مقامی hosts کے لیے۔ مکمل host یا `https://*.example.com` wildcard |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]` |
| `ios` | `[{ bundle_id, team_id? }]` |

**خالی body تمام پابندیاں ہٹا دیتی ہے**؛ key ہر جگہ سے چلنے لگتی ہے۔ تازہ key کے ساتھ **200** آتا ہے۔

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` key فوراً بند کرتا ہے؛ `deprecate` اسے آئندہ بند کرنے کے لیے نشان زد کرتا ہے مگر ابھی چلتی رہتی ہے۔ دونوں تازہ key کے ساتھ **200** دیتے ہیں۔

### `DELETE /apps/{app}/api-keys/{key}`

**`keys.delete`** والا ٹوکن درکار ہے؛ ورنہ 403 `TOKEN_PERMISSION_DENIED`۔

```json
{ "data": { "deleted": true, "id": 6 } }
```

ناموجود key پر 404 `KEY_NOT_FOUND`۔

## دستخطی key

ہر ایپ کی زیادہ سے زیادہ ایک فعال دستخطی key ہوتی ہے۔ صرف **public** key اور اس کا fingerprint واپس ملتا ہے؛ private key سرور سے باہر نہیں جاتی۔

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

ابھی key نہیں؛ جواب `200` ہے، 404 نہیں:

```json
{ "data": { "configured": false } }
```

ترتیب موجود ہو:

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — بنائیں

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

**201** آتا ہے۔ ایپ کی دستخطی key پہلے سے ہو تو **409 `SIGNING_KEY_EXISTS`**؛ نئی بنانے کے بجائے موجودہ بدلیں۔

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

نئی public key کے ساتھ **200** آتا ہے۔ بدلنے کے لیے فعال key نہ ہو تو **409 `NO_ACTIVE_SIGNING_KEY`**؛ پہلے key بنائیں۔

## Keystore backup

Android دستخطی keystore کی ZIP نقل محفوظ کریں تاکہ CI مشین یا نیا ساتھی اسے لے سکے۔ `.zip` **نجی** طور پر محفوظ ہوتی ہے اور صرف API سے واپس stream کی جاتی ہے؛ public URL نہیں بنتا۔

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

backup موجود نہ ہو:

```json
{ "data": { "configured": false } }
```

موجود ہو تو صرف metadata:

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — اپ لوڈ یا بدلیں

Multipart درخواست۔ `file` **لازمی** ہے اور زیادہ سے زیادہ **10 MB کی `.zip`** ہو۔ دوبارہ اپ لوڈ پچھلا backup بدل دیتا ہے۔

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

اوپر والے metadata کے ساتھ **201** آتا ہے۔ غیر ZIP فائل پر **422 `KEYSTORE_MUST_BE_ZIP`**۔

### `GET /apps/{app}/keystore/download`

محفوظ `.zip` کو `application/zip` کی صورت میں واپس stream کرتا ہے؛ نجی storage سے proxy ہونے کی وجہ سے public link ظاہر نہیں ہوتا۔

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

backup نہ ہو تو **404 `KEYSTORE_NOT_FOUND`**۔

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## Jobs

### `GET /jobs/{jobId}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

ایپ کے انتظام کا مجاز ہر ٹوکن اس کی job دیکھ سکتا ہے؛ ٹوکن بدلنے سے جاری deploy کی نگرانی نہیں کھوتی۔

## غلطیاں

| اسٹیٹس | Code | مطلب |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | ٹوکن نہیں بھیجا گیا |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | `nu_pat_…` ٹوکن نہیں؛ `nu_app_…` ڈیوائس کے لیے ہے |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | قدر نامکمل یا غلط لکھی گئی |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | نامعلوم یا منسوخ |
| 401 | `ACCESS_TOKEN_INVALID` | مدت ختم |
| 403 | `ACCOUNT_SUSPENDED` | جس اکاؤنٹ کا یہ ٹوکن ہے وہ معطل ہے |
| 403 | `TOKEN_PERMISSION_DENIED` | الگ سے دی جانے والی permission نہیں (`builds.delete` · `apps.delete` · `keys.delete`)؛ `details.required_permission` دیکھیں |
| 404 | `APP_NOT_FOUND` · `BUILD_NOT_FOUND` · `KEY_NOT_FOUND` · `KEYSTORE_NOT_FOUND` · `JOB_NOT_FOUND` | اندراج موجود نہیں **یا** ٹوکن کی ایپس سے باہر |
| 409 | `VERSION_ALREADY_EXISTS` · `BUNDLE_ID_TAKEN` · `SIGNING_KEY_EXISTS` · `NO_ACTIVE_SIGNING_KEY` · `PLAINTEXT_UNAVAILABLE` | متصادم یا نامکمل پیشگی شرط |
| 422 | `VERSION_NOT_NEWER` · `ALREADY_IN_CHANNEL` · `APP_LIMIT_REACHED` · `MAX_KEYS_REACHED` · `BUILD_NOT_READY` · `KEYSTORE_MUST_BE_ZIP` | درخواست معنوی شرط پر مسترد |
| 429 | `KEY_ACTION_RATE_LIMITED` · — | حد: 120 درخواستیں/منٹ، 30 اپ لوڈ/گھنٹہ، یا ہر key کے عمل کی الگ حد (`Retry-After` ہیڈر) |
| 500 | `UPLOAD_FAILED` | بنڈل processing کے لیے قبول نہ ہو سکا |
