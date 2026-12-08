---
sidebar_position: 3
title: अपडेट कब लागू करें
description: Native Update बंडल को तुरंत या अगली शुरुआत पर लागू करने के तरीके और बैकग्राउंड जाँच की सीमा समझें।
keywords: [native-update update timing, capacitor OTA next start, applyUpdate, downloadUpdate, background update checks]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# अपडेट कब लागू करें

Native Update बंडल की जाँच, डाउनलोड और लागू करने को अलग चरणों में रखता है। Android और iOS पर `sync()` उपलब्ध रिलीज़ जाँचता है; वह इसे डाउनलोड या लागू नहीं करता। `checkForUpdate()` से अपडेट मिलने के बाद उसे कब लगाना है, यह आपका ऐप तय करता है।

## इंस्टॉल करने के दो समर्थित तरीके

| तरीका | अपडेट मिलने के बाद SDK कॉल | उपयोगकर्ता को क्या दिखेगा |
|---|---|---|
| अभी लागू करें | `downloadUpdate()`, फिर `applyUpdate(bundle.bundleId)` | WebView नए बंडल के साथ फिर लोड होगा। मेमोरी में मौजूद स्थिति खो जाएगी। |
| अगली शुरुआत पर लागू करें | `downloadUpdate()`, फिर `set({ ...bundle, applyOn: 'next-start' })` | मौजूदा सत्र चलता रहेगा; अगली बार ऐप पूरी तरह शुरू होने पर नया बंडल लोड होगा। |

अधिकतर ऐप के लिए अगली शुरुआत वाला तरीका सहज है। डाउनलोड के दौरान प्रगति दिखाएँ और साफ़ बताएँ कि नया संस्करण कब खुलेगा। उपयोगकर्ता ने “अभी अपडेट करें” चुना हो या ज़रूरी सुधार हो तो डाउनलोड और जाँच पूरी होने के बाद तुरंत लागू करें। रीलोड से खो सकने वाला काम पहले सहेज लें।

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

डाउनलोड किए बंडल को इसी सत्र में लागू करने के लिए, उपयोगकर्ता को परिणाम बताने के बाद `set()` की जगह `await NativeUpdate.applyUpdate(bundle.bundleId)` चलाएँ।

## `updateStrategy` क्या करता है

कॉन्फ़िगरेशन टाइप में `updateStrategy` है। पुराने उदाहरणों में `on-app-resume` या `manual` जैसे मान दिख सकते हैं। वर्तमान Android और iOS `sync()` में ये अलग-अलग प्लेटफ़ॉर्म पर अपने आप इंस्टॉल करने की नीति नहीं हैं। रिलीज़ को डाउनलोड, तैयार या लागू करने के लिए `updateStrategy` पर निर्भर न रहें। ऊपर दी स्पष्ट कॉल इस्तेमाल करें और अपने ऐप में उनका समय जाँचें।

## बैकग्राउंड जाँच

`enableBackgroundUpdates()` ऑपरेटिंग सिस्टम की सीमाओं में अपडेट जाँच शेड्यूल करता है। वर्तमान Android और iOS बैकग्राउंड वर्कर उपलब्धता बताते हैं; `autoInstall` सेट होने पर भी Live Update बंडल पहले से डाउनलोड नहीं करते। ऐप शुरू या फिर सक्रिय होने पर अग्रभूमि जाँच और उसके बाद डाउनलोड व लागू करने का निर्णय उपयोगी रहता है।

## व्यावहारिक क्रम

1. ऐप खुलने या फिर सक्रिय होने पर `checkForUpdate()` चलाएँ।
2. रिलीज़ मिले तो उचित अपडेट संदेश या प्रगति दिखाएँ।
3. `downloadUpdate()` से डाउनलोड करें।
4. बाद में बदलने के लिए `set({ ...bundle, applyOn: 'next-start' })`, या अपेक्षित तत्काल रीलोड के लिए `applyUpdate()` इस्तेमाल करें।
5. नया ऐप सफलतापूर्वक रेंडर होने पर `notifyAppReady()` बुलाएँ, ताकि असफल शुरुआत के बाद रोलबैक स्वस्थ शुरुआत से अलग पहचाना जा सके।

पूरे क्रम के लिए [OTA अपडेट कैसे काम करते हैं](./how-ota-updates-work.md), [Live Update मेथड](/reference/sdk/live-update/methods) और [Background Update परिचय](/reference/sdk/background-update/overview) देखें।

## रखरखाव

`native-update` और यह पेज [Native Update टीम](/about) संभालती है।
