---
sidebar_position: 3
title: Public API — कतार वाले जॉब
description: अपलोड 202 और जॉब ID लौटाता है। जॉब का जीवनचक्र, स्थिति पूछना और प्रसंस्करण विफल होने पर क्या होता है, समझें।
keywords: [native-update async jobs, 202 accepted, poll job status, ci deploy wait, ota build processing]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# कतार वाले जॉब

बंडल अपलोड में समय लगता है: सर्वर हैश निकालता है, ऐप की कुंजी से हस्ताक्षर करता है और डेटा रखता है। धीमे नेटवर्क पर बड़े बंडल के लिए HTTP अनुरोध खुला रखने से समय समाप्त हो सकता है। इसलिए सार्वजनिक API **हर अपलोड कतार में डालता है** और स्थिति पूछने के लिए जॉब देता है।

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 का अर्थ स्वीकार हुआ, लाइव नहीं

यह सबसे महत्वपूर्ण बात है। 202 बताता है कि सर्वर ने बंडल ले लिया। बिल्ड तुरंत `processing` स्थिति में बनता है और **डिवाइसों को नहीं दिखता**—अपडेट जाँच केवल `active` बिल्ड देती है। जॉब `completed` बताए तब रिलीज़ लाइव होती है।

इसलिए 202 को सफल रिलीज़ न मानें। जॉब की स्थिति पूछें।

## स्थिति पूछें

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

| स्थिति | अर्थ | क्या करें |
|---|---|---|
| `pending` | कतार में, अभी शुरू नहीं | स्थिति पूछते रहें |
| `processing` | हस्ताक्षर और स्टोरेज का काम जारी | स्थिति पूछते रहें |
| `completed` | **लाइव।** `result` में बिल्ड है | रुकें — सफलता |
| `failed` | फिर प्रयासों के बाद विफल; कारण `error` में है | रुकें — बिल्ड विफल करें |

लगभग हर 5 सेकंड में स्थिति पूछें। प्रसंस्करण सामान्यतः एक मिनट से कम में पूरा होता है; वर्कर हर मिनट जॉब उठाता है, इसलिए समस्या मानने से पहले थोड़ा समय दें। `completed` या `failed` पर रुकें—ये अंतिम स्थितियाँ हैं।

## विफल होने पर

विफल जॉब **3 बार** अंतराल बढ़ाकर फिर प्रयास करता है (60 सेकंड, फिर 300 सेकंड), ताकि स्टोरेज की छोटी रुकावट निकल जाए। सभी प्रयास विफल हों तो:

- जॉब `failed` होता है और `error` कारण बताता है;
- बिल्ड `failed` चिह्नित होता है और **कभी सक्रिय नहीं होता**, इसलिए खराब रिलीज़ डिवाइस तक नहीं पहुँचती;
- ऐप मालिक को ईमेल मिलता है।

कारण ठीक करें और उसी संस्करण से फिर अपलोड करें। विफल बिल्ड संस्करण पर रोक नहीं लगाता।

## CI में

`--wait` लगाएँ और निकास कोड जाँचें:

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` जॉब पूरा होने तक स्थिति पूछता है; `completed` पर कोड 0 और `failed` पर 1 देता है। इसे न लगाएँ तो अपलोड स्वीकार होते ही कमांड समाप्त हो जाती है और विफल रिलीज़ भी सफल बिल्ड जैसी दिख सकती है।

अपना क्लाइंट लिख रहे हैं तो यही प्रक्रिया रखें:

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

लूप के लिए समय सीमा तय करें। कभी समाप्त न होने वाला जॉब पाइपलाइन विफल करे, उसे अनंत समय तक न रोके।

## कौन देख सकता है

जॉब उस ऐप को सँभाल सकने वाले हर टोकन को दिखता है, केवल उसे बनाने वाले को नहीं। टोकन बदलने से चल रहा डिप्लॉय बीच में नहीं छूटता। टोकन की ऐप सूची से बाहर के जॉब पर अन्य सीमित संसाधनों की तरह 404 मिलता है।
