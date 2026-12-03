---
sidebar_position: 3
title: "Node اور Express حوالہ بیک اینڈ"
description: "مختصر Express مثال کا v5 check endpoint اور production میں استعمال سے پہلے درکار تبدیلیاں سمجھیں۔"
keywords: [native-update Express, OTA backend example, update check contract]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Node اور Express حوالہ بیک اینڈ

پیکیج repository میں `example-apps/node-express/index.js` ایک مختصر سرور ہے، جو v5 ڈیوائس check response کی مثال دیتا ہے۔ یہ wire format کا حوالہ ہے، **production سروس نہیں**۔ Metadata مقامی JSON میں رکھتا اور ID سے بنڈل فائلیں دیتا ہے؛ ہوسٹڈ سروس جیسی app isolation، rollout controls، دستخط شدہ download URLs یا عملی حفاظتی بندوبست نہیں رکھتا۔

## کیا نافذ کرتا ہے

| Method | Path | کام |
|---|---|---|
| `GET` | `/api/health` | Health جواب |
| `GET` | `/v1/updates/check?channel=...` | `X-API-Key` کے ساتھ ڈیوائس کی دستیابی کا چیک |
| `GET` | `/v1/bundles/:id/download` | ID سے بنڈل download |
| `POST` | `/api/bundles/upload` | `X-Admin-Key` سے محفوظ admin upload |
| `GET` | `/api/bundles` | Admin بنڈل فہرست |

Check جواب میں `available`، `version`، `bundleId`، `downloadUrl`، `checksum`، `signature`، `signatureAlgorithm`، `size`، `mandatory` اور `releaseNotes` ہوتے ہیں۔ SDK، `GET {serverUrl}/v1/updates/check` مانگتا ہے، اس لیے ایپ کا `serverUrl` وہ HTTPS origin ہو جو route کو Express تک پہنچائے۔ مثال، بنائے گئے download URLs کے لیے `PUBLIC_BASE_URL` کو `https://` سے شروع ہونا لازم کرتی ہے۔ یہ مقامی HTTP ڈیوائس backend نہیں۔

## معائنے کے لیے چلائیں

مثال کو `API_KEY`، `ADMIN_KEY`، `SIGNING_PRIVATE_KEY_FILE` اور HTTPS `PUBLIC_BASE_URL` چاہیے۔ انہیں مقامی environment یا secret store سے دیں اور الگ development ماحول میں مثال چلائیں۔ نجی signing key repository سے باہر رکھیں۔ مقامی listener معتبر HTTPS reverse proxy کے پیچھے HTTP ہو سکتا ہے، مگر ڈیوائس کے `serverUrl` اور `downloadUrl` دونوں HTTPS ہونے چاہییں۔

Upload route ZIP قبول کرکے اس کا SHA-256 checksum اور متعلقہ private key سے RSA-SHA256 دستخط بناتا ہے۔ `X-Admin-Key`، ڈیوائس checks کی app API key سے الگ ہے۔ مثال، `native-update deploy` کی ہوسٹڈ management API نافذ نہیں کرتی؛ اس کا upload route صرف اسی مثال کے لیے ہے۔

## Production سے پہلے کیا بدلیں

- مشترکہ JSON فائل کے بجائے transactions اور ہر ایپ کی authorization والا حقیقی database رکھیں۔
- API keys hash اور scope کریں، درخواستوں کی حد لگائیں، اور threat model کے مطابق ہر ڈیوائس یا ایپ کی اجازت چیک کریں۔
- Download رسائی محدود کریں؛ مثال کا مستقل bundle-ID URL جاننے والا کوئی بھی استعمال کر سکتا ہے۔
- بنڈل پیش کرنے سے پہلے upload، version، channel، signature، rollout eligibility اور native compatibility چیک کریں۔
- HTTPS اور managed certificates، مستقل object storage، monitoring اور آزمودہ recovery رکھیں۔

جواب کا `mandatory`، host ایپ کی update policy کا metadata ہے؛ native `sync()` کو بنڈل download یا apply نہیں کراتا۔ ایپ کو واضح foreground `checkForUpdate()`، `downloadUpdate()` اور `applyUpdate()` flow چلانا، پھر کامیاب render پر `notifyAppReady()` کال کرنا ہوگا۔ مکمل ہوسٹڈ بیک اینڈ کے لیے [Native Update](./overview) اور wire fields کے لیے [API معاہدہ](./api-contract) دیکھیں۔

## دیکھ بھال

[Native Update ٹیم](/about) اس حوالہ صفحے کی دیکھ بھال کرتی ہے۔
