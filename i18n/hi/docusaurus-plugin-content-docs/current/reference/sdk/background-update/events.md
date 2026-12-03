---
sidebar_position: 4
title: Background Update — इवेंट
description: निर्धारित जाँच पूरी होने या अपडेट सूचना दिखने और इस्तेमाल होने पर निकलने वाले इवेंट।
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update background events]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — इवेंट

नेटिव background worker उपलब्धता जाँचते हैं। वे Live Update बंडल डाउनलोड, तैयार या लागू नहीं करते। ये इवेंट नेटिव कोड के अवलोकन हैं; JavaScript listener केवल ऐप का WebView और bridge चलने पर उपलब्ध होता है। ऐप बंद होने पर भी worker चल सकता है। इसलिए **background जाँच का परिणाम दर्ज करने के लिए केवल event listener पर निर्भर न रहें**। ऐप खुलने पर दोबारा जाँचें।

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

प्रकार में `checking`, `downloading` और `installing` स्थितियाँ हैं, लेकिन मौजूदा Android और iOS background worker केवल अंतिम `completed` या `failed` स्थिति भेजते हैं। उस इवेंट में `percent: 100` आता है; यह डाउनलोड की प्रगति नहीं है।

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

निदान की ज़रूरत हो तो ऐप चलते समय listener जोड़ें:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

Worker बिना WebView के चल सकता है। पिछले लॉन्च में दर्ज listener बंद ऐप में फिर नहीं बनता। तुरंत foreground परिणाम चाहिए तो `checkForUpdate()` चलाएँ; निर्धारित जाँच के लिए नेटिव सूचना इस्तेमाल करें और ऐप फिर सक्रिय होने पर स्थिति देखें।

## `backgroundUpdateNotification`

नेटिव notification manager अपडेट उपलब्ध होने की सूचना भेजते समय `shown` इवेंट देता है। ऐप bridge सक्रिय हो तो सूचना पर कार्रवाई से `tapped` या `dismissed` भी मिल सकता है। इस इवेंट का मतलब बंडल डाउनलोड होना नहीं है।

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

उस स्क्रीन पर उपलब्धता फिर जाँचें और स्पष्ट foreground डाउनलोड व लागू करने वाला प्रवाह चलाएँ। `applyUpdate()` को चुना हुआ, डाउनलोड किया हुआ बंडल चाहिए; background जाँच के बाद बिना बंडल इसे चलाना मान्य इंस्टॉल प्रवाह नहीं है। OS बंद WebView तक इवेंट पहुँचाए बिना सूचना पहुँचा सकता है, इसलिए इस listener से स्वतंत्र रूप से ऐप लॉन्च और resume सँभालें।

<div className="nu-author-card">
इवेंट का आकार <code>src/definitions.ts</code> में परिभाषित है; नेटिव व्यवहार को Android और iOS worker से <strong>2026-12-02</strong> को जाँचा गया था।
</div>
