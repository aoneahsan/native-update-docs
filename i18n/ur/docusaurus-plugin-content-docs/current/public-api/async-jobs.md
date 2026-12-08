---
sidebar_position: 3
title: "Public API — قطار میں چلنے والی جابز"
description: "اپ لوڈ، job id کے ساتھ 202 لوٹاتا ہے۔ جاب کی lifecycle، بار بار پوچھے بغیر اس کے مکمل ہونے کی خبر پانے کا طریقہ اور processing ناکام ہونے کا نتیجہ۔"
keywords: [native-update async jobs, 202 accepted, job status signal, ci deploy wait, ota build processing]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# قطار میں چلنے والی جابز

بنڈل اپ لوڈ کرنے میں وقت لگتا ہے: سرور اس کا hash بناتا، ایپ کی کلید سے دستخط کرتا اور محفوظ کرتا ہے۔ سست رابطے پر بڑے بنڈل کے لیے HTTP درخواست کھلی رکھنے سے timeout ہو سکتا ہے، اس لیے public API **ہر اپ لوڈ کو قطار میں رکھتی ہے** اور ایک جاب دیتی ہے جس کی پیش رفت کی خبر ملتی رہے۔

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

اس لیے `202` کو کامیاب ریلیز نہ سمجھیں؛ جاب کے نتیجے کا انتظار کریں۔

## پہلے پڑھیں، پھر سنیں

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
  "finished_at": "2026-07-16T09:00:12+00:00",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

| حالت | مطلب | قدم |
|---|---|---|
| `pending` | قطار میں، ابھی شروع نہیں | اگلے سگنل کا انتظار کریں |
| `processing` | دستخط اور storage جاری | اگلے سگنل کا انتظار کریں |
| `completed` | **فعال۔** `result` میں build ہے | رکیں؛ کامیابی |
| `failed` | دوبارہ کوششوں کے بعد ناکام؛ `error` میں وجہ | رکیں؛ build ناکام نشان زد کریں |

`live` بتاتا ہے کہ سروس اس جاب کی ہر تبدیلی کا اعلان کہاں کرتی ہے: آپ کے اکاؤنٹ کا ایک Supabase Realtime Broadcast topic۔ `socket` پر `key` (ایک publishable کلید، جو صرف عوامی سگنل topics کھولتی ہے) کے ساتھ `realtime:<topic>` سے جڑیں، جڑنے کے بعد جاب ایک بار پڑھیں، اور جب بھی `kind: "jobs"` والا `signal` آئے تو اسے دوبارہ پڑھیں۔ پیغام صرف دوبارہ پڑھنے کا اشارہ ہے؛ اصل جواب جاب پڑھنے سے ملتا ہے۔ processing عموماً ایک منٹ سے بہت کم لیتی ہے۔ `completed` یا `failed` پر رکیں؛ دونوں آخری حالتیں ہیں۔

جب ٹوکن اس اکاؤنٹ کا نہ ہو جس نے جاب شروع کی، یا سرور سگنل نہ بھیجتا ہو (Realtime کے بغیر اپنے سرور پر چلنے والا بیک اینڈ)، تو `live` کی قدر `null` ہوتی ہے۔ ایسے میں جاب کو بڑھتے وقفوں پر پڑھیں — 2 سیکنڈ، پھر 4 سیکنڈ، زیادہ سے زیادہ 30 سیکنڈ — اور ایک آخری حد رکھیں، جیسا نیچے والا shell loop کرتا ہے۔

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

`--wait` جاب کے `live` topic سے جڑتا ہے، ہر سگنل پر جاب دوبارہ پڑھتا ہے، اور `completed` پر exit `0` اور `failed` پر `1` دیتا ہے۔ CI مشین socket تک نہ پہنچ سکے تو کمانڈ اسی دس منٹ کی حد کے اندر بڑھتے وقفوں پر پڑھتی ہے۔ `--wait` کے بغیر کمانڈ اپ لوڈ قبول ہوتے ہی بند ہو جاتی ہے اور بعد میں ناکام ہونے والی ریلیز بھی کامیاب build جیسی دکھ سکتی ہے۔

WebSocket کے بغیر سادہ shell میں اپنا کلائنٹ لکھنا ہو تو بڑھتے وقفوں پر پڑھیں اور آخری حد پوری ہونے پر رک جائیں:

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

gap=2; deadline=$(( $(date +%s) + 600 ))
while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
  esac
  [ "$(date +%s)" -ge "$deadline" ] && { echo "timed out"; exit 1; }
  sleep "$gap"; gap=$(( gap * 2 > 30 ? 30 : gap * 2 ))
done
```

آخری حد برقرار رکھیں۔ کبھی ختم نہ ہونے والی جاب pipeline کو لٹکانے کے بجائے ناکام کرے۔

## رسائی

جو ٹوکن اس ایپ کو سنبھال سکتا ہے وہ جاب بھی دیکھ سکتا ہے، چاہے اس نے جاب نہ بنائی ہو۔ ٹوکن گھمانے یا بدلنے سے جاری deploy بے رسائی نہیں ہوتا۔ اپنے ٹوکن کی فہرست سے باہر ایپ کی جاب پر باقی غیر مجاز وسائل کی طرح `404` آتا ہے۔
