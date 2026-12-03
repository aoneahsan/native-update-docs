---
sidebar_position: 8
title: "monitor — جاری تعیناتی کے اعداد دیکھیں"
description: "native-update monitor، بیک اینڈ کا /api/stats ہر 5 سیکنڈ چیک کرتا اور terminal میں موجودہ ورژن، چینل، ڈاؤن لوڈ تعداد اور حالیہ سرگرمی دکھاتا ہے۔ مرحلہ وار ترسیل کی نگرانی کے لیے۔"
keywords: [native-update monitor, ota deployment dashboard, capacitor update stats cli, native-update terminal dashboard]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — terminal میں تعیناتی کے اعداد

**`native-update monitor`، آپ کے بیک اینڈ کا `/api/stats` endpoint ہر 5 سیکنڈ چیک کرتا اور terminal dashboard میں موجودہ ورژن، چینل، کل اور آج کے ڈاؤن لوڈ، فعال تنصیبات اور حالیہ سرگرمی دکھاتا ہے۔** اس سے براؤزر کھولے بغیر جاری ترسیل پر نظر رکھی جا سکتی ہے۔

کمانڈ صرف پڑھتی ہے، کچھ نہیں بدلتی: HTTP `GET` درخواستیں، terminal output، اور `Ctrl+C` پر درست اختتام۔

## استعمال

```bash
npx native-update monitor --server <url> [options]
```

## Flags

| Flag | لازمی | ابتدائی قدر | وضاحت |
|---|---|---|---|
| `-s, --server <url>` | **ہاں** | — | بیک اینڈ کا بنیادی URL؛ کمانڈ `/api/stats` جوڑ کر ہر 5 سیکنڈ چیک کرتی ہے۔ |
| `-k, --key <key>` | نہیں | — | API کلید، `Authorization: Bearer <key>` کے طور پر۔ بیک اینڈ `/api/stats` محفوظ رکھتا ہو تو ضروری۔ |
| `-h, --help` | — | — | مدد دکھا کر بند ہو۔ |

## مثالیں

### مقامی dev سرور کی نگرانی

```bash
npx native-update monitor --server http://localhost:3000
```

(نوٹ: `native-update server start` والا dev سرور `/api/stats` نہیں دیتا؛ `monitor` حقیقی بیک اینڈ کے لیے ہے۔ production بیک اینڈ یہ endpoint دے سکتا ہے۔)

### Auth کے ساتھ production بیک اینڈ

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`Authorization: Bearer …` header صرف `--key` دینے پر جاتا ہے۔

## Dashboard کی صورت

ہر کامیاب چیک پر terminal صاف ہو کر اس جیسا output دکھاتا ہے:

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

اعداد، چینل اور سرگرمی آپ کے بیک اینڈ کے `/api/stats` جواب سے آتے ہیں۔

## `/api/stats` کے جواب کی صورت

CLI تمام فیلڈز اختیاری سمجھتا ہے۔ نہ ہوں تو `N/A` یا `0` دکھتا ہے۔ اس طرح کا JSON دیں:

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

اپ ڈیٹ معاہدہ نافذ کرنے والا production بیک اینڈ یہ endpoint بھی دے سکتا ہے۔

## بار بار جانچ، کوشش اور ناکامی

- **چیک کا وقفہ:** 5 سیکنڈ (5000 ms)، فی الحال تبدیل نہیں ہو سکتا۔
- **پہلا چیک فوراً:** صحت مند سرور پر dashboard تقریباً ایک سیکنڈ میں دکھتا ہے۔
- **خرابی برداشت:** مسلسل 5 ناکامیوں کے بعد کمانڈ رکتی ہے۔ خرابی `Failed to fetch stats (N/5): <reason>` کی صورت میں دکھتی ہے۔
- **اختتام:** مسلسل 5 ناکامیوں پر `Giving up after 5 consecutive failures.` لکھ کر exit `1`۔ درمیان میں کوئی کامیاب جواب ملے تو گنتی دوبارہ شروع ہوتی ہے۔
- **Signal handling:** `SIGINT` (`Ctrl+C`) اور `SIGTERM` پر spinner اور interval درست بند کرکے exit `0`۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `Error: --server URL is required` | `--server` نہیں دیا۔ | `--server https://your-backend.example.com` دیں۔ |
| `Failed to fetch stats (N/5): fetch failed` | نیٹ ورک، DNS، سرور یا TLS handshake ناکام۔ | URL اور رسائی چیک کریں؛ اسی مشین سے اسی URL پر `curl` کریں۔ |
| `Failed to fetch stats (N/5): Server returned 401` | Auth ضروری ہے، `--key` غائب یا غلط۔ | `--key <api-key>` دیں؛ بیک اینڈ کی کلید کی صورت چیک کریں۔ |
| `Failed to fetch stats (N/5): Server returned 404` | بیک اینڈ `/api/stats` نہیں دیتا۔ | endpoint بنائیں یا اس بیک اینڈ کے لیے `monitor` نہ چلائیں۔ |
| `Failed to fetch stats (N/5): Server returned 500` | بیک اینڈ کی خرابی۔ | بیک اینڈ logs دیکھیں۔ |
| `Giving up after 5 consecutive failures.` | مسلسل 5 ناکامیاں۔ | اصل مسئلہ درست کرکے `monitor` دوبارہ چلائیں۔ |

## نوٹس اور حدود

- **Polling، streaming نہیں۔** CLI ہر 5 سیکنڈ چیک کرتا ہے، webhooks یا SSE سے subscribe نہیں ہوتا؛ اعداد زیادہ سے زیادہ 5 سیکنڈ پرانے ہیں۔
- **ایک endpoint۔** صرف `/api/stats` لیتا ہے؛ path بدلنے کا flag نہیں۔
- **Filtering نہیں۔** مخصوص چینل کے اعداد چاہییں تو بیک اینڈ filter دے، مثلاً `/api/stats?channel=staging`؛ پھر دو `monitor` instances چلانے یا بیک اینڈ بدلنے کی ضرورت ہوگی۔ `--channel` flag کا patch بھیجنا چاہیں تو اسے قبول کیا جا سکتا ہے۔
- **رنگوں کا متبادل نہیں۔** dashboard، `chalk` کے معمول کے رنگ لیتا ہے۔ تمام رنگ ہٹانے کے لیے `NO_COLOR=1` دیں۔
- **Headless mode نہیں۔** ہر چیک پر `console.clear()`؛ interactive terminal کے لیے درست، logs جمع کرنے کے لیے کم مناسب۔ logs کے لیے cron پر `curl` سے `/api/stats` لیں۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
