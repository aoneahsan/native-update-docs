---
sidebar_position: 3
title: "Node اور Express حوالہ بیک اینڈ"
description: "مختصر Express مثال کا v5 check endpoint اور production میں استعمال سے پہلے درکار تبدیلیاں سمجھیں۔"
keywords: [native-update Express, OTA backend example, update check contract]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Node اور Express حوالہ بیک اینڈ

پیکیج repository میں `example-apps/node-express/index.js` ایک مختصر سرور ہے، جو ایک ایپ کے لیے v5 ڈیوائس check کا جواب دیتا ہے۔ 5.0.4 سے [`backend create express`](/reference/cli/backend-create) یہی فائل پروجیکٹ میں `server.js` کے نام سے لکھتا ہے، ساتھ `package.json`، `.env.example` اور README بھی۔ Metadata مقامی JSON میں رکھتا اور ID سے بنڈل فائلیں دیتا ہے؛ ہوسٹڈ سروس جیسی app isolation، rollout controls، دستخط شدہ download URLs یا عملی حفاظتی بندوبست نہیں رکھتا۔

## کیا نافذ کرتا ہے

| Method | Path | کام |
|---|---|---|
| `GET` | `/api/health` | Health جواب |
| `GET` | `/v1/updates/check?channel=...` | ڈیوائس کی دستیابی کا چیک؛ `X-API-Key` اور `X-Device-ID` ضروری |
| `GET` | `/v1/bundles/:id/download` | ID سے بنڈل download |
| `POST` | `/api/bundles/upload` | `X-Admin-Key` سے محفوظ admin upload |
| `GET` | `/api/bundles` | Admin بنڈل فہرست |

Check جواب میں `available`، `version`، `bundleId`، `downloadUrl`، `checksum`، `signature`، `signatureAlgorithm`، `payloadType`، `size`، `mandatory` اور `releaseNotes` ہوتے ہیں۔ کلید کے بغیر check کا جواب 401 `MISSING_API_KEY`، دوسری کلید پر 401 `API_KEY_INVALID` اور ڈیوائس ID نہ ہونے پر 400 `MISSING_DEVICE_ID` ہوتا ہے۔ SDK، `GET {serverUrl}/v1/updates/check` مانگتا ہے، اس لیے ایپ کا `serverUrl` وہ HTTPS origin ہو جو route کو Express تک پہنچائے۔ مثال، بنائے گئے download URLs کے لیے `PUBLIC_BASE_URL` کو `https://` سے شروع ہونا لازم کرتی ہے۔ یہ مقامی HTTP ڈیوائس backend نہیں۔

## چلائیں

مثال کو `API_KEY`، `ADMIN_KEY`، `SIGNING_PRIVATE_KEY_FILE` اور HTTPS `PUBLIC_BASE_URL` چاہیے۔ انہیں مقامی environment یا secret store سے دیں، اور نجی signing key repository سے باہر رکھیں۔ Process پہلے سے `127.0.0.1:3000` پر سنتا ہے (`HOST` اور `PORT` سے بدلیں) اور معتبر HTTPS reverse proxy کے پیچھے چلتا ہے؛ ڈیوائس کے `serverUrl` اور `downloadUrl` دونوں HTTPS ہونے چاہییں۔ سیٹ اپ، اپ لوڈ اور جانچ کے مراحل [`backend create`](/reference/cli/backend-create) کے صفحے پر ہیں۔

Upload route ZIP قبول کرکے اس کا SHA-256 checksum اور متعلقہ private key سے RSA-SHA256 دستخط بناتا ہے۔ `X-Admin-Key`، ڈیوائس checks کی app API key سے الگ ہے۔ مثال، `native-update deploy` کی ہوسٹڈ management API نافذ نہیں کرتی؛ اس کا upload route صرف اسی مثال کے لیے ہے۔

## بڑے deployment کے لیے کیا شامل کریں

- مشترکہ JSON فائل کے بجائے transactions اور ہر ایپ کی authorization والا حقیقی database رکھیں۔
- API keys hash اور scope کریں، درخواستوں کی حد لگائیں، اور threat model کے مطابق ہر ڈیوائس یا ایپ کی اجازت چیک کریں۔
- Download رسائی محدود کریں؛ مثال کا مستقل bundle-ID URL جاننے والا کوئی بھی استعمال کر سکتا ہے۔
- بنڈل پیش کرنے سے پہلے channel، rollout eligibility اور native compatibility چیک کریں؛ مثال صرف ZIP قسم، 100 MB کی حد اور سیمینٹک ورژن چیک کرتی ہے۔
- HTTPS اور managed certificates، مستقل object storage، monitoring اور آزمودہ recovery رکھیں۔

جواب کا `mandatory`، host ایپ کی update policy کا metadata ہے؛ native `sync()` کو بنڈل download یا apply نہیں کراتا۔ ایپ کو واضح foreground `checkForUpdate()`، `downloadUpdate()` اور `applyUpdate()` flow چلانا، پھر کامیاب render پر `notifyAppReady()` کال کرنا ہوگا۔ مکمل ہوسٹڈ بیک اینڈ کے لیے [Native Update](./overview.md) اور wire fields کے لیے [API معاہدہ](./api-contract.md) دیکھیں۔

## دیکھ بھال

[Native Update ٹیم](/about) اس حوالہ صفحے کی دیکھ بھال کرتی ہے۔
