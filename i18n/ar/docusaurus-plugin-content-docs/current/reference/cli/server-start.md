---
sidebar_position: 7
title: server start — تشغيل خادم تطوير محلي
description: يشغّل native-update server start خادم Express محليًا لفحص الحزم وبياناتها، ولا يطبق عقد فحص التحديث في SDK v5.
keywords: [native-update server start, local ota dev server, capacitor update test server, native-update express dev]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — تشغيل خادم تحديث محلي للتطوير

**يشغّل `native-update server start` خادم Express صغيرًا لفحص الحزم المنشأة وبياناتها.** نقطتا `/api/latest` و`/bundles/<filename>` مخصصتان للفحص عبر CLI. يستدعي SDK v5 المسار `/v1/updates/check`، ويتطلب مفتاح API للتطبيق واتصال HTTPS للتنزيل الأصلي؛ لذا لا يصلح هذا الخادم قيمة `serverUrl` لتحديث الأجهزة.

هذه **أداة تطوير** بلا مصادقة أو تحديد معدل أو تخزين دائم أو منطق إطلاق تدريجي. استخدم الخدمة المستضافة أو خادمًا إنتاجيًا حقيقيًا خارج الفحص المحلي.

## الصيغة

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## الخيارات

| الخيار | الافتراضي | الوصف |
|---|---|---|
| `-p, --port <port>` | `3000` | منفذ الاستماع؛ تأكد من عدم تعارضه مع خدمة أخرى. |
| `-d, --dir <dir>` | `./update-bundles` | مجلد ZIP وملفات JSON الناتجة عنها؛ وهو مجلد إخراج `bundle create` الافتراضي. |
| `--cors` | `true` | يفعّل CORS المفتوح (`Access-Control-Allow-Origin: *`) افتراضيًا؛ استخدم `--no-cors` لتعطيله. |
| `-h, --help` | — | يعرض المساعدة ويخرج. |

## أمثلة

### الإعداد الافتراضي: المنفذ 3000 و`./update-bundles`

```bash
npx native-update server start
```

سترى:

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

### منفذ ومجلد حزم مخصصان

```bash
npx native-update server start --port 8765 --dir ./releases
```

### فحص الحزم محليًا

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## المسارات

| الطريقة | المسار | الوصف |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | يعيد بيانات أحدث حزمة للقناة المطلوبة. القيمة الافتراضية لـ`channel` هي `production`. يضيف `downloadUrl` يشير إلى `/bundles/<filename>` على المضيف نفسه. يعيد **404** عند غياب حزمة للقناة. |
| `GET` | `/api/bundles` | يعيد `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`، وهي قائمة ملفات `.zip` في المجلد. |
| `GET` | `/bundles/<filename>` | يقدّم بايتات ZIP للتنزيل عبر `express.static` بلا مصادقة أو فحص توقيع. |
| `GET` | `/health` | يعيد `{ "status": "ok", "server": "native-update-dev" }`. |

### شكل استجابة `/api/latest`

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

تطابق البنية ملفات JSON التي ينشئها `bundle create`، ويُضاف `downloadUrl` عند الطلب.

## اختبار التحديث على الجهاز

استخدم الخدمة المستضافة أو خادمًا خاصًا يطبق [عقد API v5](/backend/api-contract)، ويقدم HTTPS وبيانات حزم موقعة. خادم الفحص المحلي لا يفي بالعقد. كما لا يستطيع الهاتف الوصول إلى جهازك عبر عنوان `localhost` الخاص به.

## أخطاء شائعة

| الخطأ | السبب | الحل |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | المنفذ 3000 مستخدم. | مرّر منفذًا متاحًا عبر `--port` أو أوقف الخدمة المتعارضة. |
| `Error: ENOENT, no such file or directory '<dir>'` عند أول طلب | مجلد `--dir` غير موجود. | شغّل `bundle create` أولًا أو حدّد مجلد الحزم الصحيح. |
| `404 {"error":"No bundles found"}` | لا يوجد JSON للقناة المطلوبة داخل `--dir`. | أنشئ حزمة بـ`--channel <channel>` مطابق لقناة SDK. |

## ما لا يفعله خادم التطوير

- **لا يتحقق من التوقيعات.** يقدم أي ZIP في المجلد، ولا يقدّم استجابة فحص v5 الموقعة اللازمة للجهاز.
- **بلا مصادقة.** يستطيع أي جهاز في شبكتك الوصول إلى `http://<your-ip>:3000`؛ لا تعرضه خارج شبكة محلية موثوقة.
- **بلا تحديد معدل.** يمكن إغراقه بالطلبات بسهولة.
- **بلا إطلاق تدريجي.** يقدم دائمًا أحدث حزمة للقناة؛ استخدم الخدمة المستضافة للإطلاق المرحلي.
- **بلا تحليلات.** استخدم [`monitor`](./monitor.md) مع خادم فعلي لإحصاءات التنزيل.
- **بلا HTTPS.** إضافة وكيل TLS وحده لا توفر مسار فحص v5 المفقود.
- **لا يحفظ شيئًا خارج الملفات.** إعادة التشغيل لا تحذف الملفات؛ حذف مجلد الحزم يزيلها كلها.

## إيقاف الخادم

يوقف `Ctrl+C` الخادم. لا يثبّت CLI أي معالج إشارات لهذا الأمر، فينهي سلوك Node الافتراضي العملية ويحرّر المنفذ.

## الجهة المشرفة

يحافظ [فريق Native Update](/about) على `native-update` وهذه الصفحة.
