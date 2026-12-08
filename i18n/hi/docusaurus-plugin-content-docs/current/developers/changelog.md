---
title: डेवलपर चेंजलॉग
sidebar_label: चेंजलॉग
description: Native Update की सार्वजनिक प्रबंधन API, MCP सर्वर, webhooks और दो चरणों वाले साइन-इन में बदलाव, नई से पुरानी क्रम में।
topics: [developers, changelog]
keywords: [native-update api changelog, native-update mcp changelog, native-update webhooks changelog]
last_update:
  date: 2026-11-22
  author: Native Update टीम
---

# डेवलपर चेंजलॉग

**डेवलपर सुविधाओं के बदलाव, नई से पुरानी क्रम में।** प्लगइन और SDK रिलीज़ का अलग [चेंजलॉग](/changelog) है।

## 2026-11-22 {#2026-11-22}

- Recovery code अब केवल अपने साइन-इन पर भरोसा देता है। यह डैशबोर्ड और **नए फ़ोन पर जाएँ** खोलता है। गोपनीय मान दिखाने, नए recovery codes बनाने और admin क्षेत्र के लिए authenticator ऐप का कोड चाहिए।
- Webhook भेजते समय अनपेक्षित विफलता अब वजह सहित delivery में दर्ज होती है और सामान्य क्रम में फिर कोशिश होती है; प्रयासों की संख्या शून्य पर नहीं अटकती।
- अस्वीकार किए गए MCP authorization के consent पन्ने पर अब OAuth त्रुटि का नाम दिखता है।

## 2026-11-21 {#2026-11-21}

- **MCP सर्वर:** `https://nativeupdatebe.aoneahsan.com/mcp` पर Claude, ChatGPT, Claude Code और Cursor के लिए। OAuth 2.1, PKCE `S256`, Dynamic Client Registration, डैशबोर्ड में Native Update की नौ अनुमतियों वाला सहमति पन्ना और हटाने से पहले आपकी सहमति। [AI ऐप](/developers/assistants) देखें।
- **Webhooks:** Standard Webhooks हस्ताक्षर, बिल्ड, ऐप और ऐप कुंजियों के बारह events, पुनः प्रयास, विराम, delivery log और निजी नेटवर्क से जाँचे गए पते। [Webhooks](/developers/webhooks) देखें।
- **दो चरणों में साइन इन:** हर खाते के लिए authenticator ऐप, दस recovery codes और वैकल्पिक सात-दिन के लिए याद रखा browser; डैशबोर्ड और Nova में। [दो चरणों में साइन इन](/developers/two-step-sign-in) देखें।
- **हर गोपनीय मान का 10-मिनट नियम:** Token, ऐप कुंजी या webhook हस्ताक्षर रहस्य साइन इन के 10 मिनट के भीतर ही दोबारा दिखता है। दो चरणों वाला साइन-इन चालू हो तो कोड भी चाहिए। [Access tokens](/developers/access-tokens#ten-minute-rule) देखें।
- **OpenAPI 3.1:** सर्वर की routes से बना सार्वजनिक प्रबंधन API दस्तावेज़ [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json)। [API](/developers/api) देखें।
- **योजना सीमाएँ:** Access tokens, रोज़ के API अनुरोध, webhook पते और AI connections की सीमाएँ Developer क्षेत्र में दिखाई जाती हैं।
