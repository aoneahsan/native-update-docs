---
title: إشعارات Webhooks
description: ترسل Native Update طلب POST موقّعًا إلى خادمك عند تغيّر بناء أو تطبيق أو مفتاح. يشرح الدليل الأحداث والتحقق من التوقيع وإعادة المحاولة والإيقاف والروابط المرفوضة.
topics: [developers, webhooks, standard webhooks]
keywords: [native-update webhooks, ota webhook, build rolled out webhook, standard webhooks verify node, standard webhooks verify php]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# إشعارات Webhooks

**Webhook هو طلب `POST` موقّع ترسله Native Update إلى خادمك عند حدوث أمر اخترته:** وصول حزمة، أو توسيع الإتاحة أو إيقافها، أو إبطال مفتاح تطبيق. يتحقق خادمك من التوقيع، ويعيد استجابة `2xx`، ثم ينفذ إجراءك المطلوب، مثل نشر رسالة في `#releases` أو إنشاء تذكرة أو تحديث لوحة خاصة بك.

## إضافة عنوان {#add}

1. افتح **Webhooks** في قسم المطورين بلوحة التحكم، واختر **Add an address**.
2. أدخل عنوان خادمك الذي يبدأ بـ `https://`، وأضف وصفًا اختياريًا مثل «يرسل إلى #releases».
3. اختر حدثًا واحدًا على الأقل.
4. انسخ سر التوقيع (`whsec_…`) إلى إعدادات خادمك. نرسل لك رسالة بريد تؤكد إضافة العنوان.
5. اضغط **Send a test**، وراجع الاستجابة في سجل التسليم.

تُظهر إضافة العنوان سرًا على الشاشة؛ لذا تتطلب تسجيل دخول تم خلال آخر 10 دقائق، ورمزًا من تطبيق المصادقة إذا فعّلت [التحقق بخطوتين](/developers/two-step-sign-in). تنطبق القاعدة نفسها عند عرض السر مجددًا لاحقًا.

## شكل الطلب {#request}

كل طلب من نوع `POST` ويحمل `content-type: application/json` و`user-agent: NativeUpdate-Webhooks/1.0`، مع ترويسات [Standard Webhooks](https://www.standardwebhooks.com) الثلاث:

| الترويسة | محتواها |
|---|---|
| `webhook-id` | معرّف الحدث، مثل `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`. لا يتغير بين إعادة المحاولات أو **Send again**؛ استخدمه لتجاهل التكرار. |
| `webhook-timestamp` | وقت إرسال المحاولة بثواني Unix. |
| `webhook-signature` | البادئة `v1,` ثم HMAC-SHA256 لقيمة `id.timestamp.body` بترميز base64. تحمل الترويسة توقيعين يفصل بينهما فراغ خلال 24 ساعة من إنشاء سر جديد. |

يتضمن جسم الطلب الحقول الثلاثة نفسها دائمًا. يحمل `data` الحقول المعلنة لذلك النوع فقط؛ ولا يصل عمود جديد في قاعدة بياناتنا إلى خادمك بطريق الخطأ.

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## التحقق من التوقيع {#verify}

تحقق باستخدام جسم الطلب **الخام** كما وصل حرفيًا قبل تحليل JSON. ارفض طابعًا زمنيًا يبعد عن ساعتك أكثر من 5 دقائق حتى لا يمكن إعادة إرسال طلب ملتقط لاحقًا. تقبل [مكتبات Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks) سر `whsec_` كما هو؛ والمثالان الآتيان لا يحتاجان إلى حزمة إضافية.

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

مع Express، اقرأ الجسم خامًا في هذا المسار وحده: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)`، ومرر `req.body.toString('utf8')`.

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

استدعِ الدالة مع `file_get_contents('php://input')` والترويسات بأحرف صغيرة عبر `array_change_key_case(getallheaders())`. في Laravel استخدم `$request->getContent()` و`$request->header('webhook-id')`.

### اختبار الشيفرة بنتيجة معروفة {#test-vector}

تعيد الدالتان أعلاه `true` لهذا الطلب الذي أنشأه موقّع Native Update. السر هنا سر اختبار عام من مواصفة Standard Webhooks، وليس سرًا حقيقيًا. مرر `now` بالقيمة `1795253400000` في Node أو `1795253400` في PHP لأن وقت الاختبار أصبح في الماضي.

| | |
|---|---|
| السر | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

الجسم بايتًا ببايت:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

غيّر حرفًا واحدًا في الجسم؛ ويجب أن تعيد الدالتان `false`.

## جميع الأحداث {#events}

يعرض كل مثال جسم الطلب كاملًا. المعرّفات والتواريخ والأعداد قيم توضيحية.

### `build.uploaded` {#build-uploaded}

وصلت حزمة وبدأ فحصها. ترسل الحزمة التي يكتمل فحصها فورًا حدث `build.rolled_out` بعد ذلك.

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

اجتازت الحزمة فحوصها، وأصبحت متاحة للأجهزة على قناتها.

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

فشلت الحزمة في فحوصها، مثل عدم تطابق توقيعها.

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

نُسخ بناء إلى قناة أخرى. يحمل `data` البناء الجديد، ويشير `promoted_from_id` إلى البناء الأصلي.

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

توسعت الإتاحة أو ضاقت أو توقفت أو استؤنفت، سواءً بفعل شخص أو بإيقاف آلي بعد إخفاقات بدء التشغيل. تظهر حالة الإيقاف بالقيمة `status: "paused"`.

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

حُذف بناء. يحمل `data` بياناته قبل الحذف.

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

أُنشئ تطبيق.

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

حُذف التطبيق مع بناه ومفاتيحه. لا يُرسل حدث `build.deleted` مستقل أو حدث مفتاح مستقل للعناصر التابعة.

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

أُنشئ مفتاح `nu_app_` لتطبيق. لا تُدرج قيمة المفتاح نفسه في Webhook.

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

أُعطي مفتاح التطبيق سرًا جديدًا، وتوقف القديم فورًا. يعرض `key_preview` بداية السر الجديد.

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

أُبطل مفتاح تطبيق وتوقف عن العمل فورًا.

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

يُرسل إلى هذا العنوان وحده عند الضغط على **Send a test**.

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

## الاستجابات وإعادة المحاولة والتعطيل {#retries}

- **تم التسليم:** أي استجابة `2xx` خلال 10 ثوانٍ.
- **فشل:** أي استجابة أخرى، بما فيها إعادة التوجيه التي لا تُتبع. تحتفظ Native Update بالحالة وأول 4 KB من جسم استجابتك فقط، دون ترويساتها.
- **إعادة المحاولة:** 8 محاولات إجمالًا؛ الأولى فورًا، ثم بعد 5 ثوانٍ، و5 دقائق، و30 دقيقة، وساعتين، و5 ساعات، و10 ساعات، و10 ساعات أخرى. تحمل كلها `webhook-id` نفسه.
- **`410 Gone`:** يعطّل العنوان فورًا.
- **خمسة أيام متتالية من الإخفاق:** تعطل العنوان. في حالتي التعطيل نرسل لك بريدًا بآخر استجابة وعدد الأحداث التي لم تُرسل.

يعيد **Turn back on** فحص العنوان ثم إرسال الأحداث الجديدة. تظهر أحداث فترة التعطيل في سجل التسليم، ويمكن إرسال أي منها عبر **Send again** مع `webhook-id` الأصلي.

## الإيقاف المؤقت {#pause}

يوقف **Pause** الإرسال من دون حذف العنوان. تُسجل الأحداث أثناء الإيقاف في السجل بوصفها **skipped** ولا تُرسل؛ وبعد **Resume** يمكنك إعادة إرسالها منه. يظل العنوان المتوقف مؤقتًا أو المعطل محتسبًا ضمن حد عناوين Webhooks في خطتك.

## سر توقيع جديد {#rotate}

ينشئ **Make a new secret** سرًا جديدًا من نوع `whsec_…` للعنوان. خلال 24 ساعة تالية، يحمل كل طلب توقيعين، واحدًا لكل سر، حتى تتمكن من تحديث خادمك من دون فقد حدث. بعدها يوقّع السر الجديد وحده.

## العناوين المرفوضة {#refused}

تفحص Native Update العنوان عند إضافته وقبل كل إرسال، ثم تتصل بالعناوين التي تحققت منها فقط:

- يجب أن يبدأ بـ `https://` ويستخدم المنفذ 443 أو 8443، وألا يتجاوز 2,048 حرفًا.
- لا تضع اسم مستخدم أو كلمة مرور في العنوان؛ تحقق من الطلب بسر التوقيع بدلًا من ذلك.
- تُرفض الشبكات المحلية والخاصة: loopback، ونطاقات IP الخاصة، وعناوين link-local ومنها بيانات الاستضافة السحابية، وcarrier-grade NAT، ونطاقات التوثيق والبث المتعدد، وIPv4 المخفي داخل IPv6، والأشكال الرقمية للمضيف مثل `2130706433`. ويُرفض اسم المضيف إذا حُلّ إلى أي عنوان من هذه الفئات.
- تُرفض نطاقات Native Update نفسها، وكذلك `localhost` والأسماء المنتهية بـ `.local` أو `.internal`.

يُحسب الإرسال المرفوض إخفاقًا، ولا تُقرأ أي بيانات من ذلك العنوان.

## سجل التسليم {#log}

تعرض صفحة **Webhooks** آخر 50 طلبًا، مع ترشيحها بحسب العنوان والنتيجة: تم التسليم أو فشل أو في الانتظار أو تم التخطي. يظهر لكل طلب الجسم المرسل وحالة استجابة خادمك والزمن المستغرق وموعد المحاولة التالية. تُحفظ السجلات 30 يومًا.
