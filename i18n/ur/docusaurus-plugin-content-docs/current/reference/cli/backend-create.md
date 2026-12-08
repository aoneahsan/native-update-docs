---
sidebar_position: 9
title: "backend create — اپنا Express اپ ڈیٹ سرور بنائیں"
description: "native-update backend create express ایک چھوٹا Express سرور لکھتا ہے، جو پلگ اِن کی اپ ڈیٹ جانچ کا جواب دیتا ہے، ہر اپ لوڈ شدہ بنڈل پر دستخط کرتا ہے اور HTTPS proxy کے پیچھے سے اسے ڈیوائسز تک بھیجتا ہے۔"
keywords: [native-update backend create, اپنا OTA سرور, Capacitor اپ ڈیٹ سرور, native-update Express سرور, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — اپنا Express اپ ڈیٹ سرور بنائیں

**`native-update backend create express` ایک چھوٹا Node.js سرور لکھتا ہے، جو پلگ اِن کی اپ ڈیٹ جانچ (`GET /v1/updates/check`) کا جواب دیتا ہے، اپ لوڈ ہونے والے ہر بنڈل پر آپ کی نجی کلید سے دستخط کرتا ہے اور ZIP ڈیوائسز تک بھیجتا ہے۔** یہ ایک ڈیوائس کلید کے ساتھ ایک ایپ سنبھالتا ہے، بنڈل JSON انڈیکس کے ساتھ ڈسک پر رکھتا ہے اور آپ کے اپنے HTTPS reverse proxy کے پیچھے چلتا ہے۔ 5.0.4 سے اس کا کوڈ وہی ہے جو پیکیج repository میں `example-apps/node-express` کا ہے؛ دونوں میں فرق آتے ہی ایک ٹیسٹ پیکیج کا build روک دیتا ہے۔

اکاؤنٹس، ڈیش بورڈ، rollout فیصد، ڈیلٹا پیچ اور object storage اس میں شامل نہیں۔ یہ سب ہوسٹڈ سروس [Native Update](/backend/overview) میں ملتے ہیں۔

## کمانڈ کی شکل

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## Arguments اور flags

| Argument یا flag | پہلے سے قدر | وضاحت |
|---|---|---|
| `<type>` | — | `express`، واحد template۔ |
| `-o, --output <dir>` | `./native-update-backend` | وہ ڈائریکٹری جس میں فائلیں لکھی جاتی ہیں۔ اگر یہ پہلے سے موجود ہو تو کمانڈ exit code `1` کے ساتھ رک جاتی ہے اور کچھ بھی overwrite نہیں کرتی۔ |
| `-h, --help` | — | مدد دکھا کر بند ہو جاتی ہے۔ |

## کون سی فائلیں بنتی ہیں

```
native-update-backend/
├── server.js        # پورا سرور
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # سرور جو بھی سیٹنگ پڑھتا ہے
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # سیٹ اپ، اپ لوڈ اور جانچ کی کمانڈز
```

## Routes

| Route | کون بلاتا ہے | کیا کرتا ہے |
|---|---|---|
| `GET /v1/updates/check?channel=production` | پلگ اِن | `X-API-Key` اور `X-Device-ID` ضروری ہیں؛ `X-Current-Version` پڑھتا ہے۔ چینل کا سب سے نیا فعال بنڈل صرف تب پیش کرتا ہے جب وہ ڈیوائس کے ورژن سے نیا ہو۔ |
| `GET /v1/bundles/:id/download` | پلگ اِن | بنڈل کی ZIP بھیجتا ہے۔ |
| `POST /api/bundles/upload` | آپ، `X-Admin-Key` کے ساتھ | سیمینٹک ورژن کے ساتھ 100 MB تک کی ایک ZIP لیتا ہے، اس کا SHA-256 checksum نکالتا ہے اور انہی bytes پر RSA-SHA256 سے دستخط کرتا ہے۔ |
| `GET /api/bundles` | آپ، `X-Admin-Key` کے ساتھ | تمام اپ لوڈز کی فہرست دیتا ہے۔ |
| `GET /api/health` | آپ کی نگرانی | `{ "status": "ok" }` لوٹاتا ہے۔ |

اپ ڈیٹ کی پیشکش میں `version`، `bundleId`، `downloadUrl`، `checksum`، `signature`، `signatureAlgorithm` (`RSA-SHA256`)، `payloadType` (`web_bundle`)، `size`، `mandatory` اور `releaseNotes` ہوتے ہیں؛ ان فیلڈز کی وضاحت [API معاہدہ](/backend/api-contract) میں ہے۔

## سیٹ اپ

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

`.env` بھریں:

| سیٹنگ | قدر |
|---|---|
| `PUBLIC_BASE_URL` | آپ کے proxy کا HTTPS origin، مثلاً `https://updates.example.com`۔ ڈاؤن لوڈ URLs اسی سے بنتے ہیں۔ |
| `API_KEY` | ایک لمبی بے ترتیب قدر۔ ایپ اسے `X-API-Key` میں بھیجتی ہے۔ |
| `ADMIN_KEY` | اپ لوڈ اور فہرست کے لیے ایک الگ لمبی بے ترتیب قدر۔ |
| `SIGNING_PRIVATE_KEY_FILE` | `keys generate` کی لکھی ہوئی `private-….pem` فائل۔ |
| `PORT`، `HOST` | proxy اس process تک کہاں پہنچے: پہلے سے `3000` اور `127.0.0.1`۔ `HOST=0.0.0.0` صرف تب رکھیں جب proxy کسی دوسرے container میں چلتا ہو۔ |

اس کے بعد `npm start` چلائیں۔ کوئی ضروری قدر موجود نہ ہو، یا `PUBLIC_BASE_URL` HTTPS نہ ہو، تو سرور فوراً رک جاتا ہے اور بتاتا ہے کہ مسئلہ کیا ہے۔ پلگ اِن بغیر encryption والا HTTP قبول نہیں کرتا، localhost پر بھی نہیں، اس لیے ڈیوائسز سرور تک ہمیشہ proxy کے راستے ہی پہنچتی ہیں۔

## ریلیز اپ لوڈ کریں اور جانچیں

```bash
npx native-update bundle create ./www --version 1.1.0
# کمانڈ کا دکھایا ہوا "File:" path لیں، مثلاً:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

جانچ کا جواب اوپر والے فیلڈز کے ساتھ `available: true` ہوتا ہے۔ جو ڈیوائس پہلے سے `1.1.0` پر ہو، یا کسی دوسرے چینل کی جانچ، اسے `available: false` ملتا ہے۔

## ایپ کو سرور سے جوڑیں

نجی کلید کی جوڑی والی عوامی کلید ایپ میں رکھیں اور پلگ اِن کو ایک بار کنفیگر کریں۔ `serverUrl` میں `PUBLIC_BASE_URL` کی قدر جاتی ہے اور `apiKey` میں `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## پیشکش کے بغیر جوابات

| اسٹیٹس | باڈی | کب |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | `X-API-Key` کے بغیر جانچ۔ |
| `401` | `{ "code": "API_KEY_INVALID" }` | کسی دوسری کلید سے جانچ۔ کلیدوں کا موازنہ مستقل وقت میں ہوتا ہے۔ |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | `X-Device-ID` کے بغیر جانچ۔ |
| `401` | `Invalid or missing X-Admin-Key header` | ایڈمن کلید کے بغیر اپ لوڈ یا فہرست۔ |
| `400` | وجہ، مثلاً `Only ZIP bundles are accepted` | ایسا اپ لوڈ جو ایک ZIP نہ ہو یا جس کے ساتھ سیمینٹک ورژن نہ ہو۔ |
| `413` | `Bundle exceeds the 100 MB limit` | 100 MB سے بڑا بنڈل۔ |
| `404` | `Bundle not found` | نامعلوم بنڈل ID۔ ID معلوم ہو مگر فائل ڈسک سے غائب ہو تو جواب `Not Found` ہوتا ہے۔ |

## اس پر انحصار سے پہلے

- ایک ہی instance چلائیں۔ دو process ایک ساتھ `metadata.json` لکھیں تو کوئی اپ لوڈ ضائع ہو سکتا ہے۔
- `bundles/` اور `metadata.json` کا بیک اپ رکھیں۔ `.gitignore` کی وجہ سے یہ، اور `.env` اور `keys/` بھی، git سے باہر رہتے ہیں۔
- نجی کلید سرور پر ہی رہے۔ یہ کلید جس کے بھی ہاتھ لگے، اس سے ایسے بنڈل پر دستخط کیے جا سکتے ہیں جنہیں ایپ قبول کرے گی۔
- سب ڈیوائسز ایک ہی `API_KEY` استعمال کرتی ہیں، اور ڈاؤن لوڈ URL ہر اس شخص کے لیے کام کرتا ہے جس کے پاس وہ ہو۔ بڑے deployment میں کیا شامل کرنا ہے، یہ [Node اور Express حوالہ بیک اینڈ](/backend/node-express-minimal) صفحے پر ہے۔

## 5.0.4 سے پہلے

5.0.3 تک یہ کمانڈ Express، Firebase اور Vercel کے ابتدائی خاکے بناتی تھی، جو پلگ اِن کی اپ ڈیٹ جانچ کا کبھی جواب نہیں دیتے تھے؛ `--with-monitoring` اور `--with-admin` ایسے routes جوڑتے تھے جو گھڑے ہوئے اعداد لوٹاتے تھے۔ 5.0.4 میں Express template کی جگہ اس صفحے والا چلتا ہوا سرور آیا اور باقی سب ہٹا دیا گیا:

| ہٹایا گیا | اب کیا ہوتا ہے |
|---|---|
| `backend create firebase`، `backend create vercel` | کمانڈ exit code `1` کے ساتھ رک جاتی ہے اور `backend create express` یا ہوسٹڈ سروس کی طرف رہنمائی کرتی ہے۔ |
| `--with-monitoring`، `--with-admin` | ایک اطلاع دکھائی جاتی ہے، اور کچھ نہیں بدلتا۔ |

## عام خرابیاں

| پیغام | وجہ | حل |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | Output ڈائریکٹری پہلے سے موجود ہے۔ | کوئی دوسرا `--output` دیں۔ |
| `The firebase template was retired in 5.0.4: …` | ہٹائی گئی قسم (`firebase` یا `vercel`)۔ | `express` یا ہوسٹڈ سروس استعمال کریں۔ |
| `Unknown backend type "<type>". The one template is express.` | کوئی اور قسم۔ | `express` استعمال کریں۔ |
| `Could not write the server: <message>` | فائل سسٹم کی خرابی، مثلاً اجازت نہ ملنا یا ڈسک بھر جانا۔ | وجہ دور کرکے دوبارہ چلائیں۔ |

ان سب صورتوں میں exit code `1` ہوتا ہے، اور کامیابی پر `0`۔

## کامیابی کا پیغام

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
