---
sidebar_position: 4.5
title: "کم از کم ورژن مقرر کریں"
description: "وہ سب سے پرانا ورژن مقرر کریں جسے آپ کی ایپ کا ہر پلیٹ فارم اب بھی قبول کرتا ہے۔ اس سے نیچے ایپ پہلے خود کو اپ ڈیٹ کرتی ہے، پھر اطلاع دکھاتی ہے، اور بلاک موڈ میں اپ ڈیٹ ہونے تک رک جاتی ہے۔"
keywords: [minimum app version, force update capacitor, کم از کم ورژن, لازمی اپ ڈیٹ اسکرین, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# طریقہ: کم از کم ورژن مقرر کریں

کچھ ڈیوائسز کبھی اپ ڈیٹ نہیں ہوتیں۔ اسٹور کی اپ ڈیٹ Wi-Fi کا انتظار کرتی رہتی ہے، لائیو اپ ڈیٹ بار بار ناکام ہوتی ہے، یا کوئی اسٹور کھولتا ہی نہیں۔ کم از کم ورژن انہی ڈیوائسز کے لیے ہے: وہ سب سے پرانا ورژن جسے آپ کی ایپ کا ہر پلیٹ فارم اب بھی قبول کرتا ہے۔

یہ آخری تہہ ہے۔ پہلے لائیو اپ ڈیٹس اور Play کی اِن ایپ اپ ڈیٹ کام کرتی ہیں؛ کم از کم ورژن صرف اس ڈیوائس پر اثر کرتا ہے جو ان سے پیچھے رہ گئی ہو۔ جب تک آپ اسے مقرر نہیں کرتے، ایپ میں کچھ نہیں بدلتا۔

## کم از کم ورژن سے نیچے ڈیوائس کیا کرتی ہے

| کب | کیا ہوتا ہے |
|---|---|
| کم از کم ورژن سے نیچے پہلا اسٹارٹ | ڈیوائس خود کو اپ ڈیٹ کرتی ہے: Android پر Play کی فوری اپ ڈیٹ، اور لائیو اپ ڈیٹ کی جانچ۔ اس کے لیے 10 منٹ ہوتے ہیں؛ اس کے بعد آپ کی ایپ اطلاع دکھاتی ہے۔ |
| بعد کا ہر اسٹارٹ | ڈیوائس دوبارہ کوشش کرتی ہے، اور اطلاع بتاتی ہے کہ کتنے اسٹارٹس باقی ہیں۔ |
| ان میں سے تیسرا اسٹارٹ | ڈیوائس اپنے اپ ڈیٹ لاگ کے ساتھ آپ کو اٹکنے کی ایک رپورٹ بھیجتی ہے۔ بلاک موڈ میں آپ کی ایپ پوری اسکرین بھی دکھاتی ہے جس پر ایک ہی بٹن ہوتا ہے: ابھی اپ ڈیٹ کریں۔ |
| اپ ڈیٹ ہونے کے بعد | ڈیوائس بحالی کا ایک سگنل بھیجتی ہے، اور اس کی رپورٹ میں “اپ ڈیٹ ہو گئی” نظر آتا ہے۔ |

ایپ پر واپسی کبھی اسٹارٹ نہیں گنی جاتی۔ کم از کم ورژن اسٹارٹ پر اور ایپ پر واپسی پر پڑھا جاتا ہے، صرف ڈیوائس کے آن لائن ہونے پر، اور ٹائمر پر کبھی نہیں۔ براؤزر ایکسٹینشن اسٹارٹس کے بجائے دن گنتی ہے، ڈیفالٹ 7۔ ویب ایپ کبھی کم از کم ورژن سے نیچے نہیں ہوتی، کیونکہ وہ خود اپ ڈیٹ ہو جاتی ہے۔

## 1. اطلاع اور بلاک اسکرین بنائیں

فیصلہ پلگ اِن کرتا ہے؛ اسکرین آپ کی ایپ بناتی ہے۔ `checkUpdateFloor()` ایک نتیجہ واپس کرتا ہے، اور اسکرین پر الفاظ اور رنگ آپ ہی کے رہتے ہیں۔

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### ڈیسک ٹاپ ایپس اور براؤزر ایکسٹینشنز {#desktop-and-extensions}

Tauri ایپس اور براؤزر ایکسٹینشنز کا اپنا پیکیج ہے، [`native-update-client`](https://www.npmjs.com/package/native-update-client)۔ اسے Capacitor کی ضرورت نہیں، یہ کم از کم ورژن صحیح وقت پر پڑھتا ہے اور بتاتا ہے کہ کیا دکھانا ہے۔

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

Tauri کا سیٹ اپ اور تمام اختیارات [پیکیج کے README](https://www.npmjs.com/package/native-update-client) میں ہیں۔

## 2. کم از کم ورژن مقرر کریں

ڈیش بورڈ میں ایپ کھولیں، پھر **کم از کم ورژن** ← **کم از کم ورژن مقرر کریں** پر جائیں۔ کم از کم ورژن لکھیں۔ ورژن کوڈ ورژن کے دوسرے عدد سے تجویز ہوتا ہے، اس لیے `1.16.0` کے لیے `16` آتا ہے؛ آپ کے کوڈ کسی اور طرح گنے جاتے ہوں تو اسے بدل دیں۔

ابتدا **نگرانی اور رپورٹ** سے کریں۔ تب اٹکی ہوئی ڈیوائس اطلاع دکھاتی ہے اور اپنا لاگ بھیجتی ہے، اور کچھ بلاک نہیں ہوتا۔ جب کسی پرانے ورژن کو روکنا ضروری ہو تو **نگرانی اور بلاک** چنیں۔ ٹرمینل یا CI سے:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. اٹکی ہوئی ڈیوائسز کی رپورٹس پڑھیں

**اٹکی ہوئی ڈیوائسز** میں وہ ڈیوائسز نظر آتی ہیں جو اپنے اسٹارٹس ختم ہونے کے بعد بھی کم از کم ورژن سے نیچے ہیں۔ ہر رپورٹ میں ڈیوائس کی پچھلی 50 اپ ڈیٹ کوششیں اور ان کے نتیجے، ورژن، OS اور ڈیوائس ماڈل ہوتے ہیں۔ ڈیوائس صرف ایک گمنام لیبل ہے: کوئی نام، اکاؤنٹ یا مقام نہیں بھیجا جاتا۔ ہر ایپ کے لیے دن میں زیادہ سے زیادہ ایک ای میل آتی ہے۔

## بلاک موڈ آن کرنے سے پہلے

- پہلے نیا ورژن شائع کریں۔ کم از کم ورژن آپ کی تازہ ترین ریلیز سے اوپر ہو تو وہ ڈیوائسز بھی رک جاتی ہیں جن کے پاس اپ ڈیٹ ہونے کے لیے کچھ نہیں۔
- بلاک موڈ کو اسٹور کا صفحہ چاہیے، کیونکہ اسکرین کا واحد بٹن وہی کھولتا ہے۔ Android پر اسے خالی چھوڑا جا سکتا ہے: تب ایپ کا Play صفحہ استعمال ہوتا ہے۔
- بلاک آپ کی ایپ خود نافذ کرتی ہے، اس لیے یہ مدد کا ذریعہ ہے، سیکیورٹی کی حد نہیں۔ ڈیٹا کی حفاظت کرنے والی جانچ اپنے سرور پر رکھیں۔

## یہ کن ایپس میں ہے

| ایپ | کیا چاہیے |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 یا نیا |
| Tauri اور براؤزر ایکسٹینشنز | `native-update-client` 1.0.0 یا نیا |
| Flutter، React Native اور نیٹو iOS | SDK 1.4.0 یا نیا |
| نیٹو Android | SDK 1.3.0 یا نیا |
| ویب | کچھ نہیں: ویب ایپ خود اپ ڈیٹ ہوتی ہے |

Capacitor 8 والی ایپ کو یہ Capacitor 9 کے ساتھ `native-update` 5 پر جانے سے ملتا ہے۔

## متعلقہ صفحات

- [خراب بنڈل کے اثرات روکیں اور ڈیوائس بحال کریں](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [نیٹو Android](/frameworks/native-android#update-floor) · [نیٹو iOS](/frameworks/native-ios#update-floor)

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
