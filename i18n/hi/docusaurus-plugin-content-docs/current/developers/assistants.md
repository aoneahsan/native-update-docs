---
title: Claude, ChatGPT, Claude Code या Cursor जोड़ें
sidebar_label: AI ऐप (MCP)
description: AI ऐप को MCP से Native Update से जोड़ें, ताकि वह आपकी चुनी अनुमतियों से रिलीज़ देख और रोलआउट बदल सके। हटाने के लिए आपकी पुष्टि ज़रूरी है और कनेक्शन काटते ही पहुँच समाप्त होती है।
topics: [developers, mcp, ai, oauth]
keywords: [native-update mcp, claude connector native update, chatgpt mcp ota, claude code mcp capacitor, cursor mcp native update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Claude, ChatGPT, Claude Code या Cursor जोड़ें

**Native Update का MCP सर्वर `https://nativeupdatebe.aoneahsan.com/mcp` पर है।** यह पता Claude, ChatGPT, Claude Code या Cursor में जोड़ें। Native Update का साइन-इन पेज खुले तो साइन-इन करें और ऐप की अनुमतियाँ चुनें। फिर सामान्य भाषा में पूछ सकते हैं, जैसे *“Checkout ऐप 4.2.1 का रोलआउट कितना हुआ?”* या *“स्टेजिंग में 4.2.2 का रोलआउट रोक दो।”*

ये आपके चुने हुए बाहरी AI ऐप हैं। डैशबोर्ड के भीतर रिलीज़ नोट लिखने वाला और दस्तावेज़ सहायक अलग हैं: [AI सहायक और Speak](/dashboard/ai-assistants)।

## पता जोड़ें {#add}

### Claude {#claude}

1. Claude में **Settings**, फिर **Connectors** खोलें।
2. **Add custom connector** चुनें, नाम Native Update रखें और पता चिपकाएँ।
3. **Connect** चुनें। Native Update खुलेगा; साइन-इन करके Claude की अनुमतियाँ चुनें।
4. चैट में टूल मेनू से Native Update चालू करें।

### ChatGPT {#chatgpt}

1. ChatGPT में **Settings**, फिर **Apps and Connectors** खोलें।
2. **Advanced settings** में **Developer mode** चालू करें।
3. **Create** चुनें। नाम Native Update रखें, पता चिपकाएँ और **OAuth** चुनें।
4. **Connect** चुनें, Native Update में साइन-इन करें और ChatGPT की अनुमतियाँ चुनें।

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

फिर Claude Code में `/mcp` लिखें, `native-update` चुनें और **Authenticate** दबाएँ। ब्राउज़र में Native Update खुलेगा।

### Cursor {#cursor}

इसे `~/.cursor/mcp.json` में, या किसी एक प्रोजेक्ट के `.cursor/mcp.json` में जोड़ें:

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

**Cursor Settings**, फिर **MCP** खोलें और `native-update` के पास **Connect** चुनें।

## अनुमति पेज {#consent}

हर ऐप डैशबोर्ड के एक ही पेज, `nativeupdate.aoneahsan.com/oauth/consent`, पर आता है। वहाँ अनुरोधकर्ता, वापस भेजने का पता और ऐप के पंजीकरण का समय दिखता है। अनुमतियाँ चुनें, कनेक्शन को पहचानने योग्य नाम दें और **Connect** दबाएँ। हर नए कनेक्शन पर हम ईमेल भेजते हैं। अनुरोध 10 मिनट बाद समाप्त होता है; ऐसा हो तो AI ऐप से फिर शुरू करें।

| अनुमति | क्या कर सकती है |
|---|---|
| `account:read` | आपका नाम, प्लान और उपयोग देखना |
| `apps:read` | आपके ऐप और चैनल देखना |
| `builds:read` | बिल्ड, रोलआउट और उनके डिवाइस आँकड़े देखना |
| `keys:read` | ऐप कुंजियों के नाम और सीमाएँ देखना, कुंजियाँ नहीं |
| `apps:write` | ऐप बनाना और उनकी सेटिंग बदलना |
| `builds:write` | बंडल अपलोड करना, बिल्ड प्रमोट करना, रोलआउट बढ़ाना, घटाना या रोकना |
| `keys:write` | ऐप कुंजियाँ सीमित या रद्द करना; नई कुंजियाँ केवल डैशबोर्ड में दिखती हैं |
| `builds:delete` | बिल्ड हटाने का अनुरोध |
| `apps:delete` | ऐप हटाने का अनुरोध |

ऐप को केवल अनुमति वाले टूल दिखते हैं। केवल पढ़ने वाले कनेक्शन को लिखने का टूल नहीं मिलता। बिना अनुमति टूल कॉल पर `scope_required` आता है।

| टूल | आवश्यक अनुमति |
|---|---|
| `whoami`, `get_confirmation` | `account:read` |
| `list_apps`, `get_app` | `apps:read` |
| `create_app`, `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`, `get_build` | `builds:read` |
| `change_rollout`, `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

हर सूची एक बार में अधिकतम 50 चीज़ें देती है; अगले पेज के लिए कर्सर मिलता है। हर कनेक्शन में बदलाव 10 प्रति मिनट तक सीमित हैं।

## AI ऐप को किसकी पहुँच नहीं मिलती {#never}

- बिलिंग सेटिंग, भुगतान तरीके, टीम, आपका ईमेल या दो-चरण वाला साइन-इन।
- एक्सेस टोकन, ऐप कुंजियाँ, हस्ताक्षर कुंजियाँ, वेबहुक गोपनीय कुंजियाँ और रिकवरी कोड। नई ऐप कुंजी केवल डैशबोर्ड में दिखती है।
- टीम के माध्यम से मिले ऐप या किसी दूसरे का खाता।
- आपकी अनुमति के बिना कोई हटाना।

रिलीज़ नोट और ऐप नाम आपके खाते से पाठ के रूप में ऐप तक जाते हैं, उसके लिए निर्देश के रूप में नहीं।

## हटाने से पहले आपकी पुष्टि {#deletes}

AI ऐप अपने आप कुछ नहीं हटा सकता। `prepare_delete_app`, `prepare_delete_build` और `prepare_revoke_key` केवल अनुरोध **तैयार** करते हैं। जवाब में `nativeupdate.aoneahsan.com/developers/confirm/<ref>` लिंक और हटने वाली चीज़ का विवरण मिलता है। लिंक खोलकर विवरण जाँचें और हाँ या नहीं चुनें। ऐप हटाने के लिए उसका नाम ठीक-ठीक लिखना होगा। 10 मिनट में कोई पुष्टि न करे तो कुछ नहीं होता।

ऐप `get_confirmation` से स्थिति जानता है: `waiting`, `done`, `declined`, `expired`, या चीज़ पहले ही दूसरे रास्ते हट चुकी हो तो `gone`। खुले अनुरोध **AI connections** पेज पर **Waiting for your yes** में दिखते हैं।

## कनेक्शन काटें {#disconnect}

**AI connections** में जुड़े ऐप और उनकी देखने, बदलने तथा हटाने की अनुमति दिखती है। **Disconnect** तुरंत पहुँच रोकता है: अगला अनुरोध `401` देता है, सहेजा साइन-इन रद्द होता है और प्रतीक्षारत हटाने के अनुरोध समाप्त होते हैं। ऊपर के चरणों से फिर कभी जोड़ सकते हैं। कटा कनेक्शन प्लान में जगह खाली करता है।

## MCP क्लाइंट बनाने वालों के लिए {#protocol}

- ट्रांसपोर्ट: Streamable HTTP, `POST /mcp`।
- अनुमति: OAuth 2.1, PKCE के साथ authorization code (`S256` ही; `plain` अस्वीकार), सार्वजनिक क्लाइंट (`token_endpoint_auth_method: none`)।
- खोज: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) संसाधन और अनुमति सर्वर बताता है; [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) एंडपॉइंट देता है। बिना प्रमाणीकरण कॉल को संसाधन मेटाडेटा की ओर भेजता `401` मिलता है।
- डायनैमिक क्लाइंट पंजीकरण: `POST https://nativeupdatebe.aoneahsan.com/oauth/register`। पंजीकरण से व्यक्ति द्वारा अनुमति पेज पर स्वीकृति तक कोई पहुँच नहीं मिलती।
- स्कोप: ऊपर के नौ, और `offline_access`; इससे कोई टूल नहीं मिलता, पर ऐप बार-बार अनुमति माँगे बिना जुड़ा रह सकता है।
- टोकन: एक्सेस टोकन 10 मिनट और रिफ़्रेश टोकन 30 दिन चलता है। पहले बदल चुके रिफ़्रेश टोकन को फिर इस्तेमाल करने पर पूरा कनेक्शन कटता है।
