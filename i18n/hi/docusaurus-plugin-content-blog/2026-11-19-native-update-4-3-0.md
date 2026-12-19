---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Native Update 4.3.0 की रिलीज़ जानकारी: हर अपडेट जाँच अपना SDK और उसका वर्शन बताती है, इसलिए सर्वर केवल वही बिल्ड देता है जो वह SDK चला सके।"
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 को 2026-11-19 को npm पर प्रकाशित किया गया। पूरी रिलीज़ जानकारी [चेंजलॉग](/changelog) में है।

<!-- truncate -->

## [4.3.0] - 2026-11-19

अपडेट प्रोटोकॉल अब पूछने वाले SDK को पहचानता है। एक ही लाइसेंस और बैकेंड बाँटने वाले नेटिव Android, Flutter और React Native SDK के लिए आधार (`docs/protocol/CLIENT-PROTOCOL.md`)।

### जोड़ा

- हर वेब, Android और iOS जाँच `X-Client-Sdk: capacitor` तथा `X-Sdk-Version` भेजती है। सर्वर केवल इस प्लगइन से चलने वाला बिल्ड देता है। अपडेट-जाँच उत्तर में `payloadType` जोड़ा; Capacitor को केवल `web_bundle` मिलता है। CLI `deploy --payload-type <web_bundle|assets>` (डिफ़ॉल्ट `web_bundle`) और मैनेजमेंट अपलोड का `payload_type` OpenAPI 1.2.0 में है।

### सर्वर

- बिल्ड का `payload_type` दर्ज होता है। `assets` Capacitor या React Native को नहीं, और वेब बंडल नेटिव Android, Flutter या iOS को नहीं मिलता (`PAYLOAD_NOT_SUPPORTED`)। Header से पुराना क्लाइंट Capacitor माना जाता है, इसलिए मौजूदा ऐप वेब बंडल लेते रहते हैं। डिवाइस रिकॉर्ड SDK और उसका संस्करण रखता है।
