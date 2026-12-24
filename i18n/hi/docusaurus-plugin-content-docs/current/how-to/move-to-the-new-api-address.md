---
sidebar_position: 9
title: "नए API पते पर जाएँ"
description: "Native Update का सर्वर अब api.nativeupdate.com पर है और पुराना पता अब भी जवाब देता है। अपने ऐप, स्क्रिप्ट और AI ऐप में क्या बदलना है और कब।"
keywords: [native-update API पता, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# नए API पते पर जाएँ

24 दिसंबर 2026 को हमारा सर्वर `https://api.nativeupdate.com` पर आ गया। इससे पहले का पता, `https://nativeupdatebe.aoneahsan.com`, अब भी हर अनुरोध का जवाब देता है, इसलिए पिछले साल भेजे गए आपके ऐप को आज भी अपडेट मिलते हैं।

हम किसी दिन पुराना पता बंद करना चाहते हैं। ऐसा तभी होगा जब पूरे एक महीने तक किसी ने उसे इस्तेमाल न किया हो। आपकी कोई चीज़ अब भी उसे इस्तेमाल कर रही हो, तो डैशबोर्ड बता देगा।

## क्या बदलता है और क्या नहीं

| कहाँ सेट है | पुराना | नया |
|---|---|---|
| आपके ऐप में `serverUrl` | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, अगर आप इसे इस्तेमाल करते हैं | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` या `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| मैनेजमेंट API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| AI ऐप (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

ऐप ID, API key, एक्सेस टोकन और साइनिंग key जैसे हैं वैसे ही रहते हैं। आपके webhook भी: कॉल हम करते हैं, और हस्ताक्षर उसी तरह बनता है।

## आपका ऐप

`serverUrl` बदलें। अगर आपने `allowedHosts` सेट किया है, तो उसे भी उसी रिलीज़ में बदलें, क्योंकि बंडल उसी पते से डाउनलोड होते हैं जिसे आपका ऐप कॉल करता है।

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

इसे अगली स्टोर रिलीज़ के साथ भेजें, या लाइव अपडेट से। लाइव अपडेट हो तो उसे अगली शुरुआत पर लागू होने दें, चलते सत्र के बीच नहीं: `initialize()` चलने के बाद कॉन्फ़िगरेशन लॉक हो जाता है।

जो लोग अपडेट नहीं करते, वे पुराने पते पर ही रहते हैं और उनके लिए वह चलता रहता है।

## स्क्रिप्ट और CLI

अगर आपने कभी सर्वर सेट नहीं किया, तो बस `native-update` अपडेट करें: CLI का डिफ़ॉल्ट अब नया पता है। अगर सेट किया था, तो `NATIVE_UPDATE_SERVER` या `--server` बदलें। जब तक CLI पुराने पते पर है, वह stderr पर एक पंक्ति लिखता है, इसलिए जो आउटपुट आप पढ़ते हैं वह नहीं बदलता।

## AI ऐप

Claude, ChatGPT या Cursor से Native Update हटाएँ, फिर नए पते के साथ दोबारा जोड़ें। हर ऐप के चरण [AI ऐप जोड़ें](../developers/assistants.md) में हैं।

## कैसे पता चले कि काम हो गया?

पुराने पते के हर जवाब में `Deprecation` हेडर और नए पते के उसी पथ का `Link` होता है। नया पता इनमें से कुछ नहीं भेजता।
