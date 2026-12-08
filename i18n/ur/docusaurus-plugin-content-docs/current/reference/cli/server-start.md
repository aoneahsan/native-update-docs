---
sidebar_position: 7
title: "server start — مقامی dev اپ ڈیٹ سرور"
description: "native-update server start، بنڈل کی metadata اور فائلیں دیکھنے کے لیے مقامی Express سرور چلاتا ہے۔ یہ v5 ڈیوائس کی update-check API نافذ نہیں کرتا۔"
keywords: [native-update server start, local ota dev server, capacitor update test server, native-update express dev]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — مقامی dev اپ ڈیٹ سرور

**`native-update server start`، بنے ہوئے بنڈلز اور ان کی metadata دیکھنے کے لیے چھوٹا Express سرور چلاتا ہے۔** اس کے `/api/latest` اور `/bundles/<filename>`، CLI میں معائنہ کرنے کے endpoints ہیں۔ v5 SDK، `/v1/updates/check` کال کرتا، ایپ API کلید مانگتا اور native ڈاؤن لوڈ کے لیے HTTPS لازم کرتا ہے۔ اس لیے اس سرور کو ڈیوائس کے update flow میں `serverUrl` کے طور پر استعمال نہیں کیا جا سکتا۔

یہ **development tool** ہے۔ اس میں auth، rate limit، مستقل database یا مرحلہ وار ترسیل نہیں۔ مقامی معائنے کے علاوہ کسی استعمال کے لیے ہوسٹڈ سروس یا حقیقی production سرور لیں۔

## استعمال

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## Flags

| Flag | ابتدائی قدر | وضاحت |
|---|---|---|
| `-p, --port <port>` | `3000` | سننے والا port؛ دوسری سروس سے نہ ٹکرائے۔ |
| `-d, --dir <dir>` | `./update-bundles` | بنڈل ZIP اور JSON metadata کی ڈائریکٹری؛ `bundle create` کی پہلے سے مقرر output۔ |
| `--cors` | `true` | کھلا CORS (`Access-Control-Allow-Origin: *`)؛ پہلے سے فعال ہے، `--no-cors` سے بند کریں۔ |
| `-h, --help` | — | مدد دکھا کر بند ہو۔ |

## مثالیں

### پہلے سے مقرر port 3000 اور `./update-bundles`

```bash
npx native-update server start
```

یہ output نظر آئے گا:

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### الگ port اور بنڈل ڈائریکٹری

```bash
npx native-update server start --port 8765 --dir ./releases
```

### مقامی بنڈل کا معائنہ

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## Endpoints

| طریقہ | راستہ | وضاحت |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | چینل کے تازہ ترین بنڈل کی metadata دیتا ہے؛ چینل پہلے سے `production` ہے۔ اسی میزبان کے `/bundles/<filename>` کا `downloadUrl` بھی شامل کرتا ہے۔ چینل پر بنڈل نہ ہو تو **404**۔ |
| `GET` | `/api/bundles` | `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`، یعنی ڈائریکٹری کی `.zip` فائلوں کی فہرست۔ |
| `GET` | `/bundles/<filename>` | خام بنڈل ZIP ڈاؤن لوڈ کے لیے دیتا ہے؛ `express.static`، بغیر دستخط کی جانچ یا auth کے۔ |
| `GET` | `/health` | `{ "status": "ok", "server": "native-update-dev" }` لوٹاتا ہے۔ |

### `/api/latest` کے جواب کی صورت

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

یہ ساخت `bundle create` کی JSON metadata فائل سے ملتی ہے۔ `downloadUrl` درخواست کے وقت شامل ہوتا ہے۔

## ڈیوائس اپ ڈیٹ کی جانچ

ہوسٹڈ سروس یا ایسا خود میزبان سرور استعمال کریں جو [v5 API معاہدہ](/backend/api-contract) نافذ کرے، HTTPS دے اور دستخط شدہ بنڈل metadata فراہم کرے۔ یہ مقامی معائنہ سرور وہ معاہدہ پورا نہیں کرتا۔ موبائل ڈیوائس اپنے `localhost` پتے سے آپ کی مشین تک بھی نہیں پہنچ سکتی۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | Port 3000 مصروف ہے۔ | `--port <free port>` دیں یا متصادم سروس روکیں۔ |
| `Error: ENOENT, no such file or directory '<dir>'` (پہلی درخواست پر) | `--dir` موجود نہیں۔ | پہلے `bundle create` چلائیں یا اصل output ڈائریکٹری دیں۔ |
| `404 {"error":"No bundles found"}` (کلائنٹ پر) | `--dir` کی کسی JSON metadata میں مطلوبہ چینل نہیں۔ | `--channel <channel>` سے اسی چینل کا بنڈل بنائیں۔ |

## Dev سرور کیا نہیں کرتا

- **دستخط کی تصدیق نہیں۔** ڈائریکٹری کی کوئی بھی ZIP دے دیتا ہے؛ ڈیوائس اپ ڈیٹ کے لیے ضروری دستخط شدہ v5 check response نہیں بناتا۔
- **Auth نہیں۔** آپ کے نیٹ ورک پر کوئی بھی `http://<your-ip>:3000` کھول سکتا ہے۔ معتبر مقامی نیٹ ورک سے باہر اسے ظاہر نہ کریں۔
- **Rate limit نہیں۔** درخواستوں کی بھرمار سے آسانی سے متاثر ہو سکتا ہے۔
- **مرحلہ وار ترسیل نہیں۔** ہمیشہ چینل کا تازہ ترین بنڈل دیتا ہے۔ مرحلہ وار ترسیل کے لیے ہوسٹڈ سروس استعمال کریں۔
- **Analytics نہیں۔** ڈاؤن لوڈ کی تعداد چاہیے تو حقیقی بیک اینڈ پر [`monitor`](./monitor.md) چلائیں۔
- **HTTPS نہیں۔** صرف HTTP ہے۔ محض TLS proxy لگانے سے غائب v5 update-check endpoint نہیں ملے گا۔
- **Disk کی فائلوں کے علاوہ مستقل storage نہیں۔** دوبارہ شروع کرنے سے کچھ نہیں مٹتا؛ بنڈل ڈائریکٹری حذف کرنے سے سب مٹتا ہے۔

## سرور روکنا

`Ctrl+C` سے سرور رک جاتا ہے۔ CLI اس کمانڈ کے لیے کوئی signal handler نہیں لگاتا، اس لیے Node کا طے شدہ رویہ process ختم کر دیتا ہے اور port خالی ہو جاتا ہے۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
