---
sidebar_position: 5
title: "سیکیورٹی ماڈل"
description: "native-update کے خطرات کا خاکہ، ترسیل، بنڈل اور runtime کی تین حفاظتی سطحیں، ان کی حدود اور ضروری عملی احتیاطیں۔"
keywords: [native-update security model, ota threat model, capacitor secure updates, native-update certificate pinning, ota three-layer security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# سیکیورٹی ماڈل

OTA اپ ڈیٹ حساس راستہ ہے: یہ صارف کی ڈیوائس پر ایپ کے اختیارات کے ساتھ چلنے والا کوڈ پہنچاتا ہے۔ ایک خراب بنڈل قبول ہو تو بہت سی ڈیوائسز متاثر ہو سکتی ہیں۔ `native-update` میں جانچیں کئی سطحوں پر ہیں۔ یہ صفحہ بتاتا ہے کہ نظام کن خطرات سے بچاتا ہے، کن سے نہیں، اور آپ کو اسے چلانے میں کیا احتیاط کرنی ہے۔ شائع کرنے سے پہلے مکمل پڑھیں۔

## خطرات کا خاکہ

OTA میں حملہ آور کی تین اہم اقسام ہیں۔

**1. نیٹ ورک کا خاموش مشاہدہ کرنے والا۔** ISP، captive portal یا Wi-Fi پر کوئی شخص bytes دیکھ سکتا ہے، مگر ترسیل کے دوران بدل نہیں سکتا۔ دفاع: production میں ہر endpoint کے لیے HTTPS۔ iOS کا URLSession، Android کا OkHttp اور web کا fetch اس سطح کو سنبھالتے ہیں۔

**2. نیٹ ورک میں مداخلت کرنے والا۔** غلط Wi-Fi، متاثرہ CA سے درست TLS certificate رکھنے والا، یا ڈیوائس کے certificate store میں تبدیلی کرنے والا حملہ آور bytes بدل سکتا ہے۔ بنڈل کے دستخط، نجی key کے بغیر ایسی تبدیلی کو مسترد کرتے ہیں۔ اختیاری certificate pinning، certificate chain کی public keys کے مقررہ SHA-256 SPKI hashes سے TLS کو مزید چیک کرتی ہے۔

**3. متاثرہ infrastructure۔** CI secret کا leak، CDN کے اندر نقصان دہ فرد، یا متاثرہ database براہ راست bytes بدل سکتا ہے۔ بنڈل دستخط پھر بھی دفاع ہیں، بشرطیکہ نجی signing key اس storage حصے سے الگ اور محفوظ ہو۔ اعتماد کی بنیاد اسٹور ریلیز کے وقت ایپ میں شامل public key ہے۔

HTTPS پہلے درجے کا دفاع خود دیتا ہے؛ باقی دفاع signing اور اختیاری pinning کی درست ترتیب پر منحصر ہیں۔

## تین حفاظتی سطحیں

### سطح 1 — محفوظ ترسیل

Production میں HTTPS لازم ہے۔ SDK production build میں `http://` سے بنڈل لینے سے انکار کرتا ہے؛ بیک اینڈ بھی خاص development flags کے بغیر HTTP signed URLs نہیں بناتا۔ iOS App Transport Security اور Android کی network security ترتیب عام HTTP کے خلاف مزید حد لگاتی ہیں۔

Certificate pinning، HTTPS کے اوپر ہے۔ Native SDK `sha256/<base64>` SPKI pins کو معتبر TLS chain کی leaf یا intermediate public keys سے ملاتا ہے۔ اس سے نظام کے قابل قبول سمجھے certificate کو بھی مسترد کیا جا سکتا ہے اگر وہ آپ کی pin سے مختلف ہو۔ ترتیب [Certificate Pinning](/reference/sdk/security/certificate-pinning) میں ہے۔

Pinning اختیاری ہے، کیونکہ overlap کے بغیر ہر pin بدل دینے سے پرانی binaries کا رابطہ رک سکتا ہے۔ ہر hostname کے لیے موجودہ اور backup pin رکھیں۔ Intermediate CA کی pin leaf renewal کے بعد چل سکتی ہے؛ leaf pin اعتماد کی حد مزید محدود کرتی ہے۔ Rotation سے پہلے overlap طے کریں۔

### سطح 2 — بنڈل کی سالمیت

ہر بنڈل پر دو جانچیں ہیں۔ SHA-256 bytes کی ترسیل میں خرابی پکڑتا ہے۔ انہی bytes پر RSA-SHA256 دستخط بتاتے ہیں کہ ماخذ نجی key رکھنے والا تھا۔ دونوں ڈیوائس پر، بنڈل لگانے سے پہلے ہوتے ہیں۔ [بنڈل سالمیت اور دستخط](./bundle-integrity-and-signing.md) میں تفصیل ہے۔

### سطح 3 — چلنے کے وقت حفاظت

درست ترسیل والا بنڈل بھی ایپ crash کر سکتا ہے۔ `notifyAppReady()` کا اشارہ، خودکار crash rollback اور بنڈل history، خراب code سے بحالی کے لیے ہیں؛ حملہ آور کو روکنے کے لیے نہیں۔

ہر نئے بنڈل کو کامیاب آغاز پر `notifyAppReady()` کال کرنی چاہیے۔ مسلسل دو cold starts میں کال نہ آئے تو اگلے آغاز پر SDK پچھلا درست بنڈل بحال کرتا ہے۔ `notifyAppReady()` کا اپنا راستہ خراب ہو جائے تب بھی یہی واپسی ممکن ہے۔

## نظام کس سے بچاتا ہے

- متاثرہ نیٹ ورک سے غلط بنڈل کی ترسیل، سطح 1 اور 2 سے۔
- متاثرہ CDN یا storage سے غلط بنڈل، سطح 2 سے۔
- متاثرہ بیک اینڈ سے غلط بنڈل، جب تک نجی signing key محفوظ ہے۔
- آغاز پر crash کرنے والا بنڈل، سطح 3 سے۔
- پرانے بنڈل کو دوبارہ پیش کرنا؛ SDK موجودہ نصب version سے پرانا بنڈل نہیں لگاتا۔
- مدت گزرے signed download URLs؛ بیک اینڈ expiry نافذ کرتا ہے، SDK پرانا URL دوبارہ نہیں چلاتا۔
- عام download route سے دوسری ایپ تک رسائی؛ signed backend URLs متعلقہ build سے بندھے ہیں۔ البتہ ہوسٹڈ update artifacts فی الحال FilesHub میں public objects ہیں، اس لیے افشا ہوا براہ راست object URL، اس route کی access gate سے نہیں گزرتا۔
- بہت زیادہ API-key درخواستیں؛ ہر key کی ابتدائی حد 15 منٹ میں 600 درخواستیں ہے، اور route-level throttle بھی ہے۔

## نظام کس سے نہیں بچاتا

**نجی signing key کی چوری۔** CI secret manager سے key نکل جائے تو حملہ آور قابل قبول بنڈل پر دستخط کر سکتا ہے۔ HSM، محدود CI رسائی، audit logs اور ہنگامی rotation استعمال کریں؛ [Signing keys بدلیں](/how-to/rotate-signing-keys) دیکھیں۔

**Dashboard account کی چوری۔** افشا ہوا session اپنے اختیارات کے اندر builds اپ لوڈ یا فعال کر سکتا ہے۔ ہوسٹڈ سروس میں Google sign-in، [دو مرحلہ sign-in](/developers/two-step-sign-in)، حساس کاموں پر اضافی تصدیق اور admin logs ہیں۔ اپنے سرور کی admin auth آپ کو محفوظ کرنی ہوگی۔

**درست دستخط شدہ مگر نقصان دہ code۔** CI تک رسائی والا developer data نکالنے والا code بھی sign کر سکتا ہے۔ دستخط صرف ماخذ بتاتے ہیں، code کی نیت نہیں۔ ہر ریلیز کا code review، branch protection اور bundle میں جانے والے کام پر reviewers رکھیں۔

**Dependencies کی پیچیدہ supply-chain خرابی۔** نقصان دہ npm package بنڈل میں جا کر درست دستخط حاصل کر سکتا ہے۔ Lockfile اور dependency جائزہ، `npm audit` یا `yarn audit` اور متعلقہ tools الگ استعمال کریں۔

**صارف کی متاثرہ ڈیوائس۔** Rooted Android یا jailbroken iOS، ایپ کی public key یا محفوظ بنڈل بدل سکتی ہے۔ SDK عام غیر متاثرہ ڈیوائس کے keychain/keystore پر بھروسا کرتا ہے۔ مالی یا صحت کی حساس ایپس کو ضرورت کے مطابق root/jailbreak شناخت الگ شامل کرنی ہوگی۔

**تصدیق کے side-channel حملے۔** SDK عام Node `crypto`، Apple `Security` اور Java `java.security` استعمال کرتا ہے؛ مگر الگ fault-injection یا timing threat اس ماڈل میں شامل نہیں۔

**Denial of service۔** Rate limit ہے، مکمل DDoS دفاع نہیں۔ بہت زیادہ بے کار traffic کا دفاع CDN یا infrastructure پر کرنا ہوتا ہے۔

## عملی شرطیں

- نجی signing key، CI secret manager میں رکھیں؛ repository، developer machine یا chat میں نہیں۔ افشا ہو تو فوری security incident اور rotation سمجھیں۔
- `native-update.config.js` کی public key، CI private key سے متعلق ہو۔ فرق معلوم کرنے کے لیے CI میں [bundle verify](/reference/cli/bundle-verify) چلائیں۔
- ایپ کے ہر کامیاب آغاز پر `notifyAppReady()` boot path میں کال کریں، اس سے پہلے کہ کوئی غیر متعلق code crash کر سکے۔ ورنہ نئے بنڈل بار بار واپس ہو سکتے ہیں۔
- Development اور production API keys الگ رکھیں۔ Development key کو production App Store binary میں نہ بھیجیں۔
- OTA ریلیز کے بنڈلز کا بھی اسٹور ریلیز جیسا code review کریں۔ Signing key وہی sign کرتی ہے جو آپ اسے دیتے ہیں۔
- نئی اسٹور binary میں `publicKey` تبدیلی خاص احتیاط سے چیک کریں؛ غلط key اس binary کی OTA روک دے گی۔

ان شرطوں میں خرابی سے ماڈل کی حفاظت بھی کم ہوتی ہے۔

## منضبط شعبوں کے لیے نوٹ

مالی، صحت یا حکومتی ایپس پر مزید تقاضے ہو سکتے ہیں۔

**FIPS 140-2 / 140-3۔** پلگ اِن platform crypto استعمال کرتا ہے۔ مخصوص OS version اور crypto module کی FIPS validation آپ کو الگ ثابت کرنی ہوگی؛ یہ OS کی سطح کا سوال ہے۔

**SOC 2 / HIPAA audit trail۔** ہوسٹڈ سروس signing-key access، build uploads اور admin actions درج کرتی ہے۔ Audit ان ریکارڈز پر منحصر ہو تو پہلے تصدیق کریں کہ واقعی کون سی معلومات رکھی جاتی ہیں، یا اپنے سرور میں trail رکھیں۔

**بغیر عوامی انٹرنیٹ والے ماحول۔** API contract نافذ کرنے والا اپنا سرور نجی نیٹ ورک پر ہو سکتا ہے۔ SDK کے لیے `https://updates.example.com` اور `https://internal.example.lan` دونوں HTTPS سرور ہیں۔

## آگے کیا پڑھیں

- [بنڈل سالمیت اور دستخط](./bundle-integrity-and-signing.md)
- [ساخت](./architecture.md) — اعتماد کی حدود کے نقشے
- [Security API تعارف](/reference/sdk/security/overview)
- [Signing keys بدلیں](/how-to/rotate-signing-keys)
- [دو مرحلہ sign-in](/developers/two-step-sign-in)

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
