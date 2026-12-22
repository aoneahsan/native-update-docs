---
sidebar_position: 3
title: App Review — कॉन्फ़िगरेशन
description: AppReviewConfig की स्थानीय अनुरोध सीमाएँ, ट्रिगर नाम, विकास मोड और वेब फ़ॉलबैक URL का फ़ील्ड संदर्भ।
keywords: [AppReviewConfig, native-update review config, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — कॉन्फ़िगरेशन

`AppReviewConfig` प्लेटफ़ॉर्म की सीमा के अलावा प्लगइन की अपनी समीक्षा अनुरोध सीमाएँ तय करता है। `NativeUpdate.initialize()` में इसे `appReview` के अंदर दें।

```typescript
import type { AppReviewConfig } from 'native-update';
```

## पूरा प्रकार

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

## फ़ील्ड

### `minimumDaysSinceInstall`

प्रकार `number` (दिन), वैकल्पिक, डिफ़ॉल्ट `7`। इंस्टॉल और प्लगइन के पहले समीक्षा अनुरोध के बीच कम से कम इतने दिन हों। ऐप के उपयोग के अनुसार इसे बदला जा सकता है; शीट दिखेगी या नहीं, स्टोर फिर भी तय करेगा।

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

### `minimumDaysSinceLastPrompt`

प्रकार `number` (दिन), वैकल्पिक, डिफ़ॉल्ट `90`। प्लगइन के दो अनुरोधों के बीच न्यूनतम अंतर। इससे Apple की अलग प्रदर्शन सीमा के अंदर शीट दिखने की गारंटी नहीं मिलती।

### `minimumLaunchCount`

प्रकार `number`, वैकल्पिक, डिफ़ॉल्ट `3`। इतने ऐप लॉन्च होने के बाद ही समीक्षा माँगी जा सकती है; एक बार इंस्टॉल करके न लौटने वाले लोगों को अनुरोध नहीं जाता।

### `customTriggers`

प्रकार `string[]`, वैकल्पिक, डिफ़ॉल्ट `[]`। कॉन्फ़िगरेशन ट्रिगर नाम स्वीकार करता है, लेकिन वर्तमान नेटिव समीक्षा गेट उन्हें दर्ज या लागू **नहीं** करता। हर पात्र उपयोगकर्ता के लिए पूरे हुए तटस्थ काम के बाद `requestReview()` चलाएँ; रेटिंग या भावना से फ़िल्टर न करें।

```typescript
customTriggers: ['completed_workflow']
```

आपका ऐप सही समय पर ऐसे ट्रिगर अपने analytics या storage में दर्ज कर सकता है; प्लगइन स्वयं नहीं करता।

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

केवल `customTriggers` देने से वर्तमान नेटिव [`canRequestReview()`](./methods.md#canrequestreview) इन इवेंट का इंतज़ार नहीं करता।

### `debugMode`

प्रकार `boolean`, वैकल्पिक, डिफ़ॉल्ट `false`। `true` पर प्लगइन की स्थानीय सीमाएँ हटती हैं, पर Apple की 365 दिनों में तीन प्रदर्शन सीमा और Google का अप्रकाशित कोटा लागू रहता है। केवल विकास बिल्ड में चालू करें:

```typescript
debugMode: import.meta.env.DEV
```

### `webReviewUrl`

प्रकार `string`, वैकल्पिक पर कई प्लेटफ़ॉर्म के लिए सुझाया। नेटिव शीट उपलब्ध न होने पर, जैसे वेब, Play Services रहित Android, StoreKit रहित iOS या कियोस्क, प्लगइन यह URL नए टैब या Safari View Controller में खोलता है। अपने स्टोर के समीक्षा पेज का लिंक दें:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

## उत्पादन कॉन्फ़िगरेशन का उदाहरण

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // Call after a neutral completed task for each eligible user.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

विकास में प्लगइन की सीमाएँ हटाकर जाँचने का उदाहरण:

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning iOS समीक्षा शीट को नियंत्रित करता है
`debugMode: true` केवल **प्लगइन** की सीमाएँ हटाता है। development build में जाँच के लिए शीट दिख सकती है; TestFlight में समीक्षा अनुरोध का असर नहीं होता। उत्पादन में प्लेटफ़ॉर्म प्रदर्शन तय करता है। सफल अनुरोध को शीट दिखने का प्रमाण न मानें।
:::

<div className="nu-author-card">
यह कॉन्फ़िगरेशन प्लगइन रिपॉज़िटरी के <code>src/definitions.ts</code> से <strong>2026-05-10</strong> को मिलाया गया था। दस्तावेज़: Native Update team।
</div>
