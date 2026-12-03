---
sidebar_position: 2
title: White-label लाइसेंस में क्या मिलता है
description: लाइसेंस के दो भाग—डैशबोर्ड और अपडेट सर्वर, तथा ग्राहकों के ऐप में native-update प्लगइन और CLI—और हर भाग में Native Update टीम क्या चलाती है।
keywords: [white label ota dashboard, white label update server, native-update plugin license, capacitor ota for agencies]
last_update:
  date: 2026-11-13
  author: Native Update टीम
---

# White-label लाइसेंस में क्या मिलता है

लाइसेंस में [मूल्य पन्ने](https://nativeupdate.aoneahsan.com/white-label/pricing) पर चुने गए भाग आते हैं। अभी दो भाग हैं।

## डैशबोर्ड और अपडेट सर्वर {#dashboard-and-update-server}

Native Update का होस्टेड भाग, आपके नाम से:

- **आपके डोमेन।** डैशबोर्ड और अपडेट API आपके चुने डोमेन पर चलते हैं, जैसे `releases.your-company.com` और `updates.your-company.com`; दोनों पर HTTPS होता है।
- **आपका नाम और रंग।** डैशबोर्ड, साइन-इन पन्ने और उससे जाने वाले ईमेल पर आपका लोगो, उत्पाद नाम और रंग।
- **आपके ग्राहकों के खाते।** वे साइन इन करके ऐप बनाते हैं, हस्ताक्षरित बंडल भेजते हैं, प्रतिशत के हिसाब से रिलीज़ बाँटते हैं, विफल शुरुआत देखते हैं और ज़रूरत पर नए वितरण रोकते हैं। पहले से रिलीज़ चला रहे डिवाइस सही नया अपडेट या स्थानीय reset मिलने तक वही रखते हैं। उनके ऐप और रिलीज़ आपके deploy में रहते हैं।
- **होस्टिंग और रिलीज़।** हम सर्वर होस्ट करते हैं, हर Native Update रिलीज़ उस पर लागू करते हैं और उसकी निगरानी करते हैं।

## प्लगइन और CLI {#plugin-and-cli}

यह भाग आपके ग्राहकों के ऐप में रहता है:

- वे npm से वही `native-update` पैकेज इंस्टॉल करके उसे आपके सर्वर से जोड़ते हैं:

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- CLI, CI से `--server` या `NATIVE_UPDATE_SERVER` के साथ आपके सर्वर पर रिलीज़ भेजती है:

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- हम पैकेज को उसके मूल नाम से प्रकाशित करते रहते हैं। लाइसेंस पैकेज का नाम नहीं बदलता और उसकी अलग प्रति प्रकाशित नहीं करता।

Live update वेब परत बदलते हैं; मूल कोड के बदलाव अभी भी स्टोर से आते हैं। नाम बदलने पर भी यह सीमा बनी रहती है।

## शामिल नहीं {#not-included}

- स्रोत कोड; वह केवल [खरीद](https://nativeupdate.aoneahsan.com/white-label/buyout) में मिलता है।
- केवल आपके लिए बदलाव; वे [विशेष काम](https://nativeupdate.aoneahsan.com/white-label/custom-work) हैं और उनका मूल्य अलग तय होता है।
- आपके अपने चुने खर्च, जैसे डोमेन या जोड़ी गई सशुल्क सेवाएँ।
