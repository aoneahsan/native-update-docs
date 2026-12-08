---
sidebar_position: 8
title: "monitor — اعداد ایک بار پڑھیں"
description: "native-update monitor آپ کے اپنے بیک اینڈ کا /api/stats route پڑھ کر موجودہ ورژن، چینل، ڈاؤن لوڈ، فعال تنصیبات اور حالیہ سرگرمی ایک بار دکھاتا اور بند ہو جاتا ہے۔"
keywords: [native-update monitor, ota deployment stats, capacitor update stats cli, native-update self-hosted backend]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — اپنے بیک اینڈ کے اعداد پڑھیں

**`native-update monitor` آپ کے اپنے سرور پر چلنے والے بیک اینڈ کا `/api/stats` route پڑھتا ہے، موجودہ ورژن، چینل، کل اور آج کے ڈاؤن لوڈ، فعال تنصیبات اور حالیہ سرگرمی دکھاتا ہے، اور بند ہو جاتا ہے۔** تازہ اعداد کے لیے اسے دوبارہ چلائیں۔

یہ route آپ کے بیک اینڈ کو نیچے دی گئی صورت میں دینا ہوتا ہے۔ ہوسٹڈ سروس، `native-update server start` اور `backend create` کے لکھے ہوئے سرور میں `/api/stats` route نہیں ہے؛ ہوسٹڈ سروس میں ڈیش بورڈ یہ اعداد دکھاتا ہے اور builds اور جابز آگے بڑھنے پر خود اپ ڈیٹ ہوتا ہے۔

کمانڈ صرف پڑھتی ہے: ایک HTTP `GET` درخواست، terminal میں output، کامیابی پر exit code `0` اور کسی بھی ناکامی پر `1`۔

## استعمال

```bash
npx native-update monitor --server <url> [options]
```

## Flags

| Flag | لازمی | ابتدائی قدر | وضاحت |
|---|---|---|---|
| `-s, --server <url>` | **ہاں** | — | بیک اینڈ کا بنیادی URL؛ کمانڈ اس میں `/api/stats` جوڑتی ہے۔ |
| `-k, --key <key>` | نہیں | — | API کلید، `Authorization: Bearer <key>` کے طور پر بھیجی جاتی ہے۔ بیک اینڈ `/api/stats` محفوظ رکھتا ہو تو ضروری۔ |
| `-h, --help` | — | — | مدد دکھا کر بند ہو۔ |

## مثالیں

### آپ کی مشین پر چلنے والا بیک اینڈ

```bash
npx native-update monitor --server http://localhost:3000
```

### محفوظ production بیک اینڈ

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`Authorization: Bearer …` header صرف `--key` دینے پر بھیجا جاتا ہے۔

## کیا دکھتا ہے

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

اعداد، چینل اور سرگرمی وہی ہیں جو آپ کا بیک اینڈ لوٹاتا ہے۔ حالیہ سرگرمی والا حصہ تبھی دکھتا ہے جب فہرست خالی نہ ہو۔

## `/api/stats` کے جواب کی صورت

تمام فیلڈز اختیاری ہیں: ورژن نہ ہو تو `N/A`، چینل نہ ہو تو `production` اور گنتی نہ ہو تو `0` دکھتا ہے۔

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

## یہ ایک ہی بار کیوں پڑھتا ہے

ورژن 5.0.3 تک `monitor` ہر پانچ سیکنڈ بعد دوبارہ پوچھتا تھا۔ timer سے خبر اس کے وقفے جتنی دیر سے مل سکتی ہے اور وہ ہر کھلے terminal پر سارا دن بوجھ ڈالتا ہے، اس لیے ورژن 5.0.4 سے کمانڈ ایک ہی بار پڑھتی ہے۔ ریلیز کے ساتھ بدلتے اعداد دیکھنے ہوں تو ہوسٹڈ ڈیش بورڈ کھولیں: سروس جیسے ہی تبدیلی کا اعلان کرتی ہے، وہ دوبارہ پڑھ لیتا ہے۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `Error: --server URL is required` | `--server` نہیں دیا گیا۔ | `--server https://your-backend.example.com` دیں۔ |
| `<url> has no /api/stats route.` | بیک اینڈ نے `404` لوٹایا۔ ہوسٹڈ سروس، `server start` اور `backend create` کے لکھے ہوئے سرور میں یہ route نہیں ہے۔ | اپنے بیک اینڈ سے یہ route دیں، یا ہوسٹڈ ڈیش بورڈ استعمال کریں۔ |
| `Could not read the statistics: fetch failed` | نیٹ ورک کی خرابی، DNS ناکامی، سرور تک رسائی نہیں یا TLS ناکامی۔ | URL چیک کریں؛ اسی مشین سے `curl` چلا کر دیکھیں۔ |
| `Could not read the statistics: the server answered 401` | بیک اینڈ کلید مانگتا ہے اور `--key` غائب یا غلط ہے۔ | `--key <api-key>` دیں۔ |
| `Could not read the statistics: the server answered 500` | بیک اینڈ کی خرابی۔ | بیک اینڈ کے logs دیکھیں۔ |

## نوٹس اور حدود

- **صرف ایک route۔** CLI صرف `/api/stats` پڑھتا ہے؛ path بدلنے کا کوئی flag نہیں۔
- **Filtering نہیں۔** چینل کے حساب سے اعداد کے لیے آپ کے بیک اینڈ کو `/api/stats?channel=staging` جیسا filter قبول کرنا ہوگا؛ CLI میں `--channel` flag نہیں ہے۔
- **رنگ۔** بغیر رنگ کے output کے لیے `NO_COLOR=1` دیں۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
