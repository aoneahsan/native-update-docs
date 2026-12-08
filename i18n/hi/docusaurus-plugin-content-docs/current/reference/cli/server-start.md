---
sidebar_position: 7
title: server start — स्थानीय जाँच सर्वर
description: native-update server start से बने बंडल और मेटाडेटा को देखने का Express सर्वर चलता है। यह v5 डिवाइस अपडेट अनुबंध लागू नहीं करता।
keywords: [native-update server start, local ota dev server, capacitor update test server, native-update express dev]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — स्थानीय बंडल जाँच सर्वर

`native-update server start` बने हुए बंडल और मेटाडेटा देखने के लिए छोटा Express सर्वर चलाता है। इसके `/api/latest` और `/bundles/<filename>` केवल CLI जाँच वाले endpoint हैं। v5 SDK `/v1/updates/check` माँगता है, ऐप API कुंजी इस्तेमाल करता है और नेटिव डाउनलोड के लिए HTTPS लागू करता है। इसलिए इस सर्वर को डिवाइस अपडेट फ़्लो का `serverUrl` **न बनाएं**।

यह विकास में जाँचने का औज़ार है। इसमें प्रमाणीकरण, rate limit, स्थायी डेटाबेस और चरणबद्ध rollout नहीं हैं। वास्तविक डिवाइस अपडेट के लिए होस्टेड या पूरा उत्पादन सर्वर लें।

## कमांड

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## विकल्प

| विकल्प | डिफ़ॉल्ट | काम |
|---|---|---|
| `-p, --port <port>` | `3000` | सुनने का पोर्ट; दूसरी सेवा से टकराव न हो। |
| `-d, --dir <dir>` | `./update-bundles` | ZIP और JSON मेटाडेटा का फ़ोल्डर; `bundle create` का डिफ़ॉल्ट आउटपुट। |
| `--cors` | `true` | खुला CORS (`Access-Control-Allow-Origin: *`)। डिफ़ॉल्ट से चालू; `--no-cors` से बंद करें। |
| `-h, --help` | — | सहायता दिखाकर बंद हो। |

## उदाहरण

डिफ़ॉल्ट पोर्ट और फ़ोल्डर:

```bash
npx native-update server start
```

टर्मिनल में यह दिखता है:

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

दूसरा पोर्ट और फ़ोल्डर:

```bash
npx native-update server start --port 8765 --dir ./releases
```

बंडल का स्थानीय मेटाडेटा देखने के लिए:

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## Endpoint

| तरीका | पथ | उत्तर |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | उस चैनल के सबसे नए बंडल का मेटाडेटा; डिफ़ॉल्ट `production`। उसी होस्ट के `/bundles/<filename>` का `downloadUrl` जुड़ता है। बंडल न मिलने पर 404। |
| `GET` | `/api/bundles` | फ़ोल्डर की ZIP फ़ाइलों की सूची: `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`। |
| `GET` | `/bundles/<filename>` | `express.static` से कच्चा ZIP; न हस्ताक्षर जाँच, न प्रमाणीकरण। |
| `GET` | `/health` | `{ "status": "ok", "server": "native-update-dev" }`। |

`/api/latest` उत्तर का रूप:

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

उत्तर `bundle create` की JSON फ़ाइल जैसा है; `downloadUrl` अनुरोध के समय जुड़ता है।

## डिवाइस पर अपडेट जाँचना

[v5 API अनुबंध](/backend/api-contract), HTTPS और हस्ताक्षरित बंडल मेटाडेटा वाला होस्टेड या स्वयं संचालित सर्वर लें। यह स्थानीय सर्वर अनुबंध पूरा नहीं करता। फ़ोन का `localhost` आपके कंप्यूटर का `localhost` भी नहीं होता।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | पोर्ट पहले से उपयोग में है। | खाली `--port` दें या दूसरी सेवा बंद करें। |
| `Error: ENOENT, no such file or directory '<dir>'` | `--dir` नहीं है। | पहले `bundle create` करें या सही फ़ोल्डर दें। |
| `404 {"error":"No bundles found"}` | चैनल से मेल खाता JSON मेटाडेटा नहीं है। | SDK वाले चैनल के साथ `bundle create --channel <channel>` करें। |

## सीमाएँ

- हस्ताक्षर की जाँच और v5 डिवाइस check उत्तर नहीं देता।
- नेटवर्क पर कोई भी इस HTTP सर्वर तक पहुँच सकता है; इसे भरोसेमंद LAN से बाहर न खोलें।
- rate limit, चरणबद्ध rollout और डाउनलोड analytics नहीं हैं। आँकड़ों के लिए वास्तविक बैकेंड पर [`monitor`](./monitor.md) चलाएँ।
- TLS proxy लगाने से भी गायब v5 check endpoint नहीं जुड़ता।
- डेटा फ़ाइलों में है: रीस्टार्ट से नहीं मिटता, बंडल फ़ोल्डर हटाने से मिट जाता है।

## बंद करना

`Ctrl+C` दबाएँ। इस कमांड में CLI का कोई signal handler नहीं है, इसलिए Node का डिफ़ॉल्ट व्यवहार प्रक्रिया बंद कर देता है और पोर्ट खाली हो जाता है।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
