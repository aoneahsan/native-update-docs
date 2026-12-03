---
sidebar_position: 1
title: "آپ کی پہلی OTA اپ ڈیٹ"
description: "Test channel پر دستخط شدہ ویب بنڈل شائع کریں، پھر Capacitor 9 ڈیوائس پر چیک، ڈاؤن لوڈ، نفاذ اور تصدیق کریں۔"
keywords: [native-update tutorial, Capacitor 9 OTA, first live update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# آپ کی پہلی OTA اپ ڈیٹ

اس رہنما میں test build تک ایک ویب تبدیلی OTA پہنچائیں گے۔ آپ کو چلتی Capacitor 9 ایپ، Android یا iOS test ڈیوائس، اور [ہوسٹڈ Native Update سروس](https://nativeupdate.aoneahsan.com) کا account چاہیے۔ Update server HTTPS پر ہونا چاہیے۔ پورا سلسلہ صارفین تک پہنچانے سے پہلے test channel پر آزمائیں۔

## 1. ایپ اور signing key تیار کریں

پلگ اِن نصب کرکے native پروجیکٹ sync کریں:

```bash
yarn add native-update
npx cap sync
```

RSA keypair repository سے باہر بنائیں۔ Private key بنڈلز پر دستخط کرتی ہے؛ ایپ کو صرف public key ملتی ہے:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

ہوسٹڈ ڈیش بورڈ میں ایپ بنائیں اور سرور کا جاری کردہ `app_id` UUID اور ڈیوائس جانچ کے لیے **ایپ API کلید** محفوظ کریں۔ یہ UUID، `capacitor.config.ts` میں مقامی پیکیج شناخت کنندہ سے مختلف ہے۔ CLI سے deploy کے لیے الگ **management access token** بنائیں اور shell یا secret store کے ذریعے `NATIVE_UPDATE_TOKEN` دیں۔ کسی token کو دستاویزی مثال میں یا نجی کلید کو repository میں نہ رکھیں۔

## 2. ایپ کے آغاز میں ایک بار initialize کریں

`PluginInitConfig` کی fields براہ راست دیں۔ ہوسٹڈ server URL میں `/api` شامل ہے؛ SDK آگے `/v1/updates/check` لگاتا ہے۔

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Build ماحول میں `VITE_NATIVE_UPDATE_PUBLIC_KEY` کو PEM متن دیں۔ App API key ایک ایپ سے متعلق ہے؛ dashboard میں اسے مجاز origins یا app identities تک محدود کریں۔ [API key محدود کرنے کا رہنما](/how-to/restrict-api-keys) دیکھیں۔

ایپ کامیابی سے render ہو تو `notifyAppReady()` کال کریں۔ نیا لگایا بنڈل صحت مند آغاز کی تصدیق مانگتا ہے؛ بار بار غیر تصدیق شدہ cold starts rollback چلا سکتے ہیں۔

## 3. Build، دستخط، تصدیق اور deploy

ویب ایپ کا build بنائیں، پھر ایپ پروجیکٹ سے CLI چلائیں:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Management token، `deploy` کو اجازت دیتا ہے؛ app API key ڈیوائس checks کو۔ مقامی دستخط کی کامیاب جانچ keys اور archive کا میل ثابت کرتی ہے، مگر ڈیوائس پر آزمائش پھر بھی ضروری ہے۔

## 4. ڈیوائس کا راستہ آزمائیں

`test` channel والی test binary نصب کریں۔ ایپ کے UI میں مناسب وقت پر واضح foreground flow چلائیں:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

نئے بنڈل کے پہلے کامیاب render پر `NativeUpdate.notifyAppReady()` کال کریں۔ دکھائی دینے والا ایپ version اور ہوسٹڈ dashboard کا install record دیکھیں۔ Android پر `adb logcat`، iOS پر Xcode device logs دیکھیں۔ Native پلیٹ فارم پر `sync()` صرف دستیابی چیک کرتا ہے؛ اوپر کے download اور apply calls کی جگہ نہیں لیتا۔

اپ ڈیٹ نہ ملے تو app ID، channel، API key پابندیاں، کم از کم native version اور بنڈل کا نصب version سے نیا ہونا چیک کریں۔ تصدیق ناکام ہو تو binary کی public key کو `bundle sign` کی private key سے ملائیں۔ مسئلہ درست ہونے تک test channel production سے الگ رکھیں۔

## اگلے مراحل

- [فوری آغاز](/getting-started/quick-start) — event listeners اور نفاذ کا وقت۔
- [ریلیز سے پہلے بنڈل آزمائیں](/how-to/test-bundles-locally) — ناکامی اور rollback کی آزمائش۔
- [Live Update methods](/reference/sdk/live-update/methods) — method signatures۔

## دیکھ بھال

[Native Update ٹیم](/about) اس رہنما کی دیکھ بھال کرتی ہے۔
