---
sidebar_position: 8
title: monitor — आँकड़े एक बार पढ़ें
description: "native-update monitor आपके अपने बैकेंड के /api/stats रूट को पढ़कर वर्तमान संस्करण, चैनल, डाउनलोड, सक्रिय इंस्टॉल और हाल की गतिविधि एक बार दिखाता है और बंद हो जाता है।"
keywords: [native-update monitor, ota deployment stats, capacitor update stats cli, native-update self-hosted backend]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — अपने बैकेंड के आँकड़े पढ़ें

**`native-update monitor` आपके अपने चलाए बैकेंड के `/api/stats` रूट को पढ़ता है, वर्तमान संस्करण, चैनल, कुल और आज के डाउनलोड, सक्रिय इंस्टॉल और हाल की गतिविधि दिखाता है, और बंद हो जाता है।** ताज़ा आँकड़ों के लिए इसे फिर चलाएँ।

यह रूट आपके बैकेंड को नीचे दिए स्वरूप में देना होता है। होस्ट की गई सेवा, `native-update server start` और `backend create` से बने सर्वर में `/api/stats` रूट नहीं है; होस्ट की गई सेवा में डैशबोर्ड ये आँकड़े दिखाता है और बिल्ड व जॉब आगे बढ़ने पर अपने-आप अपडेट होता है।

कमांड केवल पढ़ती है: एक HTTP `GET` अनुरोध, टर्मिनल में आउटपुट, सफल होने पर निकास कोड `0` और किसी भी विफलता पर `1`।

## कमांड

```bash
npx native-update monitor --server <url> [options]
```

## विकल्प

| विकल्प | ज़रूरी | डिफ़ॉल्ट | काम |
|---|---|---|---|
| `-s, --server <url>` | **हाँ** | — | बैकेंड का मूल URL; कमांड इसमें `/api/stats` जोड़ती है। |
| `-k, --key <key>` | नहीं | — | API कुंजी, `Authorization: Bearer <key>` के रूप में भेजी जाती है। बैकेंड `/api/stats` को सुरक्षित रखता हो तो ज़रूरी। |
| `-h, --help` | — | — | सहायता दिखाकर बंद हो। |

## उदाहरण

### आपकी मशीन पर चलता बैकेंड

```bash
npx native-update monitor --server http://localhost:3000
```

### सुरक्षित प्रोडक्शन बैकेंड

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

`Authorization: Bearer …` हेडर केवल `--key` देने पर भेजा जाता है।

## टर्मिनल का रूप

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

आँकड़े, चैनल और गतिविधि वही हैं जो आपका बैकेंड लौटाता है। हाल की गतिविधि वाला हिस्सा तभी दिखता है जब सूची खाली न हो।

## `/api/stats` का अपेक्षित JSON

सभी फ़ील्ड वैकल्पिक हैं: संस्करण न हो तो `N/A`, चैनल न हो तो `production` और गिनती न हो तो `0` दिखता है।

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

## यह एक ही बार क्यों पढ़ता है

संस्करण 5.0.3 तक `monitor` हर पाँच सेकंड में फिर से पूछता था। टाइमर से खबर उसके अंतराल जितनी देर से मिल सकती है और वह हर खुले टर्मिनल पर पूरे दिन बोझ डालता है, इसलिए संस्करण 5.0.4 से कमांड एक ही बार पढ़ती है। रिलीज़ के साथ बदलते आँकड़े चाहिए तो होस्ट किया गया डैशबोर्ड देखें: सेवा के बदलाव की घोषणा करते ही वह फिर पढ़ता है।

## आम त्रुटियाँ

| त्रुटि | कारण | समाधान |
|---|---|---|
| `Error: --server URL is required` | `--server` नहीं दिया गया। | इसे दें: `--server https://your-backend.example.com`। |
| `<url> has no /api/stats route.` | बैकेंड ने 404 लौटाया। होस्ट की गई सेवा, `server start` और `backend create` से बने सर्वर में यह रूट नहीं है। | अपने बैकेंड से यह रूट दें, या होस्ट किया गया डैशबोर्ड इस्तेमाल करें। |
| `Could not read the statistics: fetch failed` | नेटवर्क त्रुटि, DNS विफलता, सर्वर तक पहुँच नहीं या TLS विफलता। | URL जाँचें; उसी मशीन से `curl` चलाकर देखें। |
| `Could not read the statistics: the server answered 401` | बैकेंड कुंजी माँगता है और `--key` नहीं है या गलत है। | `--key <api-key>` दें। |
| `Could not read the statistics: the server answered 500` | बैकेंड की त्रुटि। | बैकेंड के लॉग देखें। |

## सीमाएँ

- **केवल एक रूट।** CLI केवल `/api/stats` पढ़ता है; कोई विकल्प पथ नहीं बदलता।
- **कोई फ़िल्टर नहीं।** चैनल के हिसाब से आँकड़ों के लिए आपके बैकेंड को `/api/stats?channel=staging` जैसा फ़िल्टर स्वीकार करना होगा; CLI में `--channel` विकल्प नहीं है।
- **रंग।** बिना रंग के आउटपुट के लिए `NO_COLOR=1` सेट करें।

## रखरखाव

[Native Update team](/about) इस पेज और `native-update` का रखरखाव करती है।
