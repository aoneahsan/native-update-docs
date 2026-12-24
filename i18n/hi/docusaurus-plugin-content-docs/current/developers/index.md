---
title: डेवलपर के लिए Native Update
sidebar_label: अवलोकन
description: Access token और API, Claude या ChatGPT जैसे AI ऐप, तथा अपने सर्वर पर webhook के ज़रिए डैशबोर्ड के बाहर से Native Update के ऐप, बिल्ड और वितरण संभालें।
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [native-update api, native-update mcp, native-update webhooks, ota rollout automation, capacitor ota ci]
last_update:
  date: 2026-11-22
  author: Native Update टीम
---

# डेवलपर के लिए Native Update

**रिलीज़ पर डैशबोर्ड में किया जाने वाला काम script या AI ऐप से भी किया जा सकता है; घटित होते ही अपना सर्वर webhook से सूचना पा सकता है।** CI से बंडल भेजें, Claude से पूछें कि 4.2.1 कितनी दूर पहुँचा, या बिल्ड की जाँच विफल होने पर टीम chat में संदेश भेजें। तीनों का सेटअप डैशबोर्ड के **Developer क्षेत्र** में है: **Access tokens**, **AI connections** और **Webhooks**।

हर रास्ते की पहुँच केवल आपके अपने खाते के ऐप तक है। टीम के ज़रिए जिन ऐप पर काम करते हैं वे इसमें नहीं आते; उनके मालिक सेटअप करते हैं।

## प्रवेश के तीन रास्ते {#three-ways-in}

| काम | साधन | दस्तावेज़ |
|---|---|---|
| CI या script से अपलोड, प्रकाशन, प्रचार या प्रतिशत वितरण | Access token (`nu_pat_…`) और सार्वजनिक प्रबंधन API | [Access tokens](/developers/access-tokens), [API](/developers/api) |
| AI ऐप से रिलीज़ पूछना या वितरण बदलवाना | MCP पर AI connection, आपके चुने अनुमतियों के साथ | [AI ऐप](/developers/assistants) |
| हर अपलोड, वितरण या कुंजी बदलाव की सूचना अपने सर्वर पर पाना | हस्ताक्षर कुंजी वाला webhook पता | [Webhooks](/developers/webhooks) |

## तीनों की सुरक्षा {#guards}

- **गोपनीय मान हाल के साइन-इन के बाद ही दोबारा दिखते हैं।** Token, ऐप कुंजी या webhook हस्ताक्षर रहस्य Google से साइन इन के 10 मिनट के भीतर ही दोबारा दिखता है। दो चरणों वाला साइन-इन चालू हो तो authenticator ऐप का कोड भी चाहिए। [दो चरणों में साइन इन](/developers/two-step-sign-in) दोनों समझाता है।
- **हटाने की अनुमति अलग दी जाती है।** Access token तब तक कुछ नहीं हटाता जब तक उसके लिए delete permission न चुनी गई हो। AI ऐप केवल हटाने का अनुरोध करता है; सहमति Native Update में आपको ही देनी होती है।
- **हर रास्ते की योजना में अलग सीमा है।** Developer क्षेत्र access tokens, रोज़ के API अनुरोध (00:00 UTC पर पुनः शुरू), webhook पते और AI connections का उपयोग दिखाता है। हर योजना की संख्या [मूल्य पन्ने](https://nativeupdate.aoneahsan.com/pricing) पर है।

## मशीन-पठनीय जानकारी {#machine-readable}

- सर्वर की routes से बना OpenAPI 3.1 दस्तावेज़: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) और Markdown प्रति [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md)।
- MCP खोज: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) और [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server)।
- बदलाव और उनकी तारीख: [डेवलपर चेंजलॉग](/developers/changelog)।
