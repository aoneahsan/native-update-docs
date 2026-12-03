---
sidebar_position: 4
title: API अनुबंध
description: हर native-update बैकएंड के लिए सटीक HTTP अनुबंध—छह एंडपॉइंट, अनुरोध और जवाब, प्रमाणीकरण, स्थिति कोड, त्रुटि रूप और SDK द्वारा लागू फ़ील्ड अर्थ।
keywords: [native-update api contract, capacitor ota api spec, native-update http endpoints, native-update signed url, native-update api key auth]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# API अनुबंध

यह पेज v5 डिवाइस अपडेट जाँच और होस्टेड सेवा के संबंधित रूट बताता है। अपना बैकएंड वही डिवाइस अनुबंध लागू कर सकता है, लेकिन छोटे Express उदाहरण में होस्टेड सेवा के नियंत्रण नहीं हैं और उसका अपलोड रूट होस्टेड Management API से अलग है।

अनुबंध छोटा, लेकिन सटीक है। फ़ील्ड नाम बदलने पर SDK की पढ़ने की प्रक्रिया चुपचाप टूट सकती है; गलत आकार के जवाब पर उपयोगी लॉग हमेशा नहीं मिलता। बैकएंड लिखने या जाँचने से पहले पूरा पेज पढ़ें।

:::note यह डिवाइस API है
ये एंडपॉइंट आपका **ऐप** बुलाता है और ऐप API कुंजी (`nu_app_…`) से प्रमाणित होता है।

बंडल अपलोड, प्रकाशन, प्रमोशन या CI/स्क्रिप्ट से रोलआउट बदलना होस्टेड बैकएंड का अलग भाग है, जो एक्सेस टोकन (`nu_pat_…`) लेता है। [Public Management API](/public-api/overview) देखें। दोनों टोकन एक दूसरे की जगह नहीं चलते।
:::

## सामान्य नियम

डिवाइस अपडेट सर्वर और बंडल डाउनलोड HTTPS पर रखें। SDK गैर-HTTPS अपडेट URL अस्वीकार करता है; CLI का स्थानीय निरीक्षण सर्वर v5 डिवाइस बैकएंड नहीं है।

मूल URL `NativeUpdate.initialize()` में दिया `serverUrl` है। नीचे डिवाइस पथ उसी के सापेक्ष हैं। होस्टेड सेवा के लिए `https://nativeupdatebe.aoneahsan.com/api` लें; SDK `/v1/updates/check` जोड़ता है। अपना सर्वर Express उदाहरण की तरह `/api` बिना मूल पता ले सकता है।

अपडेट न होने पर भी सफल जवाब `200 OK` हो। SDK HTTP स्थिति से नहीं, बॉडी के `available` से “अपडेट नहीं” और “एंडपॉइंट खराब” अलग करता है। वास्तविक विफलताओं के लिए `4xx` और `5xx` रखें।

`expiresAt` जैसे वैकल्पिक समाप्ति फ़ील्ड में समयक्षेत्र के साथ ISO 8601 समय दें।

## प्रमाणीकरण

ऐप API कुंजी और मैनेजमेंट टोकन के काम अलग हैं:

| पथ | प्रमाणीकरण | उपयोग |
|---|---|---|
| `{serverUrl}/v1/updates/check` | `X-API-Key: <key>` हेडर | डिवाइस उपलब्धता जाँच। |
| जाँच जवाब का हस्ताक्षरित `downloadUrl` | URL क्वेरी का हस्ताक्षर | बैकएंड से सामान्य होस्टेड बंडल डाउनलोड। सीधा URL सामने आए तो नीचे का FilesHub ऑब्जेक्ट सार्वजनिक है। |
| होस्टेड Management API | `nu_pat_…` एक्सेस टोकन | CLI रिलीज़ प्रबंधन; [Public Management API](/public-api/overview) देखें। |

SDK ऐप API कुंजी से अपडेट पूछता है और मिले डाउनलोड URL को खोलता है। ऐप कुंजी से बंडल अपलोड या प्रकाशित नहीं हो सकता। होस्टेड डैशबोर्ड और उसका प्रमाणीकरण डिवाइस अनुबंध से बाहर है।

### API कुंजी की शर्तें {#api-key-requirements}

API कुंजी अपारदर्शी स्ट्रिंग है जिसे SDK `X-API-Key` में भेजता है। होस्टेड सेवा लागू करती है:

कुंजी केवल एक ऐप की होती है। middleware पहले 12 अक्षरों (`key_prefix`) से `apps.api_keys` में खोजता है, फिर पूरी कुंजी को `key_hash` के साथ bcrypt से मिलाता है। मिले `App` को अनुरोध से जोड़ता है। हर आगे का handler `$app->id` से खोजता है, क्लाइंट के दिए ऐप ID पर भरोसा नहीं करता।

हर कुंजी की `rate_limit` है (डिफ़ॉल्ट 15 मिनट में 600 अनुरोध)। सीमा पर middleware `Retry-After` के साथ `429 Too Many Requests` देता है। अतिरिक्त सुरक्षा के लिए रूट स्तर का `throttle:600,15` पहले चलता है, इसलिए लीक कुंजी पर भी प्रति-IP सीमा है।

कुंजी `revoked` (तुरंत रोक), `deprecated` (चेतावनी लॉग, चलती रहती है) या समाप्त (`expires_at` वर्तमान से पुराना) हो सकती है। कुंजी लीक हो तो revoke तुरंत रोकने का तरीका है; कुंजी बदलते समय deprecation नरम बदलाव देता है।

अपना बैकएंड भी यह व्यवहार रखे। कुंजियाँ साधारण पाठ में न सहेजें; प्रोडक्शन और विकास बिल्ड में एक कुंजी न भेजें; एक ग्राहक की कुंजी से दूसरे के बंडल न खुलें।

## एंडपॉइंट: `GET /api/health` {#endpoint-get-apihealth}

सर्वर उपलब्धता की हल्की जाँच। प्रमाणीकरण नहीं। बाहरी निगरानी और डिप्लॉय के बाद छोटी जाँच में उपयोगी।

**अनुरोध:** URL के अलावा कुछ नहीं। **जवाब:** `200 OK`

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

अपने बैकएंड में चारों फ़ील्ड वैकल्पिक हैं। SDK यह एंडपॉइंट नहीं पढ़ता; आपकी निगरानी पढ़ती है। अटका डिप्लॉय समझने में जो मदद करे, लौटाएँ।

## एंडपॉइंट: `GET {serverUrl}/v1/updates/check` {#endpoint-get-serverurlv1updatescheck}

SDK हर `sync()` या `checkForUpdate()` पर इसे बुलाता है। यह अनुबंध का सबसे महत्वपूर्ण एंडपॉइंट है।

**SDK से आवश्यक हेडर:**

| हेडर | आवश्यक | विवरण |
|---|---|---|
| `X-API-Key` | हाँ | ऐप पहचानता है; न हो या गलत हो तो `401`। |
| `X-Device-ID` | हाँ | स्थिर, अपारदर्शी डिवाइस पहचानकर्ता (SDK प्लेटफ़ॉर्म ID का हैश लेता है)। MAU और रोलआउट में उपयोग; न हो तो `400 MISSING_DEVICE_ID`। |
| `X-Current-Version` | हाँ | डिवाइस पर सक्रिय बंडल संस्करण; `current_version == latest.version` हो तो सर्वर जल्दी लौटता है। |
| `X-Platform` | हाँ | `ios` / `android` / `web` / `all`; प्लेटफ़ॉर्म-विशेष बिल्ड चुनने के लिए। |
| `X-App-Version` | नहीं | नेटिव स्टोर बाइनरी संस्करण, जैसे `1.4.0`; `minNativeVersion` सीमा के लिए। |

**क्वेरी स्ट्रिंग:**

| पैरामीटर | आवश्यक | विवरण |
|---|---|---|
| `channel` | नहीं | डिफ़ॉल्ट `production`; SDK `config.channel` का मान भेजता है। |

**जवाब (अपडेट नहीं):** `200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

SDK किसी भी `message` मान को लेता है; केवल `available` देखता है। “अपडेट नहीं” के कारण:

- चैनल का बिल्ड नहीं है।
- डिवाइस हैश रोलआउट प्रतिशत में नहीं आता।
- मौजूदा संस्करण ही नया संस्करण है।
- बंडल के प्लेटफ़ॉर्म में डिवाइस प्लेटफ़ॉर्म नहीं है।
- `min_native_version` को नई स्टोर बाइनरी चाहिए।

**जवाब (बिलिंग रोक, केवल होस्टेड सेवा):** `200 OK`। नया संस्करण है, लेकिन डेवलपर खाता छूट अवधि से अधिक समय तक प्लान सीमा के ऊपर है, इसलिए बंडल नहीं दिया जाता। 4.2.0 से SDK इसे `held` / `heldMessage` में बताता है; पुराने SDK इसे “अपडेट नहीं” समझते हैं।

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

अपने सर्वर को यह जवाब देना ज़रूरी नहीं।

**जवाब (अपडेट उपलब्ध):** `200 OK`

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

फ़ील्ड अर्थ:

`version` (स्ट्रिंग, आवश्यक) — बंडल का SemVer। सफल इंस्टॉल के बाद SDK इसे `current_version` बनाता है; मान बिना बदले वापस जाना चाहिए।

`bundleId` (स्ट्रिंग, आवश्यक) — बंडल की UUID। एनालिटिक्स इसे पहचानती है। होस्टेड सेवा UUIDv7 बनाती है; कोई भी UUID चलेगी, पर एक बंडल के लिए स्थिर और सभी बंडल में अनोखी हो।

`downloadUrl` (स्ट्रिंग, आवश्यक) — पूरा URL। **सापेक्ष पथ नहीं चलेगा।** SDK सीधे खोलता है। होस्टेड बैकएंड इसे सामान्यतः 30 मिनट के लिए हस्ताक्षरित करता है; SDK अवधि नहीं बढ़ाता। अपना बैकएंड अलग पहुँच नियम रख सकता है। सीधा URL सामने आए तो नीचे का होस्टेड FilesHub ऑब्जेक्ट सार्वजनिक रहता है।

`checksum` (स्ट्रिंग, हस्ताक्षर जाँच के लिए आवश्यक) — बंडल ZIP का छोटे अक्षरों वाला hex SHA-256। SDK डाउनलोड ZIP का फिर हैश लेकर तुलना करता है और मेल न होने पर लागू नहीं करता।

`signature` (स्ट्रिंग, डिफ़ॉल्ट में आवश्यक) — बंडल डेटा पर RSA-SHA256 हस्ताक्षर, base64 में। SDK ऐप में संकलित सार्वजनिक कुंजी से जाँचता है। बिना हस्ताक्षर मोड केवल स्पष्ट विकास छूट से संभव है और नेटिव रिलीज़ बिल्ड में बंद रहता है।

`signatureAlgorithm` (स्ट्रिंग, `signature` होने पर आवश्यक) — ठीक `RSA-SHA256`।

`size` (संख्या, आवश्यक) — बाइट। डाउनलोड प्रगति प्रतिशत का आधार।

`mandatory` (बूलियन, वैकल्पिक) — होस्ट ऐप की अपडेट नीति का मेटाडेटा। नेटिव `sync()` केवल उपलब्धता जाँचता है; डाउनलोड और लागू करने का समय ऐप तय करे। डिफ़ॉल्ट `false`।

`releaseNotes` (स्ट्रिंग, वैकल्पिक) — व्यक्ति के पढ़ने का पाठ। SDK इसे बिना बदले आपके ऐप के अपडेट संदेश में देता है।

`minNativeVersion` (स्ट्रिंग, वैकल्पिक) — SDK इसकी तुलना `X-App-Version` से करता है और डिवाइस की स्टोर बाइनरी पुरानी हो तो रोकता है। इससे नए नेटिव कोड पर निर्भर JS भेज सकते हैं।

`expiresAt` (ISO 8601 स्ट्रिंग, वैकल्पिक) — `downloadUrl` समाप्ति समय। SDK के लिए केवल सूचना; समाप्ति सर्वर लागू करता है, SDK समाप्त URL पर फिर प्रयास नहीं करता।

`delta` (ऑब्जेक्ट या `null`) — डिवाइस के वर्तमान संस्करण के लिए वैकल्पिक `NUDELTA/1` पैच मेटाडेटा। पैच और उससे बने बंडल की अखंडता अलग-अलग जाँची जाती है; विफलता पर `downloadUrl` वाला पूरा बंडल आता है।

**त्रुटि जवाब:**

`X-Device-ID` खाली हो तो `400 Bad Request` और `MISSING_DEVICE_ID`; API कुंजी न हो, रद्द या समाप्त हो तो middleware से `401 Unauthorized`; दर सीमा पर `429 Too Many Requests`।

हर एंडपॉइंट की समान त्रुटि रचना:

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## एंडपॉइंट: हस्ताक्षरित `GET /v1/bundles/{build}/download` {#endpoint-signed-get-v1bundlesbuilddownload}

बंडल ZIP स्ट्रीम करता है। अनुमति हस्ताक्षरित क्वेरी से है—`signature=`, `expires=` और URL बनाते समय शामिल `app_id`, `checksum`, `device`।

**हेडर:** OS HTTP क्लाइंट के अलावा कुछ नहीं। जवाब में `X-Bundle-Checksum` और `Content-Length` मिलते हैं; SDK दोनों से रुककर फिर शुरू होने वाले डाउनलोड सँभालता है।

**जवाब:**

बंडल डेटा के साथ `200 OK`; `Content-Type: application/zip` और `Content-Disposition: attachment; filename="bundle-<version>.zip"`।

हस्ताक्षर न हो, गलत या समाप्त हो; URL का `app_id` बिल्ड के `app_id` से न मिले; या `checksum` सर्वर रिकॉर्ड से न मिले, तो `403 Forbidden`। **403 जानबूझकर अतिरिक्त सुरक्षा है**—लीक या बदले URL से दूसरे ग्राहक का बंडल न निकले।

स्टोरेज में फ़ाइल न मिले, जैसे बंडल आर्काइव होकर डेटा हट गया हो, तो `404 Not Found`।

होस्टेड हस्ताक्षरित URL 30 मिनट चलते हैं। अपना सर्वर URL हस्ताक्षरित करे तो कम से कम इतना समय दें; 5 मिनट की अवधि ने धीमे मोबाइल कनेक्शन पर 20 MB से बड़े डाउनलोड तोड़े थे।

## एंडपॉइंट: `POST /api/v1/analytics/mau` {#endpoint-post-apiv1analyticsmau}

जवाब की प्रतीक्षा बिना MAU संकेत। ऐप अग्रभूमि में आने पर SDK बुलाता है (दोहराव सीमा के साथ)। SaaS में MAU बिलिंग इसी से चलती है।

**हेडर:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`, `X-Bundle-Version`।

**अनुरोध बॉडी:** आवश्यक नहीं। संदर्भ कार्यान्वयन केवल हेडर पढ़ता है।

**जवाब:** `200 OK`

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

**त्रुटि:** `X-Device-ID` खाली हो तो `400 MISSING_DEVICE_ID`।

SDK यहाँ नेटवर्क त्रुटि सँभाल लेता है; MAU संकेत विफल होने से अपडेट नहीं रुकता। जल्दी `200` दें; अनुरोध के समय टिकाऊ रूप से न लिख सकें तो कतार में डालकर तुरंत स्वीकार करें।

## एंडपॉइंट: `POST /api/v1/analytics/download` {#endpoint-post-apiv1analyticsdownload}

बंडल डाउनलोड पूरा या विफल होने का रिकॉर्ड। हर डाउनलोड प्रयास के बाद SDK बुलाता है।

**हेडर:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`।

**अनुरोध बॉडी:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id` (UUID, आवश्यक) — `/updates/check` का `bundleId`।
- `status` (स्ट्रिंग, आवश्यक) — `complete` या `failed`।
- `error` (अधिकतम 500 अक्षर, वैकल्पिक) — केवल `status: failed` पर SDK का त्रुटि पाठ।

**जवाब:** `200 OK` `{"success": true}` या उस ऐप में बंडल ID न मिले तो `404 BUILD_NOT_FOUND`।

होस्टेड सेवा सफल घटना पर `builds.downloads_count` बढ़ाती है। अपना बैकएंड गिनती छोड़ या अलग रख सकता है।

## एंडपॉइंट: `POST /api/v1/analytics/install` {#endpoint-post-apiv1analyticsinstall}

SDK के बंडल लागू करने के प्रयास के बाद सफलता, विफलता या रोलबैक दर्ज करता है।

**हेडर:** `/analytics/download` जैसे।

**अनुरोध बॉडी:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id` (UUID, आवश्यक)।
- `status` (स्ट्रिंग, आवश्यक) — `complete`, `failed` या `rollback`। नया बंडल शुरू न होने पर SDK पिछला लौटाए तो `rollback`।
- `error` (अधिकतम 500 अक्षर, वैकल्पिक) — केवल `status: failed` पर।
- `previous_version` (अधिकतम 50 अक्षर वाली स्ट्रिंग, वैकल्पिक) — लागू होने पर जिस संस्करण से SDK लौटा।

**जवाब:** `200 OK` `{"success": true}` या `404 BUILD_NOT_FOUND`।

होस्टेड सेवा `complete` पर `builds.installs_count` और `rollback` पर `builds.rollbacks_count` बढ़ाती है। डैशबोर्ड हर बिल्ड के पेज पर ये दिखाता है।

## त्रुटि जवाब का रूप

हर त्रुटि का समान रूप है:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` स्थिर स्ट्रिंग है जिस पर SDK निर्णय कर सकता है—`MISSING_DEVICE_ID`, `BUILD_NOT_FOUND`, `INVALID_API_KEY`, `RATE_LIMITED`, `SIGNATURE_VERIFICATION_FAILED` आदि। `message` मनुष्य के लिए है और रिलीज़ों के बीच बदल सकता है; उसे पार्स न करें।

संदेह हो तो [सुरक्षा त्रुटि कोड](/reference/sdk/security/error-codes) के मौजूदा कोड लें। हर बैकएंड में नए कोड बनाने से SDK और सर्वर अर्थ अलग हो जाएँगे।

## फ़ील्ड नाम याद रखें

अपना बैकएंड बनाते समय `version` की जगह `latestVersion`, `downloadUrl` की जगह `url`, या `checksum` की जगह `sha256` साफ़ लग सकता है। **ऐसा न करें।** SDK होस्टेड सेवा के नाम ठीक-ठीक मिलाता है; बदलाव से पढ़ना टूटेगा और साफ़ त्रुटि भी नहीं मिलेगी।

मुख्य नाम फिर देखें:

| फ़ील्ड | टाइप |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string (UUID) |
| `downloadUrl` | string (पूरा URL) |
| `checksum` | string (hex SHA-256) |
| `signature` | string (base64 RSA-SHA256) |
| `size` | number (बाइट) |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string (SemVer) |
| `expiresAt` | string (ISO 8601) |

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
