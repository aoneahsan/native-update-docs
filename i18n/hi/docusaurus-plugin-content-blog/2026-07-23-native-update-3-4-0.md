---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Native Update 3.4.0 की रिलीज़ जानकारी: सार्वजनिक प्रबंधन API में ऐप का पूरा जीवनचक्र, all_apps टोकन दायरा और नए CLI कमांड।"
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0 को 2026-07-23 को npm पर प्रकाशित किया गया। पूरा इतिहास [चेंजलॉग](/changelog) में है।

<!-- truncate -->

## [3.4.0] - 2026-07-23

### जोड़ा गया

- **सार्वजनिक प्रबंधन API में ऐप का पूरा जीवनचक्र।** अब `/api/public/v1` केवल बिल्ड ही नहीं, **ऐप** भी बनाता, बदलता और हटाता है। यह ऐप की **API कुंजियाँ** सूचीबद्ध, बनाना, घुमाना, दिखाना, सीमित करना, रद्द करना, अप्रचलित करना और हटाना संभालता है; गोपनीय मान केवल बनाते, घुमाते या फिर दिखाते समय दिखता है। **हस्ताक्षर कुंजी** का सार्वजनिक भाग और फ़िंगरप्रिंट देखा जा सकता है तथा कुंजी बनाई या घुमाई जा सकती है; निजी कुंजी सर्वर से बाहर नहीं जाती। निजी **keystore बैकअप** के लिए 10 MB तक `.zip` अपलोड और डाउनलोड संभव है। फ़ाइल निजी रहती है और केवल API से लौटती है, सार्वजनिक URL से नहीं। इस तरह CI या एजेंट डैशबोर्ड के बिना ऐप तैयार और चला सकता है। मशीन-पठनीय विनिर्देश <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json> पर v1.1.0 है। `/raw/manifest.json` से सूचीबद्ध `/raw/*.md` Markdown प्रति में frontmatter नहीं है।
- **`all_apps` टोकन दायरा।** एक access token अब आपके सभी मौजूदा और आगे बनने वाले ऐप पर लागू हो सकता है। किसी सीमित टोकन से ऐप बनाने पर नया ऐप उस टोकन से अपने आप जुड़ता है। `GET /token` उत्तर में `all_apps` बताता है।
- **हटाने की दो वैकल्पिक अनुमतियाँ।** `builds.delete` के साथ `apps.delete` और `keys.delete` दी जा सकती हैं; दोनों शुरू में बंद रहती हैं। सही अनुमति के बिना ऐप या कुंजी हटाने पर `403 TOKEN_PERMISSION_DENIED` मिलता है। Access token खुद केवल डैशबोर्ड से संभाले जाते हैं; API उन्हें बना, घुमा या हटा नहीं सकती।
- **बिल्ड नियंत्रण।** अपलोड और संपादन में `mandatory` चिह्न; अपलोड कार्य पूरा होने से पहले बिल्ड को जबरन `active` करने से रोकने वाला `BUILD_NOT_READY`; और प्रतिशत के साथ `enabled` से चरणबद्ध वितरण रोकना या फिर शुरू करना (`0` वितरण रोकता है)।
- **नए CLI कमांड।** `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` और `apps keystore upload|info|download|delete`। `deploy` की तरह इनके लिए `NATIVE_UPDATE_TOKEN` उपयोग होता है।

### सर्वर

- सर्वर deploy आवश्यक है: ऐप CRUD, API-कुंजी प्रबंधन, हस्ताक्षर कुंजी और keystore बैकअप की नई सार्वजनिक routes और controllers; keystore बैकअप और `all_apps` टोकन फ़्लैग की migrations; तथा `apps.delete` और `keys.delete` के लिए permission seeder दोबारा चलाना। 423 PHPUnit परीक्षण पास हुए।
