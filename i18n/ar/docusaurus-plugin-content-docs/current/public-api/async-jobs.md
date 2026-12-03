---
sidebar_position: 3
title: واجهة API العامة — المهام في قائمة الانتظار
description: تعيد عمليات الرفع 202 مع معرّف مهمة. تعرّف إلى دورة حياة المهمة وكيفية متابعة حالتها وما يحدث عند فشل المعالجة.
keywords: [مهام native-update غير المتزامنة, 202 accepted, متابعة حالة المهمة, ci deploy wait, معالجة حزمة ota]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# المهام في قائمة الانتظار

يستغرق رفع الحزمة وقتًا: يحسب الخادم بصمتها ويوقّعها بمفتاح تطبيقك ويحفظها. وقد تنتهي مهلة طلب HTTP إذا بقي مفتوحًا لحزمة كبيرة عبر اتصال بطيء؛ لذلك تضع واجهة API العامة **كل عملية رفع في قائمة الانتظار** وتعيد مهمة يمكنك متابعة حالتها.

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 تعني قبول الطلب، لا نشر الإصدار

هذه هي النقطة الأهم. تعني 202 أن الخادم استلم الحزمة. يوجد سجل الإصدار فورًا بحالة `processing`، لكن **الأجهزة لا تراه**؛ فلا تعرض فحوص التحديث إلا الإصدارات ذات الحالة `active`. يصبح الإصدار متاحًا عندما تبلغ المهمة `completed`.

لذلك لا تعدّ 202 إصدارًا ناجحًا؛ تابع المهمة.

## متابعة المهمة

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production",
              "status": "active", "checksum": "e3b0c442…", "file_size": 2438012 },
  "error": null,
  "queued_at": "2026-07-16T09:00:00+00:00",
  "started_at": "2026-07-16T09:00:03+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

| الحالة | معناها | الإجراء |
|---|---|---|
| `pending` | في الانتظار، لم تبدأ | واصل المتابعة |
| `processing` | جارٍ التوقيع والحفظ | واصل المتابعة |
| `completed` | **منشور.** يحتوي `result` على الإصدار | توقّف؛ نجحت العملية |
| `failed` | فشلت بعد إعادة المحاولة؛ يذكر `error` السبب | توقّف؛ أفشل البناء |

افحص الحالة كل 5 ثوانٍ تقريبًا. تنتهي المعالجة عادة في أقل من دقيقة، لكن العامل يستلم المهام كل دقيقة؛ اترك هامشًا قبل اعتبار التأخير عطلًا. توقّف عند `completed` أو `failed`؛ فهما حالتان نهائيتان.

## عند الفشل

تعيد المهمة المحاولة **3 مرات** مع فاصل متزايد (60 ثانية ثم 300 ثانية) لتجاوز أعطال التخزين القصيرة. إذا فشلت كل المحاولات:

- تصبح المهمة `failed`، ويشرح `error` السبب؛
- يُوسم الإصدار `failed` و**لا يصبح نشطًا**، فلا يصل إصدار معطوب إلى الأجهزة؛
- يتلقى مالك التطبيق رسالة بريد إلكتروني.

أصلح السبب ثم ارفع الحزمة مجددًا بالإصدار نفسه؛ فالإصدار الفاشل لا يحجز رقم النسخة.

## في نظام التكامل المستمر

استخدم `--wait` واعتمد على رمز الخروج:

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

يتابع `--wait` المهمة حتى تنتهي، ثم يخرج بالرمز 0 عند `completed` وبالرمز 1 عند `failed`. بدونه ينتهي الأمر بمجرد قبول الرفع، وقد يبدو الإصدار الفاشل بناءً ناجحًا.

إذا كتبت المتابعة بنفسك، فحافظ على الخطوات نفسها:

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
    *)         sleep 5 ;;
  esac
done
```

ضع مهلة نهائية للحلقة. المهمة التي لا تنتهي ينبغي أن تفشل خط التنفيذ، لا أن تعلّقه.

## نطاق الرؤية

تظهر المهمة لأي رمز يدير تطبيقها، لا للرمز الذي أنشأها وحده. لذلك لا يقطع تدوير الرمز أو استبداله متابعة نشر جارٍ. أما المهمة التابعة لتطبيق خارج قائمة الرمز فتُعيد 404، مثل أي مورد خارج نطاقه.
