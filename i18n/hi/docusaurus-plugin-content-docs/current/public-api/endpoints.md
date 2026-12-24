---
sidebar_position: 2
title: Public API — एंडपॉइंट
description: सार्वजनिक मैनेजमेंट API के सभी रूट और curl उदाहरण—टोकन, ऐप, API कुंजी, हस्ताक्षर कुंजी, कीस्टोर, बिल्ड, अपलोड, प्रमोशन, रोलआउट, हटाना और जॉब।
keywords: [native-update api endpoints, ota upload api, create app api, api key management api, signing key api, keystore backup api, promote build api, rollout api, curl native update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# एंडपॉइंट

मूल URL: `https://nativeupdatebe.aoneahsan.com/api/public/v1`
हर अनुरोध का प्रमाणीकरण हेडर: `Authorization: Bearer nu_pat_…`

उदाहरण मानते हैं:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` में संख्यात्मक ID **या** ऐप का `app_id` चलता है। Native Update ऐप बनाते समय यह पहचानकर्ता देता है, जैसे `07a6b603-fefc-4d0d-941e-8989a59ca780`। CI में `app_id` लें: ऐप के जीवनभर स्थिर रहता है। नए ऐप को नया `app_id` मिलता है। `com.example.app` जैसा मान ऐप का `bundle_id` है।

## टोकन {#token}

### `GET /token`

टोकन की पहचान और पहुँच बताता है। पहले इसे बुलाएँ, ताकि एजेंट ऐप ID का अनुमान न लगाए और हटाने की अनुमति जाँच ले।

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

`all_apps: true` का अर्थ आपके सभी ऐप तक टोकन की पहुँच है। `apps` सूची उस समय की झलक है; बाद में बने ऐप भी शामिल होंगे। यहाँ टोकन का गोपनीय मान नहीं मिलता; उसे डैशबोर्ड से कॉपी करें।

## ऐप {#apps}

### `GET /apps`

टोकन द्वारा सँभाले ऐप। पेजों में सूची (20, अधिकतम 50)।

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

### `POST /apps` — बनाएँ

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| फ़ील्ड | आवश्यक | विवरण |
|---|---|---|
| `name` | हाँ | दिखने वाला नाम |
| `bundle_id` | नहीं | reverse-DNS पैकेज ID; पूरे प्लेटफ़ॉर्म में अलग, एक बार तय होने पर नहीं बदलती |
| `platform` | नहीं | `ios` · `android` · `both` (डिफ़ॉल्ट `both`) |
| `description` | नहीं | स्वतंत्र पाठ |

नए ऐप के साथ **201** मिलता है। खास ऐप तक सीमित टोकन नए ऐप को अपने दायरे में **स्वयं जोड़ता** है, ताकि आप तुरंत सँभाल सकें।

| स्थिति | कोड | कारण |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | यह `bundle_id` दूसरे ऐप की है |
| 422 | `APP_LIMIT_REACHED` | प्लान की ऐप सीमा भर गई |

### `PATCH /apps/{app}` — बदलें

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

`name`, `platform` और `description` बदलता है। **`bundle_id` नहीं बदल सकती** और यहाँ स्वीकार नहीं होती। बदला ऐप **200** में लौटता है।

### `DELETE /apps/{app}`

टोकन में **`apps.delete`** चाहिए, अन्यथा 403 `TOKEN_PERMISSION_DENIED`।

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

यह स्थायी और **संबद्ध हटाना** है—ऐप के बिल्ड और API कुंजियाँ भी हटती हैं।

## बिल्ड {#builds}

### `GET /apps/{app}/builds`

नया पहले। `channel` और `status` से छाँटें।

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| पैरामीटर | मान |
|---|---|
| `channel` | `production` · `staging` · `development` |
| `status` | `uploading` · `processing` · `active` · `archived` · `failed` · `paused` |
| `per_page` | 1–50 (डिफ़ॉल्ट 20) |
| `page` | पेज संख्या |

अज्ञात `channel` या `status` को चुपचाप छोड़ने के बजाय 422 मिलता है।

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

### `POST /apps/{app}/builds` — अपलोड

हमेशा कतार में जाता है। एक जॉब के साथ **202** लौटता है, जिसकी प्रगति देखी जा सकती है; [कतार वाले जॉब](/public-api/async-jobs) देखें।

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

| फ़ील्ड | आवश्यक | विवरण |
|---|---|---|
| `file` | हाँ | `.zip` बंडल, डिफ़ॉल्ट अधिकतम 100 MB। |
| `version` | हाँ | सख़्त SemVer, जैसे `1.2.0`; चैनल के मौजूदा संस्करण से **नया** हो। |
| `channel` | हाँ | `production` · `staging` · `development` |
| `release_notes` | नहीं | अधिकतम 5000 अक्षर |
| `min_native_version` | नहीं | न्यूनतम नेटिव ऐप संस्करण |
| `payload_type` | नहीं | `web_bundle` (डिफ़ॉल्ट): Capacitor या React Native कोड। `assets`: नेटिव Android या Flutter ऐप की पढ़ी फ़ाइलें, कोड नहीं। डिवाइस को केवल उसके SDK से लग सकने वाला बिल्ड मिलता है। |
| `rollout_percentage` | नहीं | 1–100, डिफ़ॉल्ट 100 |
| `mandatory` | नहीं | डिवाइस मेटाडेटा में अनिवार्य चिह्न। नीति होस्ट ऐप लागू करे; SDK अपने आप इंस्टॉल नहीं करता। डिफ़ॉल्ट `false`। |
| `signature` | नहीं | बंडल डेटा का base64 RSA-SHA256 अलग हस्ताक्षर (**4.1.0+**) |

:::tip हस्ताक्षर के दो तरीके; `signature` से निजी कुंजी आपके पास रहती है
ऐप की **सर्वर वाली हस्ताक्षर कुंजी** हो तो सर्वर हर बंडल हस्ताक्षरित करता है और यह फ़ील्ड छोड़ सकते हैं। **स्थानीय हस्ताक्षर** में `native-update bundle sign` चलाकर निजी कुंजी अपने पास रखें, सार्वजनिक हिस्सा बाइनरी में दें और मिला हस्ताक्षर यहाँ भेजें। आपका दिया मान **सर्वर हस्ताक्षर से ऊपर** है; वह बदला नहीं जाता।

CLI यह अपने आप करता है: `deploy` बंडल के पास की `.sig` उठाता है और जिस बंडल को भेज रहा है उसके चेकसम से हस्ताक्षर रिकॉर्ड न मिले तो अपलोड **रोक देता है**।

सर्वर आपका हस्ताक्षर **सत्यापित नहीं** करता, क्योंकि उसके पास आपकी सार्वजनिक कुंजी नहीं। बाइनरी में दी कुंजी से डिवाइस जाँचता है और गलत हस्ताक्षर पर रुकता है। 4.1.0 से पहले कॉलर हस्ताक्षर भेजने का रास्ता नहीं था, इसलिए स्थानीय तरीके से `requireSignature: true` पूरा नहीं हो सकता था।
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

जॉब बनने से पहले दो कारणों से तुरंत इनकार होता है:

| स्थिति | कोड | कारण |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | संस्करण चैनल में पहले से है |
| 422 | `VERSION_NOT_NEWER` | चैनल के सक्रिय संस्करण से नया नहीं |

बढ़ता संस्करण नियम लाइव चैनल पर पुराने संस्करण पर लौटना रोकता है। यह सामान्य गलती और पहले सुधरे संस्करण को फिर भेजने, दोनों से बचाता है।

### `PATCH /apps/{app}/builds/{build}` — रोकें, फिर चलाएँ, आर्काइव करें

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| फ़ील्ड | मान |
|---|---|
| `status` | `active` · `paused` · `archived` |
| `release_notes` | अधिकतम 5000 अक्षर |
| `min_native_version` | स्ट्रिंग या null |
| `mandatory` | बूलियन |

डिवाइस को केवल `active` बिल्ड मिलता है। रोकने का प्रभाव अगली अपडेट जाँच पर आता है।

`uploading`, `processing` या `failed` बिल्ड पर `status: active` देने से **422 `BUILD_NOT_READY`** मिलता है। अपलोड जॉब पूरा होने पर ही बिल्ड सक्रिय होता है, हाथ से नहीं।

### `POST /apps/{app}/builds/{build}/promote`

दोबारा अपलोड किए बिना बिल्ड दूसरे चैनल में कॉपी करता है; नया रिकॉर्ड उसी संग्रहित बंडल की ओर जाता है।

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

नए बिल्ड के साथ **201** लौटता है; `promoted_from_id` मूल बिल्ड बताता है। उसी चैनल में प्रमोशन पर 422 `ALREADY_IN_CHANNEL` मिलता है।

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| फ़ील्ड | मान |
|---|---|
| `rollout_percentage` | 0–100; रिलीज़ क्रमशः 10 → 25 → 50 → 100 बढ़ाएँ, `0` रोकता है |
| `enabled` | बूलियन; प्रतिशत बदले बिना `false` से रोकें या `true` से फिर चलाएँ |

एक या दोनों फ़ील्ड भेजें। रोकने से नए डिवाइस बिल्ड नहीं लेंगे; फिर चालू करने पर वही प्रतिशत रहेगा।

### `DELETE /apps/{app}/builds/{build}`

टोकन में **`builds.delete`** चाहिए; अन्यथा 403 `TOKEN_PERMISSION_DENIED`।

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

हटाना स्थायी है; संग्रहित बंडल बाद में साफ़ होता है। दूसरे चैनल में प्रमोट बिल्ड चलता रहेगा—प्रमोशन एक ही ऑब्जेक्ट साझा करते हैं और सफ़ाई यह ध्यान रखती है।

## API कुंजियाँ {#api-keys}

ऐप API कुंजी (`nu_app_…`) डिवाइस अपडेट API पर ऐप के प्लगइन को प्रमाणित करती है। यहाँ बनाएँ, बदलें, फिर दिखाएँ, सीमित या बंद करें। वास्तविक कुंजी केवल बनाते, बदलते और फिर दिखाते समय आती है।

### `GET /apps/{app}/api-keys`

ऐप कुंजी सूची केवल सुरक्षित फ़ील्ड देती है, गोपनीय मान नहीं।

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

### `POST /apps/{app}/api-keys` — बनाएँ

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

**201** लौटता है। `plaintext_key` पूरी कुंजी है; यह केवल यहाँ और `reveal` में दिखती है।

| स्थिति | कोड | कारण |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | एक ऐप में अधिकतम **3 सक्रिय कुंजियाँ**; पहले बदलें या एक बंद करें |
| 429 | `KEY_ACTION_RATE_LIMITED` | समय सीमा में बहुत कुंजी कार्रवाइयाँ; `Retry-After` तक प्रतीक्षा करें |

### `GET /apps/{app}/api-keys/{key}`

एक कुंजी के सुरक्षित फ़ील्ड, ऊपर वाले रूप में।

### `POST /apps/{app}/api-keys/{key}/rotate`

नया गोपनीय मान देता है और पुराना तुरंत बंद करता है। **200** लौटता है।

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

सहेजने योग्य कुंजी का साधारण पाठ फिर पढ़ता है। **200** लौटता है।

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

रिकवरी सुविधा से पहले बनी कुंजी पर **409 `PLAINTEXT_UNAVAILABLE`** मिलता है; कॉपी योग्य नई कुंजी के लिए उसे बदलें।

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

कुंजी को क्लाइंट तक सीमित या सीमा साफ़ करता है। पूरा तरीका: [API कुंजी सीमित करें](/how-to/restrict-api-keys)।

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

| फ़ील्ड | विवरण |
|---|---|
| `origins` | अनुमत वेब मूल पते; योजना और पोर्ट **ठीक मिलें**; `http://` केवल स्थानीय होस्ट; सटीक होस्ट या `https://*.example.com` wildcard |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]` |
| `ios` | `[{ bundle_id, team_id? }]` |

**खाली बॉडी सारी सीमाएँ साफ़** करती है; कुंजी कहीं से भी चलने लगती है। बदली कुंजी के साथ **200** लौटता है।

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` तुरंत बंद करता है; `deprecate` भविष्य में हटाने के लिए चिह्नित करता है लेकिन कुंजी चलती रहती है। दोनों बदली कुंजी के साथ **200** देते हैं।

### `DELETE /apps/{app}/api-keys/{key}`

टोकन में **`keys.delete`** चाहिए; अन्यथा 403 `TOKEN_PERMISSION_DENIED`।

```json
{ "data": { "deleted": true, "id": 6 } }
```

न मिली कुंजी पर 404 `KEY_NOT_FOUND`।

## हस्ताक्षर कुंजी {#signing-key}

हर ऐप में अधिकतम एक सक्रिय हस्ताक्षर कुंजी है। केवल **सार्वजनिक** कुंजी और फ़िंगरप्रिंट लौटते हैं; निजी कुंजी सर्वर से बाहर नहीं जाती।

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

अभी कुंजी नहीं है—यह 404 नहीं, `200` है:

```json
{ "data": { "configured": false } }
```

कुंजी मौजूद है:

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

### `POST /apps/{app}/signing-key` — बनाएँ

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

**201** लौटता है। पहले से हस्ताक्षर कुंजी हो तो **409 `SIGNING_KEY_EXISTS`**; नई बनाने की जगह बदलें।

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

नई सार्वजनिक कुंजी के साथ **200** लौटता है। बदलने के लिए सक्रिय कुंजी न हो तो **409 `NO_ACTIVE_SIGNING_KEY`**; पहले बनाएँ।

## कीस्टोर बैकअप {#keystore-backup}

Android हस्ताक्षर कीस्टोर की ZIP प्रति रखें, ताकि CI मशीन या नया साथी उसे पा सके। ZIP **निजी** रूप में रहती है और केवल API से वापस स्ट्रीम होती है; सार्वजनिक URL नहीं मिलता।

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

बैकअप नहीं:

```json
{ "data": { "configured": false } }
```

मौजूद है—केवल मेटाडेटा:

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — अपलोड / बदलें

Multipart। `file` **आवश्यक** है; **`.zip`, अधिकतम 10 MB**। फिर अपलोड पुराना बैकअप बदलता है।

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

ऊपर के मेटाडेटा के साथ **201** लौटता है। ZIP न हो तो **422 `KEYSTORE_MUST_BE_ZIP`**।

### `GET /apps/{app}/keystore/download`

निजी स्टोरेज से `application/zip` वापस स्ट्रीम करता है; सार्वजनिक लिंक नहीं दिखता।

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

बैकअप न हो तो **404 `KEYSTORE_NOT_FOUND`**।

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## जॉब {#jobs}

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

जॉब उस ऐप को सँभाल सकने वाले हर टोकन को दिखता है; टोकन बदलने से चल रहा डिप्लॉय बीच में नहीं छूटता।

## त्रुटियाँ {#errors}

| स्थिति | कोड | अर्थ |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | टोकन नहीं भेजा |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | `nu_pat_…` टोकन नहीं (`nu_app_…` डिवाइस API की कुंजी है) |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | अधूरा या गलत लिखा |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | अज्ञात या रद्द |
| 401 | `ACCESS_TOKEN_INVALID` | समाप्त |
| 403 | `ACCOUNT_SUSPENDED` | जिस खाते का यह टोकन है, वह निलंबित है |
| 403 | `TOKEN_PERMISSION_DENIED` | वैकल्पिक अनुमति नहीं (`builds.delete` · `apps.delete` · `keys.delete`); `details.required_permission` देखें |
| 404 | `APP_NOT_FOUND` · `BUILD_NOT_FOUND` · `KEY_NOT_FOUND` · `KEYSTORE_NOT_FOUND` · `JOB_NOT_FOUND` | मौजूद नहीं **या** टोकन के ऐप दायरे से बाहर |
| 409 | `VERSION_ALREADY_EXISTS` · `BUNDLE_ID_TAKEN` · `SIGNING_KEY_EXISTS` · `NO_ACTIVE_SIGNING_KEY` · `PLAINTEXT_UNAVAILABLE` | टकराव या पूर्व शर्त पूरी नहीं |
| 422 | `VERSION_NOT_NEWER` · `ALREADY_IN_CHANNEL` · `APP_LIMIT_REACHED` · `MAX_KEYS_REACHED` · `BUILD_NOT_READY` · `KEYSTORE_MUST_BE_ZIP` | अर्थ की दृष्टि से अस्वीकार |
| 429 | `KEY_ACTION_RATE_LIMITED` · — | दर सीमा: 120/मिनट, 30 अपलोड/घंटा या प्रति-कुंजी कार्रवाई सीमा (`Retry-After` हेडर) |
| 500 | `UPLOAD_FAILED` | बंडल प्रसंस्करण के लिए नहीं लिया जा सका |
