---
title: वेबहुक
description: बिल्ड, ऐप या ऐप कुंजी बदलने पर Native Update आपके सर्वर को हस्ताक्षरित POST भेजता है। हर इवेंट का उदाहरण, Node/PHP सत्यापन, पुनः प्रयास, रोकना और अस्वीकार पते समझें।
topics: [developers, webhooks, standard webhooks]
keywords: [native-update webhooks, ota webhook, build rolled out webhook, standard webhooks verify node, standard webhooks verify php]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# वेबहुक

**वेबहुक, चुनी घटना होने पर Native Update द्वारा आपके सर्वर को भेजा हस्ताक्षरित `POST` है:** बंडल आया, रोलआउट बढ़ा या रुका, ऐप कुंजी रद्द हुई। आपका सर्वर हस्ताक्षर जाँचकर `2xx` देता है और आगे का काम करता है—`#releases` में संदेश, टिकट या अपने डैशबोर्ड में रिकॉर्ड।

## पता जोड़ें {#add}

1. डैशबोर्ड के Developer भाग में **Webhooks** खोलें और **Add an address** चुनें।
2. सर्वर का `https://` पता और चाहें तो नोट लिखें, जैसे “posts to #releases”।
3. कम से कम एक इवेंट चुनें।
4. हस्ताक्षर गोपनीय कुंजी (`whsec_…`) सर्वर की सेटिंग में कॉपी करें। पता जुड़ने पर हम ईमेल भेजते हैं।
5. **Send a test** दबाएँ। जवाब डिलीवरी लॉग में दिखेगा।

पता जोड़ते समय गोपनीय कुंजी स्क्रीन पर आती है। इसलिए पिछले 10 मिनट का साइन-इन चाहिए और [दो-चरण वाला साइन-इन](/developers/two-step-sign-in) चालू हो तो प्रमाणीकरण ऐप का कोड भी। बाद में कुंजी फिर दिखाने पर भी यही नियम है।

## अनुरोध {#request}

हर अनुरोध `POST`, `content-type: application/json`, `user-agent: NativeUpdate-Webhooks/1.0` और तीन [Standard Webhooks](https://www.standardwebhooks.com) हेडर के साथ आता है:

| हेडर | क्या रखता है |
|---|---|
| `webhook-id` | इवेंट ID, जैसे `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`। हर फिर प्रयास और **Send again** पर यही रहता है; इससे दोहरा अनुरोध छोड़ें। |
| `webhook-timestamp` | Unix सेकंड में इस प्रयास का समय। |
| `webhook-signature` | `v1,` और `id.timestamp.body` का base64 HMAC-SHA256। नई कुंजी बनाने के 24 घंटे तक इसमें दो हस्ताक्षर रहते हैं, हर कुंजी का एक, बीच में खाली जगह। |

बॉडी में हमेशा वही तीन फ़ील्ड हैं। `data` में उस चीज़ के नीचे दिए फ़ील्ड ही जाते हैं; हमारे डेटाबेस का नया कॉलम गलती से आपके सर्वर तक नहीं पहुँचता।

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## हस्ताक्षर जाँचें {#verify}

JSON पढ़ने से **पहले** बिल्कुल मिली हुई **मूल** बॉडी से सत्यापन करें। अपने समय से 5 मिनट से अधिक अलग टाइमस्टैम्प अस्वीकार करें, ताकि पकड़ा अनुरोध बाद में फिर न चल सके। कोई भी [Standard Webhooks लाइब्रेरी](https://github.com/standard-webhooks/standard-webhooks) `whsec_` कुंजी बिना बदलाव लेती है; नीचे के दो उदाहरण में कुछ इंस्टॉल नहीं करना पड़ता।

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

Express में केवल उस रूट पर बॉडी कच्ची पढ़ें: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)` और `req.body.toString('utf8')` दें।

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

इसे `file_get_contents('php://input')` और छोटे अक्षर वाले हेडर (`array_change_key_case(getallheaders())`) से बुलाएँ। Laravel में `$request->getContent()` और `$request->header('webhook-id')` लें।

### ज्ञात जवाब से अपना कोड जाँचें {#test-vector}

नीचे का अनुरोध Native Update के अपने हस्ताक्षरकर्ता ने बनाया था और ऊपर के दोनों फ़ंक्शन इस पर `true` देते हैं। गोपनीय कुंजी Standard Webhooks विवरण की सार्वजनिक टेस्ट कुंजी है, वास्तविक कुंजी नहीं। टाइमस्टैम्प पुराना है, इसलिए Node में `now` को `1795253400000` और PHP में `1795253400` दें।

| | |
|---|---|
| गोपनीय कुंजी | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

बॉडी के ठीक वही बाइट:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

बॉडी का एक अक्षर बदलने पर दोनों `false` दें।

## हर इवेंट {#events}

हर उदाहरण पूरी बॉडी है। ID, तारीख और गिनती उदाहरण हैं।

### `build.uploaded` {#build-uploaded}

बंडल आया और उसकी जाँच शुरू हुई। तुरंत जाँच पास हो तो अगला `build.rolled_out` भी जाता है।

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

बंडल जाँच पास कर गया और उसके चैनल के डिवाइस उसे ले सकते हैं।

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

बंडल जाँच विफल हुई, जैसे हस्ताक्षर का मेल न होना।

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

बिल्ड दूसरे चैनल पर कॉपी हुआ। `data` नया बिल्ड है; `promoted_from_id` मूल बिल्ड है।

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

रोलआउट बढ़ा, घटा, रुका या फिर शुरू हुआ—किसी व्यक्ति ने या असफल शुरुआतों के बाद अपने आप। रुकने पर `status: "paused"` दिखता है।

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

बिल्ड हटा। `data` में हटने से पहले का बिल्ड है।

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

ऐप बनाया गया।

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

ऐप अपने बिल्ड और कुंजियों सहित हटाया गया। उनके अलग `build.deleted` या कुंजी इवेंट नहीं जाते।

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

ऐप के लिए `nu_app_` कुंजी बनी। वेबहुक में वास्तविक कुंजी कभी नहीं जाती।

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

ऐप कुंजी को नया गोपनीय मान मिला। पुराना तुरंत बंद हुआ; `key_preview` नए मान की शुरुआत है।

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

ऐप कुंजी रद्द होकर तुरंत बंद हुई।

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

केवल **Send a test** दबाने पर उसी एक पते को जाता है।

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## जवाब, फिर प्रयास और बंद होना {#retries}

- **डिलीवर:** 10 सेकंड में कोई भी `2xx` जवाब।
- **विफलता:** इसके अलावा सब, redirect भी; उसका पीछा नहीं किया जाता। Native Update केवल स्थिति और जवाब के पहले 4 KB रखता है, हेडर नहीं।
- **फिर प्रयास:** कुल 8 प्रयास—पहला तुरंत, फिर 5 सेकंड, 5 मिनट, 30 मिनट, 2 घंटे, 5 घंटे, 10 घंटे और 10 घंटे बाद। हर बार वही `webhook-id`।
- **`410 Gone`** पता तुरंत बंद करता है।
- **लगातार पाँच दिन की विफलताएँ** पता बंद करती हैं। दोनों स्थितियों में अंतिम जवाब और न भेजे इवेंटों की गिनती ईमेल से बताते हैं।

**फिर चालू करें** पता दोबारा जाँचता है और नए इवेंट भेजता है। बंद रहते हुए आए इवेंट डिलीवरी लॉग में हैं; **Send again** से किसी एक को मूल `webhook-id` के साथ भेजा जा सकता है।

## रोकें {#pause}

**Pause** पता हटाए बिना भेजना रोकता है। इस दौरान हुए इवेंट लॉग में **skipped** दर्ज होते हैं, भेजे नहीं जाते। **Resume** के बाद किसी को लॉग से फिर भेजें। रुका या बंद पता भी प्लान की वेबहुक पता सीमा में गिना जाता है।

## नई हस्ताक्षर कुंजी {#rotate}

**Make a new secret** उस पते को नई `whsec_…` कुंजी देता है। अगले 24 घंटे हर अनुरोध में दो हस्ताक्षर होते हैं, दोनों कुंजियों से एक-एक; इस दौरान सर्वर बदला जा सकता है। फिर केवल नई कुंजी से हस्ताक्षर होता है।

## अस्वीकार पते {#refused}

Native Update पता जोड़ते समय और हर भेजने से पहले जाँचता है, फिर केवल जाँचे पते से जुड़ता है:

- केवल `https://`, पोर्ट 443 या 8443, अधिकतम 2,048 अक्षर।
- पते में उपयोगकर्ता नाम या पासवर्ड नहीं। अनुरोध हस्ताक्षर कुंजी से जाँचें।
- स्थानीय या निजी नेटवर्क का पता नहीं: loopback, निजी रेंज, link-local (क्लाउड मेटाडेटा), carrier-grade NAT, दस्तावेज़ी और multicast रेंज, IPv6 में छिपा IPv4, और `2130706433` जैसे संख्यात्मक होस्ट। होस्टनाम का कोई भी मिला पता इनमें हो तो वह अस्वीकार होगा।
- Native Update के अपने होस्ट नहीं; `localhost`, `.local` या `.internal` नाम भी नहीं।

अस्वीकार भेजना विफलता गिना जाता है और उस पते से कुछ नहीं पढ़ा जाता।

## डिलीवरी लॉग {#log}

**Webhooks** पेज अंतिम 50 अनुरोध दिखाता है। पता और परिणाम (delivered, failed, waiting, skipped) से छाँट सकते हैं। हर रिकॉर्ड में भेजी बॉडी, सर्वर का जवाब, लगा समय और अगला प्रयास होता है। लॉग 30 दिन रखे जाते हैं।
