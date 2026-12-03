---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Native Update 4.0.0 की रिलीज़ जानकारी: वास्तविक delta वितरण, Capacitor 8, नए toolchain नियम, RSA-SHA256 हस्ताक्षर और लॉक की गई configuration।"
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0 को 2026-08-05 को npm पर प्रकाशित किया गया। पूरा इतिहास [चेंजलॉग](/changelog) में है।

<!-- truncate -->

## [4.0.0] - 2026-08-05

### जोड़ा गया

- **वास्तविक delta वितरण।** आधिकारिक सर्वर पिछले तीन संगत सक्रिय बिल्ड से निश्चित `NUDELTA/1` copy/literal पैच बनाता है। वह केवल ऐसे पैच रखता है जो पूरे लक्ष्य archive के 85% से छोटे हों और अपडेट-जाँच उत्तर में उन्हें बताता है। Web, Android और iOS पैच का चेकसम, स्रोत चेकसम, operation सीमाएँ, लक्ष्य आकार और अंतिम लक्ष्य चेकसम जाँचते हैं। कोई भी जाँच विफल हो तो हस्ताक्षरित पूरा बंडल लिया जाता है।
- इस रिलीज़ में प्लगइन, वेबसाइट, Laravel सर्वर, Android, iOS, CLI, उदाहरण, निर्भरता जाँच, प्रकाशित artifact और source-map निषेध के लिए GitHub Actions gates सक्रिय थे।
- केंद्रित TypeScript delta और Laravel reconstruction तथा signed-download परीक्षण जोड़े गए। सर्वर के 426 परीक्षण (1,253 assertions) और Android प्लगइन के 83 परीक्षण पास हुए।

### बदलाव

- Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, compile/target SDK 36, Gradle 8.14.5 और monorepo के हर भाग में समर्थित निर्भरताएँ आवश्यक हुईं।
- Wire format और सभी verifiers को सर्वर signer से मेल खाते `RSA-SHA256` (SHA-256 के साथ RSASSA-PKCS1-v1_5) पर एक किया गया। RSA-PSS/ECDSA fallback के गलत दावे हटाए गए।
- आरंभ होने के बाद configuration नहीं बदलती। `setUpdateUrl()` अप्रचलित no-op है; लॉक की गई सेटिंग बदलने के लिए `reset()` के बाद नया `initialize()`/`configure()` चलाना पड़ता है।
- Android संवेदनशील configuration के लिए अब अप्रचलित EncryptedSharedPreferences के बजाय non-exportable Android Keystore AES-256-GCM कुंजी उपयोग करता है। iOS Keychain प्रविष्टियाँ केवल उसी डिवाइस की हैं।
- वापस दिखाए जा सकने वाले API/access-token secrets के reveal endpoints केवल POST स्वीकार करते हैं, rate limit और audit लागू करते हैं तथा no-store headers भेजते हैं। Keystore बदलने से पहले ZIP की बनावट जाँची जाती है और पुराने निजी object को हटाने से पहले नया अपलोड किया जाता है।

### सुधार

- Native bridge के return/argument आकार में अंतर, छूटे हुए iOS bridge methods, दो बार पूरा होने वाले initialization calls, न चलने वाले background helpers, नकली worker उत्तर, download cancellation tracking, boot पर signed ZIP हटना और HTTPS/host/path जाँच में असंगति सुधारी गई।
- PayPal subscription योजना में बदलाव अब vendor का समर्थित revise operation चलाता है।
- प्रकाशित उदाहरण और marketing snippets अब सही पैकेज नाम, v4 configuration, signed manifest fields, delta-aware download helper और Capacitor 8 API उपयोग करते हैं।

### सर्वर deploy आवश्यक

- `2026_08_05_000001_create_delta_patches_table.php` लागू करें, Laravel cache फिर बनाएँ, OPcache के लिए आवश्यकता हो तो PHP-FPM दोबारा शुरू करें और `/api/version` में `2026.08.05.1` जाँचें।
