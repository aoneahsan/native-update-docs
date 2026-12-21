---
sidebar_position: 2
title: نقاط اتصال واجهة الإدارة العامة
description: جميع مسارات واجهة الإدارة العامة مع أمثلة curl؛ فحص الرمز وإدارة التطبيقات والمفاتيح والنسخ الاحتياطية والبنى والنشر والإتاحة وحالة الأعمال.
keywords: [native-update api endpoints, ota upload api, create app api, api key management api, signing key api, keystore backup api, promote build api, rollout api, curl native update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# نقاط الاتصال

عنوان الأساس: `https://nativeupdatebe.aoneahsan.com/api/public/v1`.
ترويسة المصادقة لكل طلب: `Authorization: Bearer nu_pat_…`.

تفترض الأمثلة ما يلي:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

تقبل `{app}` المعرّف الرقمي **أو** قيمة `app_id` التي تنشئها Native Update عند إنشاء التطبيق، مثل `07a6b603-fefc-4d0d-941e-8989a59ca780`. استخدم `app_id` في CI؛ فهو ثابت طوال عمر التطبيق. يحصل التطبيق الجديد على قيمة جديدة. أما الصيغة `com.example.app` فهي `bundle_id` الأصلي للتطبيق.

## الرمز

### `GET /token`

تعرف هذه النقطة الرمز ونطاق التطبيقات والإجراءات المسموحة له. استدعِها أولًا حتى لا يخمّن المساعد معرّفات التطبيقات، وللتحقق من أذونات الحذف.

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

تعني `all_apps: true` وصول الرمز إلى جميع تطبيقاتك. تصبح قائمة `apps` لقطة للتطبيقات الحالية، وتشمل الصلاحية التطبيقات التي ستنشئها لاحقًا. لا تعيد النقطة سر الرمز؛ انسخه من لوحة التحكم.

## التطبيقات

### `GET /apps`

التطبيقات التي يديرها الرمز، على صفحات من 20 عنصرًا افتراضيًا وبحد أقصى 50.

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

### `POST /apps` — إنشاء

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| الحقل | مطلوب | ملاحظات |
|---|---|---|
| `name` | نعم | الاسم المعروض |
| `bundle_id` | لا | معرّف الحزمة بنمط DNS المعكوس؛ فريد على مستوى المنصة ولا يتغير بعد تعيينه |
| `platform` | لا | `ios` أو `android` أو `both`؛ الافتراضي `both` |
| `description` | لا | نص حر |

تعيد **201** مع التطبيق الجديد. إذا كان الرمز محدودًا **بتطبيقات محددة**، يُضاف التطبيق المنشأ إلى نطاقه تلقائيًا ليتمكن من إدارته فورًا.

| الحالة | الرمز | السبب |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | قيمة `bundle_id` مسجلة لتطبيق آخر |
| 422 | `APP_LIMIT_REACHED` | استُنفد حد التطبيقات في خطتك |

### `PATCH /apps/{app}` — تعديل

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

تعدل `name` و`platform` و`description`. لا يمكن تغيير **`bundle_id`** ولا يُقبل في هذا الطلب. تعيد **200** مع التطبيق المحدّث.

### `DELETE /apps/{app}`

يتطلب رمزًا يحمل **`apps.delete`**؛ وإلا تعود `403 TOKEN_PERMISSION_DENIED`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

الحذف دائم **ويشمل العناصر التابعة**: تُحذف بنى التطبيق ومفاتيح API معه.

## البنى

### `GET /apps/{app}/builds`

تظهر الأحدث أولًا، ويمكن الترشيح باستخدام `channel` و`status`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| المعامل | القيم |
|---|---|
| `channel` | `production` · `staging` · `development` |
| `status` | `uploading` · `processing` · `active` · `archived` · `failed` · `paused` |
| `per_page` | من 1 إلى 50، والافتراضي 20 |
| `page` | رقم الصفحة |

تعيد قيمة غير معروفة لـ `channel` أو `status` الحالة 422 بدل تجاهل المرشح بصمت.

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

### `POST /apps/{app}/builds` — رفع

يدخل الرفع طابور العمل دائمًا، ويعيد **202** مع عمل يمكن متابعته؛ راجع [الأعمال المدرجة في الطابور](/public-api/async-jobs).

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

| الحقل | مطلوب | ملاحظات |
|---|---|---|
| `file` | نعم | حزمة `.zip`؛ الحد الافتراضي 100 MB |
| `version` | نعم | SemVer صارم مثل `1.2.0`، ويجب أن يكون **أحدث** من رأس القناة |
| `channel` | نعم | `production` أو `staging` أو `development` |
| `release_notes` | لا | حتى 5000 حرف |
| `min_native_version` | لا | أدنى إصدار للتطبيق الأصلي |
| `payload_type` | لا | `web_bundle` افتراضيًا لشيفرة Capacitor أو React Native، أو `assets` لملفات يقرأها تطبيق Android أو Flutter الأصلي، من دون شيفرة. لا يُعرض للجهاز إلا بناء تستطيع SDK المثبتة تطبيقه. |
| `rollout_percentage` | لا | من 1 إلى 100، والافتراضي 100 |
| `mandatory` | لا | يعلّم الإصدار إلزاميًا في بيانات الجهاز. يقرر التطبيق المضيف كيفية فرض ذلك؛ ولا تثبته SDK تلقائيًا. الافتراضي `false` |
| `signature` | لا | توقيع RSA-SHA256 منفصل على بايتات الحزمة بترميز base64، منذ **4.1.0** |

:::tip التوقيع بنمطين: يحافظ `signature` على مفتاحك الخاص خارج الخادم
إذا كان للتطبيق **مفتاح توقيع على الخادم**، فيوقع الخادم كل حزمة ويمكنك ترك هذا الحقل. وإذا وقّعت **محليًا** باستخدام `native-update bundle sign`، واحتفظت بالمفتاح الخاص لديك وضمّنت العام في ثنائي التطبيق، فأرسل التوقيع الناتج هنا. يأخذ التوقيع الذي ترسله **الأولوية على توقيع الخادم** ولا يُستبدل.

تتكفل CLI بذلك؛ إذ يقرأ `deploy` ملف `.sig` المجاور للحزمة تلقائيًا، **ويرفض** رفع توقيع لا تطابق بصمته الحزمة المرسلة.

لا يتحقق الخادم **من توقيعك** لأنه لا يملك مفتاحك العام. يحدث التحقق على الجهاز باستخدام المفتاح المضمّن في التطبيق، ويُرفض التوقيع السيئ. قبل 4.1.0 لم توجد طريقة لإرسال توقيع المرسل، فلم يستطع نمط التوقيع المحلي تلبية `requireSignature: true`.
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

قد يحدث رفضان فورًا قبل إنشاء أي عمل:

| الحالة | الرمز | السبب |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | الإصدار موجود بالفعل في القناة |
| 422 | `VERSION_NOT_NEWER` | الإصدار ليس أحدث من رأس القناة النشط |

يمنع شرط تصاعد الإصدار خفض النسخة على قناة نشطة، سواءً حدث ذلك خطأً أو محاولة لإعادة نشر إصدار سبق إصلاحه.

### `PATCH /apps/{app}/builds/{build}` — إيقاف أو استئناف أو أرشفة

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| الحقل | القيم |
|---|---|
| `status` | `active` · `paused` · `archived` |
| `release_notes` | حتى 5000 حرف |
| `min_native_version` | سلسلة أو `null` |
| `mandatory` | قيمة منطقية |

لا تُقدَّم للأجهزة إلا البنى `active`، ولذلك يظهر أثر الإيقاف عند فحص التحديث التالي.

تعيين `status` على `active` لبناء ما زال `uploading` أو `processing` أو `failed` يعيد **422 `BUILD_NOT_READY`**. لا يصبح البناء نشطًا إلا بعد اكتمال عمل رفعه، لا بتغيير يدوي لحالته.

### `POST /apps/{app}/builds/{build}/promote`

ينسخ البناء إلى قناة أخرى من دون إعادة رفع الملف؛ ويشير السجل الجديد إلى الحزمة المخزنة نفسها.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

يعيد **201** مع البناء الجديد، وتشير `promoted_from_id` إلى الأصل. ترقية البناء إلى قناته نفسها تعيد `422 ALREADY_IN_CHANNEL`.

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| الحقل | القيم |
|---|---|
| `rollout_percentage` | من 0 إلى 100؛ يمكن رفع الإتاحة 10 ← 25 ← 50 ← 100. القيمة `0` توقفها |
| `enabled` | قيمة منطقية؛ `false` للإيقاف أو `true` للاستئناف من دون تغيير النسبة |

أرسل أحد الحقلين أو كليهما. يمنع الإيقاف أجهزة جديدة من اختيار البناء، ويستأنف من النسبة نفسها.

### `DELETE /apps/{app}/builds/{build}`

يتطلب رمزًا يحمل **`builds.delete`**؛ وإلا تعود `403 TOKEN_PERMISSION_DENIED`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

الحذف دائم، ويُنظف الملف المخزن في الخلفية. يستمر البناء الذي رُقّي إلى قناة أخرى في العمل، لأن الترقيات تشترك في كائن تخزين واحد وتحترم عملية التنظيف هذا الاشتراك.

## مفاتيح API

تصادق مفاتيح التطبيق (`nu_app_…`) على الإضافة داخل تطبيقك أمام واجهة تحديث الأجهزة. يمكنك إنشاؤها وتدويرها وكشفها وتقييدها وإيقافها هنا. تظهر قيمة السر عند الإنشاء أو التدوير أو الكشف فقط.

### `GET /apps/{app}/api-keys`

يعرض مفاتيح التطبيق وحقولها الآمنة فقط، من دون السر.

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

### `POST /apps/{app}/api-keys` — إنشاء

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

يعيد **201**. يحمل `plaintext_key` المفتاح كاملًا؛ وهذا أحد موضعي ظهوره، والآخر `reveal`.

| الحالة | الرمز | السبب |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | يسمح التطبيق بحد أقصى **3 مفاتيح نشطة**؛ دوّر أو أوقف مفتاحًا أولًا |
| 429 | `KEY_ACTION_RATE_LIMITED` | كثرت إجراءات المفاتيح خلال الفترة المحددة؛ انتظر وفق `Retry-After` |

### `GET /apps/{app}/api-keys/{key}`

مفتاح واحد بحقول آمنة فقط، بالشكل أعلاه.

### `POST /apps/{app}/api-keys/{key}/rotate`

يصدر سرًا جديدًا ويبطل القديم فورًا. يعيد **200**.

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

يعيد قراءة النص الصريح لمفتاح قابل للاسترداد. يعيد **200**.

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

يعيد مفتاح أُنشئ قبل توفر الاسترداد **409 `PLAINTEXT_UNAVAILABLE`**؛ دوّره للحصول على سر قابل للنسخ.

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

يقيّد المفتاح بعملائه أو يمحو القيود. راجع [تقييد مفاتيح API](/how-to/restrict-api-keys) للنموذج الكامل.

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

| الحقل | ملاحظات |
|---|---|
| `origins` | أصول الويب المسموحة. يجب تطابق البروتوكول والمنفذ **حرفيًا**؛ يسمح بـ `http://` للمضيف المحلي فقط. يقبل مضيفًا محددًا أو النمط `https://*.example.com` |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]` |
| `ios` | `[{ bundle_id, team_id? }]` |

**الجسم الفارغ يمحو كل القيود**؛ فيعمل المفتاح من أي مكان. تعود **200** مع المفتاح المحدّث.

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

تُبطل `revoke` المفتاح فورًا، بينما تضعه `deprecate` في مسار التقاعد مع استمراره في العمل. تعيد الدالتان **200** مع المفتاح المحدّث.

### `DELETE /apps/{app}/api-keys/{key}`

يتطلب رمزًا يحمل **`keys.delete`**؛ وإلا تعود `403 TOKEN_PERMISSION_DENIED`.

```json
{ "data": { "deleted": true, "id": 6 } }
```

يعيد المفتاح المفقود `404 KEY_NOT_FOUND`.

## مفتاح التوقيع

لكل تطبيق مفتاح توقيع نشط واحد على الأكثر. لا تعود إلا قيمة المفتاح **العام** وبصمته؛ ولا يغادر المفتاح الخاص الخادم.

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

عند عدم وجود مفتاح تعود `200`، لا 404:

```json
{ "data": { "configured": false } }
```

عند ضبط المفتاح:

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

### `POST /apps/{app}/signing-key` — إنشاء

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

يعيد **201**. إذا كان للتطبيق مفتاح توقيع بالفعل، تعود **409 `SIGNING_KEY_EXISTS`**؛ دوّره بدل إنشاء آخر.

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

يعيد **200** مع المفتاح العام الجديد. إذا لم يوجد مفتاح نشط لتدويره، تعود **409 `NO_ACTIVE_SIGNING_KEY`**؛ أنشئ مفتاحًا أولًا.

## نسخة Keystore الاحتياطية

احفظ نسخة ZIP من keystore توقيع Android ليستطيع جهاز CI أو عضو فريق جديد استردادها. يُحفظ ملف `.zip` بصلاحية **خاصة**، ويُبث عبر API فقط من دون رابط عام.

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

عند عدم وجود نسخة احتياطية:

```json
{ "data": { "configured": false } }
```

عند وجودها، تعود البيانات الوصفية فقط:

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — رفع أو استبدال

طلب multipart يتطلب الحقل **`file`** بصيغة **`.zip` لا تتجاوز 10 MB**. يؤدي الرفع مرة أخرى إلى استبدال النسخة السابقة.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

يعيد **201** مع البيانات الوصفية أعلاه. يعيد الملف غير المضغوط بصيغة ZIP **422 `KEYSTORE_MUST_BE_ZIP`**.

### `GET /apps/{app}/keystore/download`

يبث ملف `.zip` المخزن بوسيط `application/zip` عبر التخزين الخاص، من دون كشف رابط عام.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

إذا لم توجد نسخة احتياطية، تعود **404 `KEYSTORE_NOT_FOUND`**.

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## الأعمال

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

يرى العمل أي رمز يدير التطبيق المرتبط به، لذا لا يترك تدوير الرمز عملية نشر جارية من دون إمكانية متابعة.

## الأخطاء

| الحالة | الرمز | المعنى |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | لم يُرسل رمز |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | الرمز ليس من نوع `nu_pat_…`؛ ينتمي مفتاح `nu_app_…` إلى واجهة الجهاز |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | الرمز مقتطع أو كُتب خطأً |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | الرمز غير معروف أو مبطل |
| 401 | `ACCESS_TOKEN_INVALID` | انتهت صلاحية الرمز |
| 403 | `ACCOUNT_SUSPENDED` | الحساب الذي يتبعه الرمز موقوف |
| 403 | `TOKEN_PERMISSION_DENIED` | ينقصه إذن اختياري مثل `builds.delete` أو `apps.delete` أو `keys.delete`؛ راجع `details.required_permission` |
| 404 | `APP_NOT_FOUND` · `BUILD_NOT_FOUND` · `KEY_NOT_FOUND` · `KEYSTORE_NOT_FOUND` · `JOB_NOT_FOUND` | العنصر غائب **أو** خارج نطاق تطبيقات الرمز |
| 409 | `VERSION_ALREADY_EXISTS` · `BUNDLE_ID_TAKEN` · `SIGNING_KEY_EXISTS` · `NO_ACTIVE_SIGNING_KEY` · `PLAINTEXT_UNAVAILABLE` | تعارض أو شرط مسبق غير متحقق |
| 422 | `VERSION_NOT_NEWER` · `ALREADY_IN_CHANNEL` · `APP_LIMIT_REACHED` · `MAX_KEYS_REACHED` · `BUILD_NOT_READY` · `KEYSTORE_MUST_BE_ZIP` | رفض بسبب معنى الطلب |
| 429 | `KEY_ACTION_RATE_LIMITED` · — | تجاوز حد 120 طلبًا في الدقيقة أو 30 رفعًا في الساعة أو حد إجراء مفتاح؛ راجع `Retry-After` |
| 500 | `UPLOAD_FAILED` | تعذّر قبول الحزمة للمعالجة |
