---
sidebar_position: 8
title: monitor — متابعة إحصاءات النشر
description: يستعلم native-update monitor المسار /api/stats كل 5 ثوانٍ ويعرض الإصدار والقناة والتنزيلات والنشاط في الطرفية.
keywords: [native-update monitor, ota deployment dashboard, capacitor update stats cli, native-update terminal dashboard]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — متابعة إحصاءات النشر في الطرفية

**يستعلم `native-update monitor` مسار `/api/stats` في خادمك كل 5 ثوانٍ، ويعرض لوحة صغيرة للإصدار الحالي والقناة وإجمالي التنزيلات وتنزيلات اليوم والتثبيتات النشطة والنشاط الأخير.** يفيد في متابعة إطلاق التحديث دون فتح متصفح.

الأمر للقراءة فقط؛ يجري طلبات HTTP `GET` ويطبع النتائج ثم يغلق نظيفًا عند `Ctrl+C`.

## الصيغة

```bash
npx native-update monitor --server <url> [options]
```

## الخيارات

| الخيار | مطلوب | الافتراضي | الوصف |
|---|---|---|---|
| `-s, --server <url>` | **نعم** | — | عنوان الخادم الأساسي؛ يضيف الأمر `/api/stats` ويستعلم كل 5 ثوانٍ. |
| `-k, --key <key>` | لا | — | مفتاح API يُرسل في `Authorization: Bearer <key>` إذا كان المسار محميًا. |
| `-h, --help` | — | — | يعرض المساعدة ويخرج. |

## أمثلة

### مراقبة خادم تطوير محلي

```bash
npx native-update monitor --server http://localhost:3000
```

ملاحظة: لا يطبّق خادم `native-update server start` المحلي مسار `/api/stats`. صُمم `monitor` لخوادم فعلية تُظهر هذا المسار.

### مراقبة خادم إنتاج مع المصادقة

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

لا يُرسل ترويس `Authorization: Bearer …` إلا إذا مرّرت `--key`.

## شكل اللوحة

تُمسح الطرفية عند كل استجابة ناجحة ويظهر شيء مثل:

```
📊 Update Monitor - 14:35:22
──────────────────────────────────────────────────

Current Version:
  Latest: 1.4.0
  Channel: production

Download Statistics:
  Total Downloads: 12,847
  Downloads Today: 1,203
  Active Installs: 9,512

Recent Activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)

Press Ctrl+C to stop
⠋ Updating...
```

الأرقام والقناة والنشاط هي القيم التي يعيدها خادمك من `/api/stats`.

## بنية استجابة `/api/stats`

يتساهل CLI في الحقول؛ كلها اختيارية، وتظهر القيم المفقودة `N/A` أو`0`. أعد JSON بالشكل التالي:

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

ينبغي أن يطبّق خادم الإنتاج الذي يدعم عقد التحديث هذا المسار أيضًا.

## الاستعلام المتكرر وإعادة المحاولة

- **الفاصل:** 5 ثوانٍ (5000 مللي ثانية)، ولا يمكن تغييره حاليًا.
- **الاستعلام الأول فوري:** تظهر اللوحة خلال نحو ثانية مع خادم سليم.
- **تحمّل الفشل:** خمس محاولات متتالية قبل التوقف. تظهر رسالة `Failed to fetch stats (N/5): <reason>` عند الفشل.
- **التوقف:** بعد خمس مرات متتالية، يطبع CLI `Giving up after 5 consecutive failures.` ويخرج بالرمز `1`. تمحو أي استجابة ناجحة عداد الفشل.
- **الإشارات:** يتعامل مع `SIGINT` و`SIGTERM`، ويوقف مؤشر الانتظار والفاصل ثم يخرج بالرمز `0`.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `Error: --server URL is required` | لم تمرّر `--server`. | أضف `--server https://your-backend.example.com`. |
| `Failed to fetch stats (N/5): fetch failed` | خطأ شبكة أو DNS أو TLS أو تعذّر الوصول إلى الخادم. | تحقق من العنوان واختبره بـ`curl` من الجهاز نفسه. |
| `Failed to fetch stats (N/5): Server returned 401` | المسار محمي و`--key` مفقود أو غير صالح. | مرّر مفتاحًا صالحًا وافحص صيغة المفتاح في خادمك. |
| `Failed to fetch stats (N/5): Server returned 404` | لا يقدّم الخادم `/api/stats`. | طبّق المسار أو لا تستخدم `monitor` مع هذا الخادم. |
| `Failed to fetch stats (N/5): Server returned 500` | خطأ في الخادم. | افحص سجلاته. |
| `Giving up after 5 consecutive failures.` | خمس محاولات فاشلة دون نجاح. | أصلح السبب ثم أعد تشغيل `monitor`. |

## ملاحظات وحدود

- **استعلام متكرر، لا بث.** تُجلب البيانات كل 5 ثوانٍ دون اشتراك في webhooks أو SSE، وقد تتأخر الإحصاءات 5 ثوانٍ.
- **مسار واحد.** يجلب CLI `/api/stats` فقط، ولا يوجد خيار لتغييره.
- **بلا ترشيح.** إحصاءات قناة محددة تتطلب ترشيحًا في الخادم مثل `/api/stats?channel=staging`، مع تشغيل أكثر من نسخة من `monitor` أو تعديل الخادم. يمكن اقتراح خيار `--channel` للمشروع.
- **بلا وضع خاص لعمى الألوان.** تستخدم اللوحة `chalk` بألوانه الافتراضية. اضبط `NO_COLOR=1` لإزالة الألوان.
- **بلا وضع دون واجهة.** تستخدم اللوحة `console.clear()` بين الدورات؛ تصلح للطرفية التفاعلية أكثر من تجميع السجلات. لجلب البيانات آليًا، استخدم `curl` على `/api/stats`.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
