---
title: 'Webhooks'
description: 'Build، ایپ یا app key بدلنے پر Native Update آپ کے سرور کو دستخط شدہ POST بھیجتا ہے۔ ہر event کی مثال، Node اور PHP میں دستخط کی تصدیق، دوبارہ کوششیں، وقفہ اور مسترد پتے۔'
topics: [developers, webhooks, standard webhooks]
keywords: [native-update webhooks, ota webhook, build rolled out webhook, standard webhooks verify node, standard webhooks verify php]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhooks

**Webhook وہ دستخط شدہ `POST` ہے جو Native Update آپ کے منتخب واقعے پر آپ کے سرور کو بھیجتا ہے:** بنڈل آئے، rollout بڑھایا یا روکا جائے، یا app key منسوخ ہو۔ آپ کا سرور دستخط کی تصدیق کرکے `2xx` جواب دے، پھر اپنے عمل کے مطابق `#releases` میں پیغام، ticket یا dashboard کی تبدیلی کرے۔

## پتہ شامل کریں {#add}

1. dashboard میں Developer حصے سے **Webhooks** کھولیں اور **Add an address** منتخب کریں۔
2. اپنے سرور کا `https://` پتہ اور، چاہیں تو، ’’posts to #releases‘‘ جیسا نوٹ درج کریں۔
3. کم از کم ایک event منتخب کریں۔
4. دستخط کی خفیہ کلید (`whsec_…`) اپنے سرور کی ترتیبات میں نقل کریں۔ پتہ شامل ہونے کی اطلاع ہم ای میل کرتے ہیں۔
5. **Send a test** دبائیں۔ جواب delivery log میں آئے گا۔

پتہ شامل کرتے وقت خفیہ کلید اسکرین پر دکھتی ہے، اس لیے پچھلے 10 منٹ کی sign-in ضروری ہے۔ [دو مرحلوں والی sign-in](/developers/two-step-sign-in) فعال ہو تو authenticator app کا کوڈ بھی چاہیے۔ بعد میں کلید دوبارہ دیکھنے کے لیے بھی یہی شرط ہے۔

## درخواست {#request}

ہر درخواست `POST` ہے، جس میں `content-type: application/json`، `user-agent: NativeUpdate-Webhooks/1.0` اور [Standard Webhooks](https://www.standardwebhooks.com) کے یہ تین ہیڈرز ہوتے ہیں:

| ہیڈر | اس میں کیا ہے |
|---|---|
| `webhook-id` | event کی شناخت، مثلاً `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`۔ ہر کوشش اور **Send again** پر یکساں رہتی ہے؛ بار بار آئے event کو نظر انداز کرنے کے لیے استعمال کریں۔ |
| `webhook-timestamp` | کوشش بھیجنے کا وقت، Unix سیکنڈ میں۔ |
| `webhook-signature` | `v1,` کے بعد `id.timestamp.body` کا base64 HMAC-SHA256۔ نئی خفیہ کلید بنانے کے بعد 24 گھنٹوں تک اس میں دو اندراج ہوتے ہیں، ہر کلید کے لیے ایک، درمیان میں space۔ |

درخواست کے متن میں ہمیشہ یہی تین فیلڈز ہیں۔ `data` میں ہر واقعے کے لیے صرف درج شدہ فیلڈز آتی ہیں؛ ہمارے database میں نئی column حادثاتی طور پر آپ کے سرور تک نہیں پہنچتی۔

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## دستخط کی تصدیق کریں {#verify}

JSON parse کرنے سے پہلے پہنچنے والے **اصل** bytes کے ساتھ دستخط ملائیں۔ اپنی گھڑی سے 5 منٹ سے زیادہ مختلف timestamp مسترد کریں تاکہ پکڑی گئی درخواست بعد میں دوبارہ نہ چل سکے۔ کوئی بھی [Standard Webhooks library](https://github.com/standard-webhooks/standard-webhooks) `whsec_` کلید کو بغیر تبدیلی قبول کرتی ہے؛ نیچے دیے گئے دونوں طریقوں کے لیے کچھ نصب نہیں کرنا پڑتا۔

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

Express میں اسی route پر body اصل صورت میں پڑھیں: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)`؛ پھر `req.body.toString('utf8')` دیں۔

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

اسے `file_get_contents('php://input')` اور چھوٹے حروف میں headers، `array_change_key_case(getallheaders())`، کے ساتھ کال کریں۔ Laravel میں `$request->getContent()` اور `$request->header('webhook-id')` استعمال کریں۔

### معلوم جواب سے اپنا کوڈ جانچیں {#test-vector}

اوپر کے دونوں functions اس درخواست پر `true` دیتے ہیں؛ اسے Native Update کے اپنے signer نے بنایا تھا۔ یہ Standard Webhooks specification کی public test secret ہے، حقیقی کلید نہیں۔ timestamp ماضی کا ہے، اس لیے Node میں `now` کی قدر `1795253400000` اور PHP میں `1795253400` دیں۔

| | |
|---|---|
| خفیہ کلید | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

متن، عین bytes کے ساتھ:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

متن کا ایک حرف بدلیں؛ دونوں کو `false` دینا چاہیے۔

## تمام events {#events}

ہر مثال مکمل body ہے۔ IDs، تاریخیں اور شمار نمونے ہیں۔

### `build.uploaded` {#build-uploaded}

بنڈل پہنچا اور اس کی جانچ شروع ہوئی۔ فوراً جانچا جانے والا بنڈل اس کے بعد `build.rolled_out` بھی بھیجتا ہے۔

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

بنڈل جانچ سے گزر گیا اور اس کے چینل کی اہل ڈیوائسز اسے لے سکتی ہیں۔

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

بنڈل جانچ میں ناکام ہوا، مثلاً دستخط نہ ملے۔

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

build دوسرے چینل میں نقل کیا گیا۔ `data` نیا build ہے؛ `promoted_from_id` اصل build کی شناخت ہے۔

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

کسی شخص نے rollout بڑھایا، گھٹایا، روکا یا دوبارہ شروع کیا؛ یا ناکام آغاز کے بعد خودکار وقفہ لگا۔ رکا ہوا rollout، `status: "paused"` دکھاتا ہے۔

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

build حذف کیا گیا۔ `data` میں اس کی حذف ہونے سے پہلے کی صورت ہے۔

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

نئی ایپ بنائی گئی۔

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

ایپ اس کے builds اور keys سمیت حذف ہوئی۔ ان کے لیے الگ `build.deleted` یا key event نہیں بھیجا جاتا۔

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

ایپ کے لیے `nu_app_` key بنی۔ اصل key کبھی webhook میں شامل نہیں ہوتی۔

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

app key کو نئی خفیہ قدر دی گئی۔ پرانی فوراً بند ہو گئی؛ `key_preview` میں نئی key کی ابتدا ہے۔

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

app key منسوخ ہوئی اور فوراً کام کرنا بند کر دیا۔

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

صرف **Send a test** دبانے پر اسی ایک پتے کو بھیجا جاتا ہے۔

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

## جواب، دوبارہ کوششیں اور بندش {#retries}

- **پہنچ گیا:** 10 سیکنڈ میں کوئی بھی `2xx` جواب۔
- **ناکامی:** اس کے علاوہ ہر جواب، redirect بھی؛ اس کا پیچھا نہیں کیا جاتا۔ Native Update صرف status اور جواب کے پہلے 4 KB رکھتا ہے، headers نہیں۔
- **دوبارہ کوششیں:** کل 8؛ پہلی فوراً، پھر 5 سیکنڈ، 5 منٹ، 30 منٹ، 2 گھنٹے، 5 گھنٹے، 10 گھنٹے اور 10 گھنٹے بعد۔ ہر کوشش میں وہی `webhook-id` ہوتی ہے۔
- **`410 Gone`** پتے کو فوراً بند کر دیتا ہے۔
- مسلسل **5 دن کی ناکامیاں** پتہ بند کر دیتی ہیں۔ دونوں صورتوں میں ہم آخری جواب اور نہ بھیجے گئے events کی تعداد کے ساتھ آپ کو ای میل کرتے ہیں۔

**Turn back on** پتے کی دوبارہ جانچ کرکے نئے events بھیجتا ہے۔ بندش کے دوران کے events delivery log میں رہتے ہیں؛ وہاں **Send again** سے کوئی بھی event اس کی اصل `webhook-id` کے ساتھ دوبارہ بھیجا جا سکتا ہے۔

## وقفہ {#pause}

**Pause**، پتہ حذف کیے بغیر بھیجنا روکتا ہے۔ اس دوران کے events log میں **skipped** درج ہوتے ہیں اور نہیں بھیجے جاتے؛ **Resume** کے بعد log سے کسی کو بھی دوبارہ بھیجیں۔ رکا یا بند پتہ بھی آپ کے plan کے webhook پتوں کی حد میں شمار ہوتا ہے۔

## نئی دستخطی کلید {#rotate}

**Make a new secret** پتے کو نئی `whsec_…` کلید دیتا ہے۔ اگلے 24 گھنٹوں تک ہر درخواست میں دو دستخط، ہر کلید کے لیے ایک، ہوتے ہیں تاکہ سرور کو بغیر event کھوئے نئی کلید پر منتقل کیا جا سکے۔ اس کے بعد صرف نئی کلید سے دستخط ہوتے ہیں۔

## مسترد کیے جانے والے پتے {#refused}

Native Update پتہ شامل کرتے وقت اور ہر ارسال سے پہلے دوبارہ جانچتا ہے، پھر صرف جانچے گئے IP پتوں سے رابطہ کرتا ہے:

- صرف `https://`، port 443 یا 8443، زیادہ سے زیادہ 2,048 حروف۔
- پتے میں username یا password نہیں۔ اس کے بجائے دستخطی کلید سے درخواست جانچیں۔
- مقامی یا نجی نیٹ ورک کا کوئی پتہ نہیں: loopback، private ranges، link-local (cloud metadata)، carrier-grade NAT، documentation اور multicast ranges، IPv6 میں چھپا IPv4، اور `2130706433` جیسے عددی host۔ hostname ان میں سے کسی پتے پر resolve ہو تو مسترد ہے۔
- Native Update کے اپنے hosts، `localhost`، `.local` یا `.internal` نام نہیں۔

مسترد ارسال ناکامی شمار ہوتی ہے اور اس پتے سے کچھ نہیں پڑھا جاتا۔

## فراہمی کا log {#log}

**Webhooks** صفحے پر حالیہ 50 درخواستیں پتہ اور نتیجے (delivered، failed، waiting، skipped) کے لحاظ سے دیکھی جا سکتی ہیں۔ ہر اندراج میں بھیجا گیا متن، آپ کے سرور کا status، لگنے والا وقت اور اگلی کوشش دکھتی ہے۔ logs 30 دن محفوظ رہتے ہیں۔
