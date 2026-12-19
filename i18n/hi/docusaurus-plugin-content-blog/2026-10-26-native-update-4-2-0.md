---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Native Update 4.2.0 की रिलीज़ जानकारी: अपडेट जाँच बिलिंग के कारण लगी रोक बताती है, साथ में ऐसा संदेश जिसे ऐप दिखा सकता है।"
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 को 2026-10-26 को npm पर प्रकाशित किया गया। 4.2.4 तक की इसकी पैच रिलीज़ नीचे हैं। पूरी रिलीज़ जानकारी [चेंजलॉग](/changelog) में है।

<!-- truncate -->

## [4.2.4] - 2026-11-19

असली Android फ़ोन पर मिले और परखे गए नेटिव सुधार। OTA वेब बंडल इन्हें नहीं ले जा सकता; उपभोक्ता ऐप को नया स्टोर या sideload बाइनरी चाहिए।

### सुधार

- `maxBundleSize` के बिना समतल `configure({ config })` पर OTA नहीं चलता था: वैकल्पिक कुंजी पर `org.json` getter त्रुटि देता था। अब वैकल्पिक फ़ील्ड null-safe पढ़े जाते हैं (ISSUE-14)।
- विफल update check को “अपडेट नहीं” समझा जाता था। अब नेटिव जाँच कारण लॉग करती और वेब की तरह `NETWORK_ERROR` अस्वीकार करती है।
- Android `applyUpdate()` डाउनलोड बंडल नहीं ढूँढ़ पाता था: `list()` बंडल को स्ट्रिंग लौटाता था, अब फिर array है; बंडल लागू होता और दोबारा डाउनलोड नहीं होता (ISSUE-15)।
- लागू बंडल का अपना `configure()` locked होने से रुकता था। एक जैसी दोहराई कॉन्फ़िगरेशन अब सफल, बदली हुई `reset()` तक अस्वीकृत (ISSUE-16)।
- हर cold start पर लागू बंडल खोता था। अब पथ Capacitor की restore जगह रखा जाता है; पुराने नेटिव बाइनरी से जुड़ा बंडल स्टोर अपडेट के बाद हटता है (ISSUE-17)।
- पुराने बंडल हमेशा रहते थे। स्वस्थ boot के बाद सक्रिय बंडल, उसका rollback लक्ष्य और नया staged डाउनलोड ही रहते हैं; `delete({ keepVersions })` सक्रिय या rollback बंडल नहीं हटाता (ISSUE-18)।
- Android और iOS समीक्षा परिणाम में प्रकारयुक्त `displayed` और `canRequest` आए; `shown` और `allowed` एक minor संस्करण तक संगतता के लिए रहे (ISSUE-11)।

## [4.2.3] - 2026-11-16

### बदलाव

- CLI `commander` 15 इस्तेमाल करता है; कमांड और विकल्प वैसे ही। बंडल Node 26.13.1 LTS पर Rollup 4.68 से बने, निर्भरताएँ नवीन स्थिर हैं। API नहीं बदला; पैकेज और CLI को Node 24.16 या नया चाहिए।

## [4.2.2] - 2026-11-04

### सुधार

- हर ऐप में “Capacitor plugin App already registered” आता था: बंडल `@capacitor/app` और `@capacitor/device` को अपने भीतर जोड़ता था। अब सभी `@capacitor/*` बाहरी हैं और दोनों optional peers हैं। API बदलाव नहीं।

### बदलाव

- CLI में `ora` 10, जिसका Node 22 न्यूनतम इस पैकेज से भी नीचे है। निर्भरताएँ नवीन स्थिर।

## [4.2.1] - 2026-10-30

### सुधार

- R8 वाले Android release build के लिए प्लगइन `consumerProguardFiles` से नियम हर उपभोक्ता ऐप तक पहुँचाता है; `minifyEnabled true` पर ऐप को अलग नियम नहीं लिखने पड़ते। पहले classpath में Google Play services न हों तो `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite` मिलता था। ऐप ने इसके लिए `-dontwarn` जोड़ा हो तो हटाएँ। API बदलाव नहीं।

## [4.2.0] - 2026-10-26

### जोड़ा

- होस्टेड सेवा योजना सीमा और grace period के बाद नई रिलीज़ रोक दे तो `checkForUpdate()` और `getLatest()` अब `held: true`, रुका `version`/`latestVersion` और `heldMessage` देते हैं। `available` `false` रहता है, इसलिए डाउनलोड नहीं होता; ऐप चाहें तो उपयोगकर्ता को संदेश दिखाए। वेब, Android, iOS तीनों में। जो सर्वर यह फ़ील्ड नहीं भेजते, वे अप्रभावित हैं।
