---
sidebar_position: 8
title: monitor — टर्मिनल में अपडेट आँकड़े
description: native-update monitor हर 5 सेकंड में बैकेंड के /api/stats को पढ़कर संस्करण, चैनल, डाउनलोड और हाल की गतिविधि दिखाता है।
keywords: [native-update monitor, ota deployment dashboard, capacitor update stats cli, native-update terminal dashboard]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — टर्मिनल में लाइव आँकड़े देखें

`native-update monitor` हर 5 सेकंड में बैकेंड के `/api/stats` को पढ़ता है। टर्मिनल में वर्तमान संस्करण, चैनल, कुल और आज के डाउनलोड, सक्रिय इंस्टॉल और हाल की गतिविधि दिखती है। यह केवल HTTP `GET` करता है; डेटा बदलता नहीं। `Ctrl+C` से साफ़ तौर पर बंद होता है।

## कमांड

```bash
npx native-update monitor --server <url> [options]
```

## विकल्प

| विकल्प | ज़रूरी | काम |
|---|---|---|
| `-s, --server <url>` | हाँ | बैकेंड का मूल URL; कमांड `/api/stats` जोड़कर हर 5 सेकंड में पढ़ती है। |
| `-k, --key <key>` | नहीं | सुरक्षित endpoint के लिए `Authorization: Bearer <key>` भेजे। |
| `-h, --help` | नहीं | सहायता दिखाकर बंद हो। |

## उदाहरण

स्थानीय बैकेंड पर:

```bash
npx native-update monitor --server http://localhost:3000
```

`native-update server start` वाला विकास सर्वर **`/api/stats` लागू नहीं करता**। `monitor` वास्तविक बैकेंड के लिए है; उसका उत्पादन संस्करण यह endpoint दे।

प्रमाणीकरण वाले बैकेंड पर:

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`--key` देने पर ही `Authorization` header भेजा जाता है।

## टर्मिनल का रूप

हर सफल जाँच पर स्क्रीन साफ़ होकर इस तरह के आँकड़े दिखाती है:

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

संख्याएँ और गतिविधि वही होंगी जो आपका `/api/stats` लौटाएगा।

## अपेक्षित JSON

सभी फ़ील्ड वैकल्पिक हैं; गायब फ़ील्ड `N/A` या `0` दिखते हैं। उदाहरण:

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

अपडेट अनुबंध लागू करने वाला उत्पादन बैकेंड यह आँकड़ा endpoint भी उपलब्ध कराए।

## दोबारा जाँच और विफलता

- अंतर 5 सेकंड (`5000 ms`) है; अभी इसे बदला नहीं जा सकता। पहली जाँच तुरंत शुरू होती है और स्वस्थ सर्वर पर डैशबोर्ड लगभग एक सेकंड में आता है।
- लगातार पाँच असफल जाँचों तक `Failed to fetch stats (N/5): <reason>` दिखता है। पाँचवीं पर `Giving up after 5 consecutive failures.` और exit code `1`। बीच में एक सफल उत्तर आए तो विफलता गिनती फिर शून्य।
- `SIGINT` (`Ctrl+C`) या `SIGTERM` पर spinner और interval बंद करके exit code `0` मिलता है।

## आम त्रुटियाँ

| त्रुटि | कारण | सुधार |
|---|---|---|
| `Error: --server URL is required` | `--server` नहीं दिया। | `--server https://your-backend.example.com` दें। |
| `Failed to fetch stats (N/5): fetch failed` | नेटवर्क, DNS, सर्वर या TLS त्रुटि। | उसी मशीन से URL पर `curl` चलाकर पहुँच जाँचें। |
| `Failed to fetch stats (N/5): Server returned 401` | कुंजी नहीं या अमान्य। | `--key <api-key>` दें और बैकेंड की कुंजी जाँचें। |
| `Failed to fetch stats (N/5): Server returned 404` | `/api/stats` उपलब्ध नहीं। | endpoint लागू करें या इस बैकेंड पर `monitor` न चलाएँ। |
| `Failed to fetch stats (N/5): Server returned 500` | बैकेंड त्रुटि। | बैकेंड लॉग देखें। |
| `Giving up after 5 consecutive failures.` | लगातार पाँच बार उत्तर नहीं मिला। | कारण सुधारकर `monitor` फिर चलाएँ। |

## सीमाएँ

- यह streaming नहीं, हर 5 सेकंड में polling करता है; आँकड़े अधिकतम 5 सेकंड पुराने हो सकते हैं।
- केवल `/api/stats` पढ़ता है; पथ बदलने का फ़्लैग नहीं है। किसी चैनल के आँकड़ों के लिए बैकेंड को फ़िल्टर लागू करना होगा, जैसे `/api/stats?channel=staging`; वर्तमान CLI के लिए दो monitor प्रक्रिया या बैकेंड बदलाव चाहिए। `--channel` फ़्लैग चाहिए तो मुद्दा भेजें।
- `chalk` के डिफ़ॉल्ट रंग हैं; रंग हटाने को `NO_COLOR=1` दें।
- हर जाँच पर `console.clear()` चलता है, इसलिए लॉग संग्रह के लिए ठीक नहीं। ऐसे उपयोग में `/api/stats` को `curl` से अलग पढ़ें।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
