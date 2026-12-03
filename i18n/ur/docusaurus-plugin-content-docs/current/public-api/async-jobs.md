---
sidebar_position: 3
title: "Public API — قطار میں چلنے والی جابز"
description: "اپ لوڈ، job id کے ساتھ 202 لوٹاتا ہے۔ جاب کی lifecycle، اس کی حالت معلوم کرنے کا طریقہ اور processing ناکام ہونے کا نتیجہ۔"
keywords: [native-update async jobs, 202 accepted, poll job status, ci deploy wait, ota build processing]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# قطار میں چلنے والی جابز

بنڈل اپ لوڈ کرنے میں وقت لگتا ہے: سرور اس کا hash بناتا، ایپ کی کلید سے دستخط کرتا اور محفوظ کرتا ہے۔ سست رابطے پر بڑے بنڈل کے لیے HTTP درخواست کھلی رکھنے سے timeout ہو سکتا ہے، اس لیے public API **ہر اپ لوڈ کو قطار میں رکھتی ہے** اور اس کی جاب دیتی ہے جس کی حالت معلوم کی جا سکے۔

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 کا مطلب قبول ہوا، live نہیں

یہ فرق اہم ہے۔ `202` بتاتا ہے کہ سرور نے بنڈل لے لیا۔ build فوراً `processing` حالت میں موجود ہوتی ہے، مگر **ڈیوائسز کو دکھائی نہیں دیتی**؛ اپ ڈیٹ چیک صرف `active` builds دیتی ہے۔ جاب `completed` بتائے تب ریلیز فعال ہوتی ہے۔

اس لیے `202` کو کامیاب ریلیز نہ سمجھیں؛ جاب کا نتیجہ دیکھیں۔

## جاب کی حالت دیکھیں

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

| حالت | مطلب | قدم |
|---|---|---|
| `pending` | قطار میں، ابھی شروع نہیں | نتیجہ چیک کرتے رہیں |
| `processing` | دستخط اور storage جاری | نتیجہ چیک کرتے رہیں |
| `completed` | **فعال۔** `result` میں build ہے | رکیں؛ کامیابی |
| `failed` | دوبارہ کوششوں کے بعد ناکام؛ `error` میں وجہ | رکیں؛ build ناکام نشان زد کریں |

تقریباً ہر 5 سیکنڈ بعد حالت دیکھیں۔ processing عموماً ایک منٹ سے بہت کم لیتی ہے؛ worker ہر منٹ جاب اٹھاتا ہے، اس لیے پریشانی سمجھنے سے پہلے کچھ اضافی وقت دیں۔ `completed` یا `failed` پر رکیں؛ دونوں آخری حالتیں ہیں۔

## ناکامی کی صورت میں

ناکام جاب وقفے کے ساتھ **3 بار** کوشش کرتی ہے (پہلے 60s، پھر 300s)، تاکہ عارضی storage خرابی گزر جائے۔ تمام کوششیں ناکام ہوں تو:

- جاب `failed` ہوتی ہے اور `error` وجہ بتاتا ہے؛
- build بھی `failed` ہوتی ہے، **کبھی فعال نہیں**، اس لیے خراب ریلیز ڈیوائس تک نہیں پہنچتی؛
- ایپ کے مالک کو ای میل ملتی ہے۔

وجہ درست کرکے اسی ورژن سے دوبارہ اپ لوڈ کریں؛ ناکام build ورژن کو روکے نہیں رکھتی۔

## CI میں

`--wait` دیں اور exit code کو نتیجہ بتانے دیں:

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` جاب مکمل ہونے تک دیکھتا ہے؛ `completed` پر exit `0` اور `failed` پر `1`۔ اس کے بغیر کمانڈ اپ لوڈ قبول ہوتے ہی بند ہوتی ہے اور بعد میں ناکام ریلیز بھی کامیاب build جیسی دکھ سکتی ہے۔

اپنا طریقہ لکھ رہے ہوں تو یہی صورت اپنائیں:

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

Loop کے لیے timeout رکھیں۔ کبھی ختم نہ ہونے والی جاب pipeline کو لٹکانے کے بجائے ناکام کرے۔

## رسائی

جو ٹوکن اس ایپ کو سنبھال سکتا ہے وہ جاب بھی دیکھ سکتا ہے، چاہے اس نے جاب نہ بنائی ہو۔ ٹوکن گھمانے یا بدلنے سے جاری deploy بے رسائی نہیں ہوتا۔ اپنے ٹوکن کی فہرست سے باہر ایپ کی جاب پر باقی غیر مجاز وسائل کی طرح `404` آتا ہے۔
