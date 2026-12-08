---
title: सार्वजनिक प्रबंधन API
sidebar_label: API
description: Native Update की सार्वजनिक प्रबंधन API का पता, अनुरोध का प्रमाणीकरण और सीमा, तथा सर्वर की routes से बना OpenAPI 3.1 दस्तावेज़।
topics: [developers, api, openapi]
keywords: [native-update openapi, native-update rest api, api/public/v1, ota upload api, rollout api]
last_update:
  date: 2026-11-22
  author: Native Update टीम
---

# सार्वजनिक प्रबंधन API

**`https://nativeupdatebe.aoneahsan.com/api/public/v1` की API आपके अपने ऐप पर डैशबोर्ड के काम करती है:** ऐप बनाना और बदलना, बंडल भेजना, बिल्ड प्रकाशित और प्रचारित करना, प्रतिशत वितरण, ऐप कुंजियाँ बनाना और सीमित करना, हस्ताक्षर कुंजी संभालना और keystore का बैकअप। हर अनुरोध में [access token](/developers/access-tokens) भेजें:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

पूरा मार्गदर्शन सार्वजनिक API भाग में है:

- [अवलोकन](/public-api/overview): दायरा, उत्तर और त्रुटि का ढाँचा, दर सीमाएँ।
- [Endpoints](/public-api/endpoints): हर route का `curl` उदाहरण।
- [कतार वाले कार्य](/public-api/async-jobs): अपलोड पर `202` क्यों मिलता है और कार्य का हाल कैसे देखें।

## OpenAPI दस्तावेज़ {#openapi}

सर्वर अपनी route सूची से OpenAPI 3.1 दस्तावेज़ बनाता है। Route और दस्तावेज़ में अंतर हो तो अनुबंध परीक्षण सर्वर का बिल्ड विफल करता है। यह सार्वजनिक है; token नहीं चाहिए:

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json): client generator, Postman या AI coding agent को दें।
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md): वही operations Markdown में, पढ़ने या prompt में लगाने के लिए।

हर delete operation अपनी वैकल्पिक अनुमति बताता है। Script पहले से देख सकती है कि बिना अनुमति `403 TOKEN_PERMISSION_DENIED` मिलेगा।

## सीमाएँ {#limits}

- **प्रति मिनट:** हर endpoint पर 120 अनुरोध; प्रति घंटे 30 अपलोड। सीमा पार होने पर `Retry-After` सहित `429` मिलता है।
- **प्रति दिन:** योजना के अनुसार खाते के API अनुरोध, जो 00:00 UTC पर फिर शुरू होते हैं। Developer क्षेत्र आज की गिनती दिखाता है; सीमा पार होने पर पुनः शुरू होने तक `429` मिलेगा।

## त्रुटियाँ {#errors}

हर operation में त्रुटि का रूप एक ही है। Script में `code` पढ़ें; व्यक्ति को `message` दिखाएँ क्योंकि उसमें अगला कदम होता है।

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

सार्वजनिक प्रबंधन API जानबूझकर CORS headers नहीं भेजती। Browser उसे कॉल नहीं कर सकता; token browser तक पहुँचना ही उसके उजागर होने जैसा है।
