---
sidebar_position: 3
title: "CI میں OTA بنڈل تیار کریں"
description: "CI میں OTA بنڈل build، sign اور verify کریں، پھر اجازت یافتہ الگ release مرحلے سے شائع کریں۔"
keywords: [native-update CI, GitHub Actions OTA, Capacitor bundle signing]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# CI میں OTA بنڈل تیار کریں

CI job ہر commit پر شائع کیے بغیر ویب بنڈل build، sign اور verify کر سکتی ہے۔ ریلیز کا مرحلہ واضح رکھیں: کامیاب build، ڈیوائس پر بنڈل کے چلنے کا ثبوت نہیں؛ production OTA سے پہلے test channel پر آزمائیں۔

یہ رہنما GitHub Actions کی اصطلاح استعمال کرتا ہے، مگر یہی مراحل دوسرے CI runner میں بھی ہیں۔ نجی signing key، management token یا app API key repository یا build logs میں نہ رکھیں۔

## Credentials اور ان کے کام

| Credential | کون استعمال کرتا ہے | مقصد |
|---|---|---|
| نجی signing key | معتبر signing job | بنڈل ZIP پر دستخط؛ ایپ میں نہیں جاتی۔ |
| public signing key | ایپ build اور verify job | ZIP کی تصدیق اور ایپ کے initialize میں استعمال۔ |
| `NATIVE_UPDATE_TOKEN` | Release job | `native-update deploy` کی management access token۔ |
| App API key | نصب شدہ ایپ | `/v1/updates/check` کی اجازت؛ management deploy نہیں کر سکتی۔ |

نجی signing key اور management token کو CI secret store میں رکھیں۔ رسائی release job تک محدود کریں۔ `bundle verify` کی public key، مطلوبہ ایپ version میں شامل key جیسی ہو۔ Signing key بدلنے پر نئی app binary چاہیے؛ [Signing keys بدلیں](./rotate-signing-keys.md) دیکھیں۔

## Build اور تصدیق

مقامی اور CI میں ایک ہی CLI کمانڈز چلائیں۔ آپ کی ویب output `dist/`، `build/` یا `www/` ہو سکتی ہے؛ اصل ڈائریکٹری دیں۔

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

دستخط شدہ ZIP کو محدود رسائی والے build artifact کے طور پر محفوظ کریں۔ Verify مرحلہ key کا فرق یا archive کی تبدیلی پکڑتا ہے؛ ایپ کا runtime نہیں آزماتا۔

## Test channel پر شائع کریں

مقامی جانچ پاس ہونے پر `NATIVE_UPDATE_TOKEN` والی release job بنڈل اپ لوڈ کر سکتی ہے:

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

ایسی test binary نصب کریں جو signing public key پر بھروسا کرتی ہو۔ ڈیوائس پر واضح `checkForUpdate()`، `downloadUpdate()` اور `applyUpdate()` flow چلائیں۔ نیا بنڈل render ہو تو `notifyAppReady()` کال کریں۔ نصب version اور سرور کا install record دیکھیں۔ کامیاب CI job یا صرف `sync()` check، تنصیب کا ثبوت نہیں۔

## Production ریلیز

واضح release approval اور الگ محدود production management token استعمال کریں۔ صرف وہی بنڈل build یا promote کریں جو test channel پر ڈیوائس سے جانچا گیا ہو۔ Production `deploy` سے پہلے app ID، channel، version، minimum native version، signing key اور rollout دیکھیں۔ خراب بنڈل ملے تو ہوسٹڈ backend controls سے **نئی ترسیل** روکیں؛ پہلے سے نصب ڈیوائسز کو مقامی rollback یا درست ریلیز چاہیے۔

App API key کو management credential نہ بنائیں، اور پرانے `/api/v1/bundles/upload` مثالی endpoint پر ZIP POST نہ کریں۔ موجودہ CLI `deploy`، management API اور `NATIVE_UPDATE_TOKEN` استعمال کرتا ہے۔

## متعلقہ صفحات

- [CLI deploy](/reference/cli/deploy)
- [Development میں بنڈل آزمائیں](./test-bundles-locally.md)
- [خراب بنڈل سے واپسی](./roll-back-bundle.md)

## دیکھ بھال

[Native Update ٹیم](/about) اس رہنما کی دیکھ بھال کرتی ہے۔
