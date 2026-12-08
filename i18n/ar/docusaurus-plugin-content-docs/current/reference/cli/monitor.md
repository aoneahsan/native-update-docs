---
sidebar_position: 8
title: monitor — قراءة الإحصاءات مرة واحدة
description: "يقرأ native-update monitor المسار /api/stats من خادم خلفي مستضاف ذاتيًا، ويعرض مرة واحدة الإصدار الحالي والقناة والتنزيلات والتثبيتات النشطة والنشاط الأخير، ثم ينتهي."
keywords: [native-update monitor, إحصاءات نشر ota, إحصاءات تحديث capacitor cli, خادم native-update مستضاف ذاتيًا]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — قراءة إحصاءات خادم خلفي مستضاف ذاتيًا

**يقرأ `native-update monitor` المسار `/api/stats` من خادم خلفي مستضاف ذاتيًا، ويعرض الإصدار الحالي والقناة وإجمالي التنزيلات وتنزيلات اليوم والتثبيتات النشطة والنشاط الأخير، ثم ينتهي.** وللحصول على أرقام محدّثة يكفي تشغيله مرة أخرى.

يقدّم الخادم الخلفي المستضاف ذاتيًا هذا المسار بالبنية الموضّحة أدناه. ليس لدى الخدمة المستضافة ولا `native-update server start` ولا الخادم الذي يكتبه `backend create` مسار `/api/stats`؛ وفي الخدمة المستضافة تعرض لوحة التحكم هذه الأرقام وتتحدّث تلقائيًا مع تقدّم الإصدارات والمهام.

الأمر للقراءة فقط: طلب HTTP `GET` واحد، ومخرجات في الطرفية، ورمز خروج `0` عند النجاح و`1` عند أي فشل.

## الصيغة

```bash
npx native-update monitor --server <url> [options]
```

## الخيارات

| الخيار | مطلوب | الافتراضي | الوصف |
|---|---|---|---|
| `-s, --server <url>` | **نعم** | — | عنوان الخادم الخلفي الأساسي؛ يضيف الأمر `/api/stats`. |
| `-k, --key <key>` | لا | — | مفتاح API يُرسل في `Authorization: Bearer <key>`، ويلزم إذا كان الخادم يحمي `/api/stats`. |
| `-h, --help` | — | — | يعرض المساعدة ويخرج. |

## أمثلة

### خادم خلفي على الجهاز المحلي

```bash
npx native-update monitor --server http://localhost:3000
```

### خادم إنتاج محمي

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

لا تُرسل الترويسة `Authorization: Bearer …` إلا عند تمرير `--key`.

## ما يُعرض

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

الأرقام والقناة والنشاط هي ما يعيده الخادم الخلفي. ولا يظهر قسم النشاط الأخير إلا إذا كانت القائمة غير فارغة.

## بنية استجابة `/api/stats`

كل الحقول اختيارية: يُعرض الإصدار الغائب `N/A`، والقناة الغائبة `production`، والعدّاد الغائب `0`.

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

## لماذا يقرأ مرة واحدة

حتى الإصدار 5.0.3 كان `monitor` يعيد الاستعلام كل خمس ثوانٍ. المؤقّت يتأخر بمقدار فترته، ويكلّف كل طرفية مفتوحة طوال اليوم؛ لذلك صار الأمر منذ الإصدار 5.0.4 يقرأ مرة واحدة. ولمتابعة أرقام تتغيّر مع كل إصدار، تعيد لوحة التحكم المستضافة القراءة لحظة إعلان الخدمة عن أي تغيير.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `Error: --server URL is required` | لم يُمرَّر `--server`. | تمرير الخيار: `--server https://your-backend.example.com`. |
| `<url> has no /api/stats route.` | أعاد الخادم الخلفي 404. ليس لدى الخدمة المستضافة ولا `server start` ولا الخادم الذي يكتبه `backend create` هذا المسار. | تقديم المسار من الخادم الخلفي، أو استخدام لوحة التحكم المستضافة. |
| `Could not read the statistics: fetch failed` | خطأ في الشبكة أو فشل DNS أو تعذّر الوصول إلى الخادم أو فشل TLS. | التحقق من العنوان، وتجربته بـ `curl` من الجهاز نفسه. |
| `Could not read the statistics: the server answered 401` | يطلب الخادم مفتاحًا و`--key` مفقود أو خاطئ. | تمرير `--key <api-key>`. |
| `Could not read the statistics: the server answered 500` | خطأ في الخادم الخلفي. | مراجعة سجلات الخادم الخلفي. |

## ملاحظات وحدود

- **مسار واحد فقط.** لا تقرأ CLI إلا `/api/stats`؛ ولا يوجد خيار لتغيير المسار.
- **لا تصفية.** للأرقام حسب القناة يجب أن يقبل الخادم الخلفي عامل تصفية مثل `/api/stats?channel=staging`؛ ولا يوجد في CLI خيار `--channel`.
- **الألوان.** يؤدي ضبط `NO_COLOR=1` إلى مخرجات بلا ألوان.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
