---
sidebar_position: 7
title: "اپ ڈیٹس کی خرابی تلاش کریں"
description: "native-update کی عام خرابیوں کی جانچ: اپ ڈیٹ نہ ملنا، ڈاؤن لوڈ ناکام ہونا، تنصیب مسترد ہونا، crash کے بعد واپسی اور ڈیش بورڈ میں فرق؛ حقیقی SDK methods کے ساتھ۔"
keywords: [native-update troubleshooting, capacitor ota not working, update not detected, download fails, rollback after update, native-update debug]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# طریقہ: اپ ڈیٹس کی خرابی تلاش کریں

اوپر سے نیچے چلیں۔ «اپ ڈیٹ نہیں چل رہی» کی زیادہ تر اطلاعات میں چینل یا ایپ ID مختلف ہوتی ہے؛ پلگ اِن کی خرابی نہیں۔

## اپ ڈیٹ نہیں ملتی

1. **چینل اپ لوڈ سے ملنا چاہیے۔** ڈیوائس ایک ہی چینل چیک کرتی ہے؛ build اسی چینل میں فعال ہونی چاہیے۔

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **ایپ ID اور API کلید ڈیش بورڈ کی ایپ سے ملیں۔** دوسری ایپ کی کلید پر اپ ڈیٹ نہیں ملتی یا `401` آتا ہے۔
3. **نئے بنڈل کا ورژن** ڈیوائس کے موجودہ ورژن سے اوپر ہو۔ برابر یا پرانا ورژن کبھی پیش نہیں ہوتا۔
4. **ترسیل کا فیصد:** مرحلہ وار ترسیل میں موجودہ فیصد سے باہر ڈیوائس درست طور پر `UP_TO_DATE` دیکھتی ہے۔ اسے شامل کرنے کے لیے ڈیش بورڈ میں فیصد بڑھائیں۔
5. **Network درخواست براہِ راست دیکھیں۔** SDK، `X-API-Key`، `X-Device-ID`، `X-Current-Version` اور `X-Platform` headers کے ساتھ `GET {serverUrl}/v1/updates/check?channel=…` بھیجتا ہے:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   یہاں `{"available": false}` کا مطلب بیک اینڈ کے پاس اس چینل پر نیا بنڈل نہیں؛ ایپ کے بجائے اپ لوڈ درست کریں۔

## ڈاؤن لوڈ ناکام ہوتا ہے

1. **پیش رفت اور حالت کے events دیکھیں**؛ ڈاؤن لوڈ سے متعلق یہی events ہیں:

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **Checksum مختلف ہو تو تنصیب جان بوجھ کر رکتی ہے۔** اسی artifact کو بار بار چلانے کے بجائے بنڈل دوبارہ بنا اور اپ لوڈ کریں۔
3. **Production میں HTTPS لازم ہے۔** سادہ `http` والا `downloadUrl` مسترد ہوتا ہے۔ بنڈل HTTPS سے دیں۔
4. **غیر مستحکم نیٹ ورک:** سرور بار بار چیک کرنے کے بجائے ناکام ڈاؤن لوڈ وقفے کے ساتھ دوبارہ کریں:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## تنصیب ناکام یا مسترد ہوتی ہے

1. **بنڈل کی واضح جانچ** کریں، خصوصاً دستخط یا checksum کی خرابی میں:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **دستخط کی تصدیق:** `liveUpdate.publicKey` کی عوامی کلید اسی نجی کلید کے جوڑے سے ہو جس سے بنڈل پر دستخط ہوئے۔ کلید بدل رہے ہوں تو [دستخطی کلیدیں گھمائیں](/how-to/rotate-signing-keys) پڑھیں۔
3. **`minNativeVersion` شرط:** بیک اینڈ ایسے بنڈلز مسترد کرتا ہے جنہیں ڈیوائس سے نئی native binary چاہیے۔ پہلے اسٹور اپ ڈیٹ جاری کریں۔

## اپ ڈیٹ کے بعد ایپ crash ہوتی ہے

1. **ہر کامیاب آغاز پر `notifyAppReady()` کال کریں۔** اس کے بغیر پلگ اِن نئے بنڈل کو خراب سمجھ کر خود پچھلا بحال کرتا ہے:

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **دستی بحالی:** `await NativeUpdate.reset()` ڈیوائس کو ایپ کے اصل بنڈل پر واپس لاتا ہے؛ `NativeUpdate.list()` اور `NativeUpdate.set(bundle)` سے مخصوص ڈاؤن لوڈ بنڈل دوبارہ فعال کریں۔
3. مکمل طریقہ (خودکار، سرور پر اور فی ڈیوائس): [خراب بنڈل کے اثرات روکیں](/how-to/roll-back-bundle)۔

## ڈیش بورڈ کی جانچ

- **Build «Processing» پر رکی ہے:** اپ لوڈ کی تیاری مکمل نہیں؛ مستقل ایسی رہے تو دوبارہ اپ لوڈ کریں۔
- **Build ڈیوائس تک نہیں پہنچتی:** بالترتیب چینل، ایپ ID، فعال حالت اور ترسیل کا فیصد چیک کریں۔
- **سائن اِن میں مسئلہ:** ڈیش بورڈ Google sign-in استعمال کرتا ہے؛ اس ڈومین کی cookies صاف کریں یا private window آزمائیں۔

## Debug logs

پلگ اِن initialize کرتے وقت development میں تفصیلی logs فعال کریں:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

پھر حقیقی inspection methods سے موجودہ حالت دیکھیں:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## پلیٹ فارم کی باتیں

- **iOS review prompts** پر Apple کی حدیں ہیں۔ `requestReview()` حقیقی ڈیوائس پر آزمائیں؛ `result.shown` (یا مطابقتی `displayed`) درخواست مکمل ہونے کو بتاتا ہے، sheet ظاہر ہونے کو نہیں۔
- **Android Play in-app updates** (`getAppUpdateInfo()`، `performImmediateUpdate()` وغیرہ) کے لیے ایپ Play Store سے Play Services والی ڈیوائس پر نصب ہونی چاہیے۔
- **iOS background updates** کے لیے Background App Refresh فعال اور Xcode میں background capability چاہیے۔

## پھر بھی مسئلہ ہے؟

پلگ اِن ورژن، پلیٹ فارم اور OS ورژن، `sync()` کا status اور `updateStateChanged` events جمع کرکے [رابطہ صفحے](https://nativeupdate.aoneahsan.com/contact) سے ہمیں بھیجیں۔
