---
sidebar_position: 3
title: "سیکیورٹی — Certificate Pinning"
description: "native-update میں CertificatePinning اور CertificatePin اقسام کا حوالہ، اور TLS certificate سے SHA-256 pin حاصل کرنے کا OpenSSL طریقہ۔"
keywords: [certificate pinning, native-update TLS, CertificatePin, SHA-256 pin, update server pinning, MITM defence]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# سیکیورٹی — Certificate Pinning

**Certificate pinning، ایپ کو سرور کے TLS certificate سلسلے کی ایک یا زیادہ public keys سے باندھتی ہے۔** `PluginInitConfig` میں `SecurityConfig.certificatePinning` کے تحت ترتیب دیں۔ Native SDK پورے certificate کے fingerprint کے بجائے `sha256/<base64>` شکل کے SPKI hashes ملاتا ہے۔

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## Types

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `enabled` | `boolean` | ہاں | مرکزی switch؛ `false` پر `pins` موجود ہوں تب بھی pinning بند ہے۔ |
| `pins` | `CertificatePin[]` | ہاں | ہر hostname کے لیے entry؛ ایک hostname پر کئی pins رکھی جا سکتی ہیں اور یہی بہتر ہے۔ |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| Field | Type | ضروری؟ | وضاحت |
|---|---|---|---|
| `hostname` | `string` | ہاں | درست hostname؛ wildcard یا port نہیں۔ ہر درخواست کے URL host سے ملتا ہے۔ |
| `sha256` | `string[]` | ہاں | درست certificate chain کے leaf یا intermediate کی public key کے ایک یا زیادہ SHA-256 SPKI hashes، `sha256/<base64>` شکل میں۔ |

**ہر hostname کے لیے کم از کم دو قدریں رکھیں**: موجودہ public key اور backup۔ backup کے بغیر key بدلنے پر پرانی binary والے صارفین کی اپ ڈیٹس رک سکتی ہیں۔ محض certificate کی تجدید سے SPKI pin نہیں بدلتی، جب تک public key وہی رہے۔

---

## سرور سے SHA-256 pin نکالیں

OpenSSL سے certificate، اس کی public key، پھر hash اور base64 حاصل کریں۔ اپنے live server پر چلائیں:

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

نتیجے کے شروع میں `sha256/` لگا کر config میں دیں۔ backup public key، مثلاً موجودہ intermediate CA یا آپ کی دوسری قابل استعمال leaf key، کے لیے بھی ایسا کریں۔

کئی certificates ہوں تو `openssl s_client -showcerts` سے ہر certificate دیکھیں۔ **Leaf public key** کی pin زیادہ محدود ہے؛ تجدید پر key بدلے تبھی pin بدلتی ہے۔ **Intermediate public key** کی pin نسبتاً وسیع اعتماد دیتی ہے اور leaf کی key بدلنے کے بعد بھی چل سکتی ہے۔

---

## نمونہ ترتیب

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

Pin نہ ملے تو SDK `INVALID_CERTIFICATE` دیتا ہے۔ `logSecurityEvents: true` پر غلط hostname درج ہوتا ہے، certificate bytes نہیں۔

---

## عمل کی فہرست

Pinning میں غلطی ہو تو نئی binary آنے تک تمام صارفین کی اپ ڈیٹس رک سکتی ہیں:

1. **شروع سے دو public keys pin کریں۔** فعال leaf کے ساتھ backup، یا مستقل intermediate اور اس کی متوقع replacement رکھیں۔
2. **Certificate اور key rotation پہلے طے کریں۔** نئی leaf وہی public key رکھ سکتی ہے؛ key بدلے تو نئی pin پہلے سے ایپ میں ہونی چاہیے۔ پرانی pin ہٹانے سے پہلے پوری validated chain دیکھیں۔
3. **Pin کی تبدیلی version والی binary میں بھیجیں۔** پرانا certificate ختم کرنے سے **پہلے** نئی App Store یا Play Store ریلیز میں نئی pin شامل کریں۔ پرانی binaries، پرانا certificate درست رہنے تک چلتی ہیں۔

2017 کی [محفوظ AppCenter دستاویزات](https://learn.microsoft.com/en-us/appcenter/distribution/codepush/) اور Square engineering کی pinning rollback تحریر بھی اس خطرے کی نشان دہی کرتی ہیں: غلط pinning، خود پیدا کردہ update outage کی عام وجہ ہے۔

---

## Pinning کب استعمال نہ کریں

- **Certificate آپ کے اختیار میں نہیں۔** CDN اسے غیر متوقع وقت پر بدلے تو pinning ٹوٹ سکتی ہے۔ provider کی مستحکم documented intermediate pin کریں یا pinning نہ لگائیں۔
- **ابتدائی development میں ہیں۔** localhost development certificate pin کرنے سے فائدے سے زیادہ رکاوٹ ہے؛ production server آنے تک `enabled: false` رکھیں۔
- **آپ کے threat model میں CA compromise نہیں۔** اکثر ایپس میں `enforceHttps: true` اور بنڈل دستخط کی تصدیق کافی ہے؛ مخصوص وجہ ہو تو pinning بڑھائیں۔

## عام سوالات

### کیا Let's Encrypt certificate pin ہو سکتا ہے؟

ہاں۔ Pin certificate کی مدتِ میعاد کے بجائے اس کی public key پر ہوتی ہے۔ Let's Encrypt certificate کی تجدید میں key وہی رہے تو pin بھی وہی رہتی ہے؛ نئی key کے لیے اس سے ملتی pin پہلے ہی ایپ میں جاری ہونی چاہیے۔ کچھ ٹیمیں زیادہ وسیع اعتماد قبول کر کے تصدیق شدہ intermediate کی pin لگاتی ہیں۔ انتخاب سے پہلے اصل certificate chain اور key بدلنے کا منصوبہ دیکھیں۔

### Pin check ناکام ہو تو ایپ بند ہوگی؟

نہیں۔ نیٹ ورک درخواست چلانے والی کال سے SDK `INVALID_CERTIFICATE` دیتا ہے۔ آپ کا کوڈ اسے پکڑ کر صارف کو سرور کی تصدیق نہ ہونے اور بعد میں کوشش کرنے کا پیغام دے سکتا ہے؛ باقی ایپ جاری رہتی ہے۔

### HPKP طرز کے report URIs؟

پلگ اِن HPKP report-uri نہیں دیتا۔ `logSecurityEvents: true` رکھیں اور logs اپنی نگرانی کو بھیجیں۔

### کیا pinning بنڈل کی سالمیت بھی ثابت کرتی ہے؟

Pinning **ترسیل** کی حفاظت کرتی ہے؛ بنڈل کی bytes آپ کی مطلوبہ bytes ہیں، یہ الگ checksum اور دستخط کی سطح ثابت کرتی ہے۔

### Captive portal پر کیا ہوگا؟

Captive portal کنکشن کے درمیان آ سکتا ہے، اس لیے pin check ناکام ہو گا۔ صارف کو browser میں portal قبول کرکے دوبارہ جڑنا ہوگا۔ اس سے آنے والے `INVALID_CERTIFICATE` کو دوبارہ کوشش کے لحاظ سے `NETWORK_ERROR` جیسا سنبھالیں۔

---

<div className="nu-author-card">
یہ حوالہ <strong>2026-05-11</strong> کو پلگ اِن ریپوزٹری کے <code>src/definitions.ts</code> سے ملایا گیا؛ Native Update ٹیم نے دستاویز کیا۔
</div>
