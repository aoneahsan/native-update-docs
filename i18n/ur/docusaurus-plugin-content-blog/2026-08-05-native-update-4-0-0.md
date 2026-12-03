---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Native Update 4.0.0 کے ریلیز نوٹس: حقیقی delta ترسیل، Capacitor 8 اور موجودہ toolchain کی شرائط، RSA-SHA256 دستخط اور مقفل ترتیب۔"
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0، 5 اگست 2026 کو npm پر شائع ہوا۔ تمام ریلیز کی تاریخ [تبدیلیوں کی فہرست](/changelog) میں ہے۔

<!-- truncate -->

## [4.0.0] - 2026-08-05

### اضافہ

- **حقیقی delta ترسیل۔** اصل بیک اینڈ پچھلی تین مطابقت رکھنے والی فعال builds سے deterministic `NUDELTA/1` copy/literal patches بناتا ہے۔ صرف وہ patches محفوظ ہوتے ہیں جو مکمل target archive کے 85% سے چھوٹے ہوں؛ اپ ڈیٹ چیک کے موجودہ جواب میں ان کی اطلاع دی جاتی ہے۔ Web، Android اور iOS patch checksum، source checksum، operations کی حدود، target size اور آخری target checksum چیک کرتے ہیں۔ ناکامی پر مکمل دستخط شدہ بنڈل لیا جاتا ہے۔
- پلگ اِن، ویب سائٹ، Laravel بیک اینڈ، Android، iOS، CLI، مثالوں، dependency audits، اشاعتی artifact جانچ اور source maps نہ بنانے کی پالیسی کے لیے فعال GitHub Actions gates۔
- TypeScript میں delta کے مخصوص tests اور Laravel میں reconstruction اور signed download tests؛ بیک اینڈ میں اب 426 کامیاب tests (1,253 assertions)، اور Android پلگ اِن کے 83 tests ہیں۔

### تبدیلیاں

- Capacitor 8، Node.js 24.16+، Java 21، Android API 26+، Android compile/target SDK 36، Gradle 8.14.5 اور monorepo کے ہر حصے میں موجودہ معاونت یافتہ dependencies ضروری ہوئیں۔
- wire format اور تمام verifiers کو بیک اینڈ signer کے مطابق `RSA-SHA256` (SHA-256 کے ساتھ RSASSA-PKCS1-v1_5) پر یکساں کیا گیا۔ RSA-PSS/ECDSA fallback کے غلط دعوے ہٹائے گئے۔
- initialization کے بعد ترتیب تبدیل نہیں ہو سکتی۔ `setUpdateUrl()` ایک deprecated no-op رہا؛ مقفل ترتیبات بدلنے کے لیے `reset()` اور پھر نیا `initialize()`/`configure()` درکار ہے۔
- Android کی حساس ترتیب اب پرانے EncryptedSharedPreferences کے بجائے Android Keystore کی ناقابلِ برآمد AES-256-GCM کلید استعمال کرتی ہے۔ iOS Keychain اندراج صرف اسی ڈیوائس کے لیے ہیں۔
- دوبارہ حاصل کی جا سکنے والی API اور access-token خفیہ قدروں کے reveal endpoints صرف POST قبول کرتے ہیں، ان پر rate limit اور audit ہے، اور `no-store` headers لوٹاتے ہیں۔ Keystore بدلتے وقت ZIP ساخت جانچی جاتی ہے اور پرانا نجی object حذف کرنے سے پہلے نیا اپ لوڈ ہوتا ہے۔

### درستگی

- Native bridge کے جواب اور arguments میں فرق، چھوٹے ہوئے iOS bridge methods، دو بار resolve ہونے والی initialization calls، ناکارہ background helpers، جعلی worker responses، ڈاؤن لوڈ منسوخ ہونے کی tracking، آغاز پر دستخط شدہ ZIP حذف ہونا، اور HTTPS/host/path جانچ میں عدم یکسانیت درست ہوئی۔
- PayPal subscription پلان بدلنے کے لیے اب provider کا معاونت یافتہ revise operation استعمال ہوتا ہے۔
- شائع شدہ مثالوں اور marketing snippets میں اصل پیکیج نام، v4 ترتیب، signed manifest fields، delta-aware download helper اور Capacitor 8 APIs استعمال ہوتی ہیں۔

### بیک اینڈ کی تعیناتی ضروری تھی

- `2026_08_05_000001_create_delta_patches_table.php` لاگو کریں، Laravel caches دوبارہ بنائیں، OPcache کے لیے ضرورت ہو تو PHP-FPM دوبارہ شروع کریں، اور تصدیق کریں کہ `/api/version`، `2026.08.05.1` لوٹاتا ہے۔
