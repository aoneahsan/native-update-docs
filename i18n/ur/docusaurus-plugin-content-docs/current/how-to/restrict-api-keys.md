---
sidebar_position: 8
title: "API key کو اپنی ایپ تک محدود کریں"
description: "native-update کی API key کو ویب origins، Android package اور signing certificate، اور iOS bundle ID تک محدود کریں تاکہ اسے ایپ میں محفوظ طریقے سے شامل کیا جا سکے۔"
keywords: [native-update api key restrictions, restrict api key origin, android signing cert sha256 api key, ios bundle id api key, ship api key in app, capacitor ota api key security]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# API key کو اپنی ایپ تک محدود کریں

آپ کی `nu_app_…` API key ایپ کے **اندر** رکھنے کے لیے ہے، چاہے Capacitor binary ہو یا ویب build۔ صرف اسے چھپانے کے لیے اپنا بیک اینڈ بنانے کی ضرورت نہیں۔ Dashboard میں **Apps → API Keys → Restrictions** سے ہر key کو مجاز clients تک محدود کریں۔

**بغیر پابندی** والی key ہر جگہ چلتی ہے؛ یہی ابتدائی حالت ہے اور موجودہ keys کے لیے بھی برقرار رہتی ہے۔ کوئی پابندی لگائیں تو صرف درج clients key استعمال کر سکتے ہیں؛ باقی کو `403 API_KEY_RESTRICTED` ملتا ہے۔

## Web: مجاز origins

ایپ کے عین origins درج کریں:

- `https://app.example.com` — ایک مخصوص origin۔
- `https://*.example.com` — `example.com` کے ذیلی domains، مگر اصل `https://example.com` نہیں؛ اسے الگ دیں۔
- `http://localhost:5173` — مقامی development۔
- `http://192.168.1.10:5173` — فون سے LAN پر دکھنے والا dev server۔

پابندی browser کے `Origin` header سے چیک ہوتی ہے، جسے صفحے کا JavaScript جھوٹا نہیں بنا سکتا۔ اس لیے web-origin پابندی دوسری site کو آپ کی key استعمال کرنے سے روکتی ہے۔ `/v1/*` update API براہ راست browser سے کال ہو سکتی ہے اور کھلی CORS headers بھیجتی ہے؛ اصل پابندی ہر key کی یہ جانچ ہے، CORS نہیں۔

### Scheme اور port بھی origin کا حصہ ہیں

`https://localhost`، `http://localhost:3843` اور `https://localhost:3843` **تین الگ origins** ہیں۔ جو واقعی استعمال ہوں، سب درج کریں۔ Capacitor **Android** WebView کا `Origin` عموماً `https://localhost` ہوتا ہے، مگر پلگ اِن والی Capacitor ایپ عام طور پر نیچے دی گئی Android فہرست سے ملتی ہے۔ Capacitor **iOS**، `capacitor://localhost` بھیجتا ہے؛ یہ http(s) origin نہیں، اس لیے یہاں شامل نہیں ہو سکتا۔ iOS فہرست استعمال کریں۔

### مقامی پتوں کے سوا HTTPS ضروری ہے

عوامی hosts پر صرف **HTTPS** قبول ہے۔ scheme نہ لکھیں تو `app.example.com`، `https://app.example.com` بنتا ہے۔ `http://app.example.com` مسترد ہوتا ہے؛ key غیر محفوظ عوامی صفحے تک محدود نہیں کی جا سکتی۔

عام `http` صرف مقامی پتوں پر قبول ہے:

- `localhost` اور اس کے `*.localhost` ذیلی domains؛
- loopback، private اور link-local IPs: `127.0.0.1`، `10.x.x.x`، `172.16–31.x.x`، `192.168.x.x`، `169.254.x.x`، `[::1]`، `fc00::/7`، `fe80::/10`۔

**عوامی** IP، مثلاً `203.0.113.5` یا `[2606:4700::1111]`، کو بھی HTTPS چاہیے۔

### براؤزر ایکسٹینشنز {#browser-extensions}

ایکسٹینشن اپنے ہی اوریجن سے API کو کال کرتی ہے۔ اسے اسی فہرست میں شامل کریں:

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — Chrome یا Edge کی ایک ایکسٹینشن، اس کی 32 حروف کی id سے۔ ہر اسٹور آپ کی ایکسٹینشن کو الگ id دیتا ہے، اس لیے ہر اسٹور کے لیے ایک اندراج شامل کریں۔
- `moz-extension://*` — Firefox کی تمام ایکسٹینشنز۔ Firefox ہر انسٹال کو بے ترتیب پتا دیتا ہے، اس لیے کلید صرف آپ کی ایکسٹینشن تک محدود نہیں کی جا سکتی۔

API کا پتا `host_permissions` میں نہ رکھیں۔ اس اجازت کے ساتھ Chrome `GET` درخواستوں میں `Origin` نہیں بھیجتا، اور محدود کلید `403` لوٹاتی ہے۔ API کے CORS ہیڈرز پہلے ہی ایکسٹینشنز کو کال کرنے دیتے ہیں۔

## Android: مجاز ایپس

ایپ کا **package name** اور **signing certificate fingerprints** درج کریں۔ `keytool` سے حاصل کریں:

```bash
# From your keystore:
keytool -list -v -keystore my-release.keystore -alias my-alias
# …or print a specific certificate file:
keytool -list -printcert -file cert.pem
```

**SHA-256**، اور چاہیں تو SHA-1، والی سطریں نقل کریں۔ colons اور spaces خود ہٹا دیے جاتے ہیں۔

:::tip دونوں certificates شامل کریں
Google Play سے ایپ ملتی ہے تو **upload key** اور **Play App Signing** certificate دونوں درج کریں (Play Console → ایپ → Test and release → App integrity)۔ Google ایپ کو Play Signing key سے دوبارہ دستخط کرتا ہے؛ اصل تنصیبات اسی certificate کے ساتھ آتی ہیں۔
:::

صرف package name والی entry، fingerprints کے بغیر، قبول ہوتی ہے مگر کمزور ہے؛ dashboard اسے نشان زد کرتا ہے۔ اس نام کا package ظاہر کرنے والی کوئی بھی ایپ مل سکتی ہے۔

## iOS: مجاز ایپس

ایپ کا **bundle identifier** درج کریں، مثلاً `com.example.app`۔ team id خالی رکھیں؛ پلگ اِن فی الحال `X-Ios-Team-Id` نہیں بھیجتا۔

## پلگ اِن کا مطلوبہ version

Android اور iOS پابندیاں ایپ کے بھیجے شناختی headers پر منحصر ہیں، جو صرف **native-update ≥ 3.2.0** میں موجود ہیں۔ پرانے version کی ایپ شناخت نہیں بھیجتی؛ Android/iOS پابندی لگانے پر وہ **بلاک** ہوگی، جب تک ≥ 3.2.0 کے ساتھ دوبارہ build نہ ہو۔ Web origin پابندیاں ہر version پر چلتی ہیں۔

پلگ اِن اپنے update checks پر headers خود لگاتا ہے۔ **اپنی** update-check fetch بناتے ہوں تو پہلے شناخت لیں:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
// id = { platform, packageName?, certSha256?, certSha1?, bundleId? }
const headers: Record<string, string> = { 'X-API-Key': apiKey };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

## پابندیوں کی حفاظت اور حد

- **Web origin کی جانچ مضبوط ہے۔** Browser اسے نافذ کرتا ہے؛ صفحے کا JS اسے جھوٹا نہیں بنا سکتا۔
- **Android/iOS شناختی headers خود client بتاتا ہے؛ یہ cryptographic attestation نہیں۔** یہ عام key reuse اور quota abuse روکتے ہیں، مگر پختہ حملہ آور `curl` سے وہ headers دوبارہ بھیج سکتا ہے۔ سخت device attestation کے لیے Play Integrity یا App Attest الگ شامل کریں۔
- Key محدود کرنے سے allowlist ظاہر نہیں ہوتی۔ مسترد درخواست کو عمومی `API_KEY_RESTRICTED` وجہ اور اپنا دیکھا ہوا origin/package ہی ملتا ہے۔

## تصدیق

محفوظ کرنے کے بعد dashboard کی API Keys جدول میں amber **Unrestricted** کے بجائے خلاصہ، مثلاً `2 origins · 1 Android · 1 iOS`، دکھتا ہے۔ درخواست مسترد ہو تو **Blocked requests** شمار بھی ظاہر ہوتا ہے۔ ≥ 3.2.0 build شائع کرکے اپنی اصل ایپ سے update check کی کامیابی دیکھیں؛ غیر درج origin یا ایپ سے `curl` پر `403` ملنا چاہیے۔
