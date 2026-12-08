---
sidebar_position: 1
title: "سیکیورٹی — تعارف"
description: "native-update کے حفاظتی طریقے: getSecurityInfo، SecurityConfig، certificate pinning، UpdateErrorCode، HTTPS، بنڈل دستخط اور input validation۔"
keywords: [native-update security, getSecurityInfo, SecurityConfig, certificate pinning, capacitor security, OTA security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# سیکیورٹی — تعارف

**`native-update` کی Security API، `getSecurityInfo()` سے فعال حفاظتی ترتیب دکھاتی، `CertificatePinning` سے ترسیل مضبوط کرتی، اور `UpdateErrorCode` کی نام زد خرابیوں سے مخصوص وجہ کے مطابق ردعمل کا موقع دیتی ہے۔** بنڈل دستخط اور checksum بھی اسی حفاظت کا حصہ ہیں، مگر ان کی ترتیب [`LiveUpdateConfig`](../live-update/config.md) میں ہے، security block میں نہیں، کیونکہ وہ بنڈل lifecycle سے متعلق ہیں۔

تفصیلی حوالہ:

- [Error codes](./error-codes.md) — ہر `UpdateErrorCode` کا مطلب اور ردعمل
- [Certificate pinning](./certificate-pinning.md) — `CertificatePinning`، `CertificatePin` اور pin نکالنے کا طریقہ

## حفاظت کی تین سطحیں

| سطح | کس سے بچاتی ہے | ترتیب |
|---|---|---|
| **ترسیل** (HTTPS، certificate pinning) | نیٹ ورک MITM، DNS hijack، غلط Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps)، [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **بنڈل سالمیت** (checksum) | بدلی bytes، نامکمل download، محفوظ فائل کی خرابی | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **بنڈل ماخذ** (دستخط) | غیر معتبر سرور سے بنڈل | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) اور `publicKey` |

سالمیت کا مطلب ہے ڈاؤن لوڈ کی bytes سرور کی بتائی bytes ہیں؛ دستخط بتاتے ہیں کہ بنڈل متعلقہ private key رکھنے والے نے بنایا۔ دونوں الگ کام ہیں۔

## `getSecurityInfo()` کا نتیجہ

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

یہ ہلکی معائنہ کال فعال حفاظتی ترتیب دیتی ہے، جسے diagnostics screen، monitoring یا tests میں استعمال کر سکتے ہیں۔

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| Field | Type | وضاحت |
|---|---|---|
| `enforceHttps` | `boolean` | HTTP URLs مسترد ہوں تو `true`۔ |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Pin ترتیب؛ بند ہو تو `enabled: false`۔ |
| `validateInputs` | `boolean` | JS سے آنے والی ہر قدر کی جانچ؛ v2 کے بعد ہمیشہ `true`۔ |
| `secureStorage` | `boolean` | حساس ترتیب OS-backed encrypted storage میں ہو تو `true`؛ v2 کے بعد read-only۔ |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

`PluginInitConfig` کی اوپر کی `security` key میں دیں۔

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps` {#enforcehttps}

| | |
|---|---|
| Type | `boolean` |
| پہلے سے قدر | `true` |

ہر server، بنڈل اور patch URL کے لیے HTTPS لازم ہے۔ `false` دینے پر ترتیب مسترد ہوتی ہے۔ Development میں معتبر مقامی TLS endpoint یا tunnel استعمال کریں۔

```typescript
security: { enforceHttps: true }
```

### `certificatePinning` {#certificatepinning}

| | |
|---|---|
| Type | [`CertificatePinning`](./certificate-pinning.md) |
| پہلے سے قدر | `{ enabled: false, pins: [] }` |

`enabled: true` پر native SDK، معتبر TLS chain کی public keys کے `sha256/<base64>` SPKI hashes کو pins سے ملاتا ہے۔ نکالنے اور بدلنے کا طریقہ [Certificate Pinning](./certificate-pinning.md) میں ہے۔

### `validateInputs`

| | |
|---|---|
| Type | `boolean` |
| پہلے سے قدر | `true` |

v2 کے بعد ہمیشہ `true`؛ `false` نظر انداز ہوتا ہے۔ SDK، JS↔native bridge پر URL کی شکل، byte-size حد، archive میں path traversal اور JSON payload چیک کرتا ہے۔

### `secureStorage` *(deprecated)*

| | |
|---|---|
| Type | `boolean` |
| پہلے سے قدر | `true`، ہمیشہ |

v2 سے deprecated؛ secure storage ہمیشہ فعال ہے:

- **Android** — Android Keystore کے ساتھ `EncryptedSharedPreferences`۔
- **iOS** — Keychain، دستیاب ہو تو Apple Secure Enclave۔
- **Web** — حساس fields `localStorage` میں نہیں رکھی جاتیں؛ صرف runtime میں۔

`false` دینے سے اثر نہیں ہوتا۔

### `logSecurityEvents`

| | |
|---|---|
| Type | `boolean` |
| پہلے سے قدر | `false` |

`true` پر SDK مسترد URLs، غلط دستخط، certificate pins اور input validation کی خرابیوں کے structured logs دیتا ہے۔ `PluginInitConfig.enableLogging` سے اپنے logger میں جوڑیں۔ Production logs کم رکھنے کے لیے پہلے سے بند ہے۔

---

## production کے لیے تجویز کردہ ترتیب

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: {
    enabled: true,
    pins: [
      { hostname: 'updates.yourdomain.com', sha256: [import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT, import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP] },
    ],
  },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: true,      // capture in your monitoring
};
```

اور `LiveUpdateConfig` میں:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## خطرات اور دفاع

| خطرہ | دفاع |
|---|---|
| Update download میں MITM | `enforceHttps` اور certificate pinning |
| متاثرہ CA سے غلط certificate | Certificate pinning |
| متاثرہ server سے نقصان دہ بنڈل | `requireSignature: true` اور دستخط کی تصدیق |
| نامکمل download یا بدلی bytes | checksum جانچ |
| ZIP entry میں باہر جانے والا راستہ | archive sanitisation؛ `PATH_TRAVERSAL` |
| storage حد سے بڑا بنڈل | `maxBundleSize`؛ `SIZE_LIMIT_EXCEEDED` |
| ترتیب میں عام HTTP URL | `enforceHttps`؛ `INSECURE_URL` |
| Signing key افشا | نئی key، نئے دستخط اور نئی binary میں updated `publicKey` |
| پرانے کمزور بنڈل کی دوبارہ ترسیل | سرور پر downgrade روکا جاتا ہے؛ ویب اپ ڈیٹ مینیجر فعال ورژن اور اسی چینل میں پہلے لاگو ہونے والا سب سے بڑا ورژن چیک کرتا ہے۔ `LiveUpdateConfig.allowDowngrade` کی کوئی ترتیب نہیں۔ |

## عام سوالات

### فوری درستگی کے لیے دستخط کی جانچ عارضی بند کر سکتے ہیں؟

نہیں کرنا چاہیے۔ CI signing خراب ہو تو اسے درست کریں؛ ڈیوائس پر تصدیق نہ چھوڑیں۔

### پرانی ایپس توڑے بغیر signing key کیسے بدلیں؟

موجودہ ترتیب ایک public key قبول کرتی ہے۔ نئی key والی binary جاری کریں؛ پرانی binary کو اس کی پرانی key سے دستخط شدہ ریلیز دیں، جب تک وہ نئی binary پر منتقل نہ ہو۔ [Signing keys بدلیں](/how-to/rotate-signing-keys) دیکھیں۔

### Certificate renewal سے pinning ٹوٹ جائے گی؟

صرف تب، جب معتبر chain کی کوئی SPKI key درج pins سے نہ ملے۔ نئی leaf وہی public key رکھ سکتی ہے؛ intermediate pin بھی leaf renewal کے بعد چل سکتی ہے۔ binary میں backup pin پہلے سے دیں۔

### صارف کی گھڑی غلط ہو تو؟

بنڈل دستخط اور checksum وقت پر منحصر نہیں۔ TLS certificate validation ہے؛ گھڑی برسوں غلط ہو تو HTTPS نہیں جڑے گا۔ صارف کو وقت درست کرنا ہوگا۔

### کیا ڈیوائس پر بنڈل encrypted ہے؟

Archive ایپ کی sandboxed data ڈائریکٹری میں ہوتا ہے، جو نئے iOS اور Android versions میں عام طور پر encrypted at rest ہے۔ SDK اضافی encryption نہیں لگاتا؛ sandbox تک غیر مجاز رسائی پہلے ہی OS حفاظت کی ناکامی ہے۔

### `logSecurityEvents` کا telemetry کہاں جاتا ہے؟

طے شدہ logger (`enableLogging`) کو۔ SDK خود کسی تیسرے فریق کو نہیں بھیجتا؛ اپنی monitoring سے جوڑنا آپ کا کام ہے۔

---

<div className="nu-author-card">
Native Update ٹیم کے حوالہ صفحات۔ اصل تعریف پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> میں ہے۔ کوئی فرق نظر آئے؟ <a href="https://nativeupdate.aoneahsan.com/contact">ہمیں بتائیں</a>۔
</div>
