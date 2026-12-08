---
sidebar_position: 2
title: App Review — तरीके
description: requestReview और canRequestReview की सिग्नेचर, ReviewResult व CanRequestReviewResult के फ़ील्ड और सही उपयोग क्रम।
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update app review methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — तरीके

दो तरीके और दो परिणाम प्रकार। सिग्नेचर प्लगइन के `src/definitions.ts` से हैं:

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

यह हल्की प्रारंभिक जाँच है: [कॉन्फ़िगरेशन](./config.md) में प्लगइन की अपनी सीमाएँ अभी समीक्षा अनुरोध की अनुमति देती हैं या नहीं। यह प्लेटफ़ॉर्म से नहीं पूछता कि शीट सचमुच दिखेगी या नहीं। परिणाम [`CanRequestReviewResult`](#canrequestreviewresult) है।

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

`canRequest: false` पर `reason` बताता है कि कौन-सी शर्त रुकी:

- `'minimumDaysSinceInstall'`: इंस्टॉल के बाद पर्याप्त दिन नहीं हुए।
- `'minimumDaysSinceLastPrompt'`: पिछले अनुरोध के बाद पर्याप्त दिन नहीं हुए।
- `'minimumLaunchCount'`: ऐप पर्याप्त बार नहीं खुला।
- `'platformNotSupported'`: प्लेटफ़ॉर्म नेटिव शीट नहीं दिखा सकता, जैसे डेस्कटॉप वेब।

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

iOS पर `SKStoreReviewController.requestReview` और Android पर `ReviewManager.launchReviewFlow` चलाकर नेटिव समीक्षा अनुरोध करता है। उपयोगकर्ता को शीट दिखेगी या नहीं, प्लेटफ़ॉर्म तय करता है; दोनों API यह जानकारी नहीं देते। परिणाम [`ReviewResult`](#reviewresult) है। नेटिव `shown` और संगतता नाम `displayed` केवल प्लेटफ़ॉर्म कॉल पूरा होने का संकेत हैं, शीट दिखने का प्रमाण नहीं।

Play Services या StoreKit न हों तो `REVIEW_NOT_SUPPORTED`, और प्लगइन की सीमा रोके तो `CONDITIONS_NOT_MET` त्रुटि आ सकती है।

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### कहाँ चलाएँ

हर पात्र उपयोगकर्ता के लिए तटस्थ, पूरे हुए काम के बाद चलाएँ; रेटिंग या भावना के आधार पर चयन न करें:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// After a completed task, regardless of the user's rating or sentiment:
void maybeAskForReview().catch(() => {}); // review never blocks the task UI
```

महत्त्वपूर्ण काम के बीच समीक्षा कॉल का इंतज़ार न करें। त्रुटि पकड़ें, ताकि समीक्षा अनुरोध असफल होने पर पूरा हुआ काम न रुके।

## परिणाम प्रकार

### `ReviewResult` {#reviewresult}

| फ़ील्ड | प्रकार | ज़रूरी | अर्थ |
|---|---|---|---|
| `displayed` | `boolean` | हाँ | प्लेटफ़ॉर्म कॉल बिना त्रुटि लौटे तो best-effort `true`; शीट दिखने की पुष्टि नहीं। |
| `shown` | `boolean` | नेटिव | वही best-effort अर्थ वाला नेटिव फ़ील्ड; उपलब्ध हो तो पहले इसे देखें। |
| `error` | `string` | नहीं | कॉल असफल होने पर पढ़ने योग्य त्रुटि। |
| `reason` | `string` | नहीं | `displayed: false` का कारण; नीचे `CanRequestReviewResult.reason` वाले मान। |

### `CanRequestReviewResult` {#canrequestreviewresult}

| फ़ील्ड | प्रकार | ज़रूरी | अर्थ |
|---|---|---|---|
| `canRequest` | `boolean` | हाँ | प्लगइन की सभी स्थानीय सीमाएँ अनुमति दें तो `true`। |
| `allowed` | `boolean` | नेटिव | उसी गेट का नेटिव फ़ील्ड; उपलब्ध हो तो पहले इसे देखें। |
| `reason` | `string` | नहीं | अनुमति न होने पर रुकी शर्त की पहचान। |

## आम त्रुटियाँ

| कोड | कब | क्या करें |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Services नहीं, StoreKit नहीं, या `webReviewUrl` रहित वेब | ब्राउज़र में `webReviewUrl` खोलने का फ़ॉलबैक दें। |
| `CONDITIONS_NOT_MET` | प्लगइन की सीमा रोकती है | चुपचाप छोड़ दें; सीमा का सम्मान करें। |
| `QUOTA_EXCEEDED` | किसी प्लेटफ़ॉर्म का आंतरिक कोटा पूरा | चुपचाप छोड़ दें; कोटा बाद में रीसेट होगा। |

पूरा कोड सेट [त्रुटि कोड संदर्भ](../security/error-codes.md) में है।

<div className="nu-author-card">
तरीकों का संदर्भ प्लगइन रिपॉज़िटरी के <code>src/definitions.ts</code> से <strong>2026-05-10</strong> को मिलाया गया था। दस्तावेज़: Native Update team।
</div>
