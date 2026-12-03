---
sidebar_position: 5
title: White-label लाइसेंस की जाँच
description: हर white-label deploy एक तय पते पर लाइसेंस फ़ाइल देता है। लाइसेंस कुंजी या डोमेन से उसकी स्थिति जाँचें; जाँच हमारी लाइसेंस सेवा करती है।
keywords: [verify native update license, white label license file, well-known license json, license key check]
last_update:
  date: 2026-11-13
  author: Native Update टीम
---

# White-label लाइसेंस की जाँच

[जाँच पन्ने](https://nativeupdate.aoneahsan.com/verify-license) पर लाइसेंस कुंजी या डोमेन डालें। हमारी लाइसेंस सेवा जाँच करती है।

## लाइसेंस फ़ाइल

हर white-label deploy अपने प्रत्येक डोमेन पर दो फ़ाइलें देता है:

- `/.well-known/nativeupdate-white-label-license.json`
- `/.well-known/nativeupdate-white-label-license.pdf`, सार्वजनिक प्रमाणपत्र

JSON में लाइसेंस की पहचान रहती है, ताकि डोमेन से जाँच की जा सके:

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Your company",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

Deploy करते समय हम दोनों फ़ाइलें जोड़ते हैं; आपको कुछ करने की ज़रूरत नहीं।

## जाँच में क्या दिखता है

| कुंजी से स्थिति | अर्थ |
|---|---|
| सक्रिय लाइसेंस | यह कुंजी चल रहे लाइसेंस की है |
| जारी हुआ, सेटअप जारी | भुगतान हो गया; deploy तैयार किया जा रहा है |
| रद्द | लाइसेंस अब किसी डोमेन को कवर नहीं करता |
| इस कुंजी का लाइसेंस नहीं मिला | लाइसेंस ईमेल में दी कुंजी से मिलाएँ |

| डोमेन से स्थिति | अर्थ |
|---|---|
| लाइसेंस वाला डोमेन | डोमेन सही लाइसेंस फ़ाइल देता है |
| दूसरे डोमेन का लाइसेंस | फ़ाइल का लाइसेंस इस डोमेन को कवर नहीं करता |
| लाइसेंस फ़ाइल नहीं | ऊपर दिए पते पर फ़ाइल नहीं है |
| डोमेन ने उत्तर नहीं दिया | तय समय में HTTPS उत्तर नहीं मिला |

जाँच में केवल सार्वजनिक विवरण दिखते हैं: कुंजी, ग्राहक का नाम, डोमेन, लाइसेंस का दायरा और तारीखें। ईमेल पता या मूल्य कभी नहीं।

## Deploy के भीतर

Deploy अपनी कुंजी शुरू होते समय और फिर सामने आने पर जाँचता है, किसी टाइमर पर नहीं। लाइसेंस रद्द हो या डोमेन को कवर न करे तो डैशबोर्ड पर “यह लाइसेंस सक्रिय नहीं है” और जाँच पन्ने का लिंक दिखता है। कुछ हटाया नहीं जाता। हमारी सेवा उपलब्ध न हो तो deploy चलता रहता है और अगले शुरू होने पर फिर जाँचता है।
