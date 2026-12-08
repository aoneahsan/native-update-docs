---
sidebar_position: 1
title: "CLI — تعارف"
description: "native-update CLI، npm پیکیج کے ساتھ آتا ہے۔ یہ پروجیکٹ ترتیب، کلیدیں، بنڈل بنانا، دستخط اور تصدیق، بنڈلز کا مقامی معائنہ، تعیناتی کے اعداد و شمار اور اپنا اپ ڈیٹ سرور فراہم کرتا ہے۔"
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — تعارف

**`native-update` CLI، پلگ اِن کے npm پیکیج میں شامل Node.js command-line tool ہے۔ یہ ترتیب کی ابتدائی فائل بناتا، دستخطی کلیدیں تیار کرتا، ویب build کا بنڈل بناتا، اس پر دستخط اور تصدیق کرتا، ہوسٹڈ بیک اینڈ پر ریلیز بھیجتا، معائنے کے لیے بنڈل مقامی طور پر پیش کرتا، کسی بیک اینڈ سے تعیناتی کے اعداد و شمار پڑھتا اور اپنا اپ ڈیٹ سرور لکھتا ہے۔** SDK ڈیوائس پر چلتا ہے؛ CLI آپ کی مشین اور CI میں۔

عالمی تنصیب ضروری نہیں۔ CLI، `native-update` پیکیج کے `bin` entry میں ہے؛ پروجیکٹ کے `package.json` میں `native-update` ہوتے ہی `npx native-update <command>` چلتا ہے۔

## CLI کب استعمال کریں

| آپ کیا کرنا چاہتے ہیں | کمانڈ | وضاحت |
|---|---|---|
| سوالات کے ذریعے `native-update.config.js` بنانا | [`init`](./init.md) | ایپ ID، سرور URL، ایپ API کلید اور چینل پوچھتا ہے |
| بنڈل کے دستخط کے لیے RSA کلیدوں کا جوڑا | [`keys generate`](./keys-generate.md) | وقت کے نام والی `private-*.pem` اور `public-*.pem` لکھتا ہے |
| `./dist` یا `./www` سے ZIP اور JSON metadata | [`bundle create`](./bundle-create.md) | SHA-256 checksum، ورژن، چینل اور اضافی metadata |
| نجی کلید سے بنڈل پر دستخط | [`bundle sign`](./bundle-sign.md) | RSA-SHA256، `.sig` JSON فائل |
| عوامی کلید سے دستخط کی تصدیق | [`bundle verify`](./bundle-verify.md) | دستخط غلط ہو تو exit code `1` |
| دستخط شدہ بنڈل ہوسٹڈ بیک اینڈ پر شائع کرنا | [`deploy`](./deploy.md) | ترسیل کا فیصد اور processing کے انتظار کی سہولت |
| بنے ہوئے بنڈل مقامی طور پر فراہم کرنے والا چھوٹا Express سرور | [`server start`](./server-start.md) | فائلوں اور metadata کے معائنے کے لیے؛ یہ v5 ڈیوائس اپ ڈیٹ بیک اینڈ نہیں |
| `/api/stats` والے بیک اینڈ سے تعیناتی کے اعداد ایک بار پڑھنا | [`monitor`](./monitor.md) | ایک بار پڑھ کر بند |
| اپنے HTTPS ہوسٹ کے لیے اپنا Express اپ ڈیٹ سرور لکھیں | [`backend create`](./backend-create.md) | ایک ایپ، ایک ڈیوائس کلید، بنڈل ڈسک پر |

## CLI نصب کرنا

CLI، `native-update` npm پیکیج کا حصہ ہے۔ تین طریقے ہیں:

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` نصب شدہ پیکیج کا ورژن دکھاتا ہے۔

## عمومی مدد

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

CLI، پیکیج کا ورژن دکھانے کے لیے `-V` اور `--version` بھی قبول کرتا ہے۔

## فوری کام کا سلسلہ

حقیقی پروجیکٹ میں چار عام کمانڈز اس ترتیب سے چلتی ہیں:

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

دوسرے مرحلے کے بعد ہوسٹڈ بیک اینڈ کے لیے [`npx native-update deploy`](./deploy.md) چلائیں، یا دستخط شدہ ZIP اور `.sig` اپنے بیک اینڈ کے ریلیز flow سے اپ لوڈ کریں۔ شائع ہونے کے بعد ڈیوائس کا SDK کام سنبھالتا ہے۔

## Exit codes

ہر CLI کمانڈ یہی exit-code معاہدہ رکھتی ہے، اس لیے shell scripts اور CI میں استعمال ہو سکتی ہے:

| Exit code | مطلب |
|---|---|
| `0` | کامیابی۔ |
| `1` | سنبھالی گئی خرابی، جیسے غلط argument، غائب فائل، JSON parsing کی ناکامی، دستخط میں فرق یا سرور تک رسائی نہ ہونا۔ بند ہونے سے پہلے CLI، `stderr` پر سرخ خرابی دکھاتا ہے۔ |

production راستوں میں CLI stack trace کے ساتھ نہیں گرتا؛ ہر خرابی انسان کے لیے واضح پیغام کے بعد `process.exit(1)` کرتی ہے۔ Node stack trace نظر آئے تو خرابی رپورٹ کریں۔

## Output کی صورت

- **حالت کی سطریں** رنگین emoji سے شروع ہوتی ہیں: `🔨` بنانا، `🔏` دستخط، `🔍` تصدیق، `🔑` کلیدیں، `🚀` سرور/init، `📊` نگرانی۔
- **کامیابی** آخر میں سبز `✅` دکھاتی ہے، اکثر «اگلے مراحل» کے ساتھ۔
- **ناکامی** آخر میں سرخ `❌`، `stderr` پر لکھتی ہے۔ `<cmd> 2>error.log` صرف خرابیاں محفوظ کرے گا۔
- **طویل کمانڈز:** `server start` عنوان دکھانے کے بعد چلتا رہتا ہے، یہاں تک کہ اسے `Ctrl+C` سے روکا جائے۔ `monitor` ایک بار پڑھتا ہے اور بند ہو جاتا ہے۔

## فائلیں پہلے سے کہاں بنتی ہیں

| فائل | پہلے سے طے شدہ مقام | بدلنے کا flag |
|---|---|---|
| ترتیب | `./native-update.config.js` | بدل نہیں سکتا |
| integration مثال | `./native-update-example.js` (صرف `--example` کے ساتھ) | بدل نہیں سکتا |
| دستخطی کلیدیں (`private-<ts>.pem`، `public-<ts>.pem`) | `./keys/` | `keys generate --output <dir>` |
| بنڈل ZIP اور metadata JSON | `./update-bundles/` | `bundle create --output <dir>` |
| دستخط شدہ بنڈل اور `.sig` | input بنڈل کے ساتھ | `bundle sign --output <path>` |
| اپنا اپ ڈیٹ سرور | `./native-update-backend/` | `backend create express --output <dir>` |

یہ فائلیں بعد میں کہیں بھی لے جا سکتے ہیں۔ ڈیوائس کے SDK کو build مشین پر بنڈل کا مقام نہیں، صرف اسے فراہم کرنے والا URL چاہیے۔

## CLI کیا نہیں کرتا

اس بارے میں اکثر سوال آتا ہے:

- **`deploy` ہوسٹڈ بیک اینڈ پر اپ لوڈ کرتا ہے۔** یہ بنڈل اور اختیاری دستخط لیتا، پھر ریلیز بناتا ہے۔ `bundle create`، `sign` اور `verify` الگ مقامی کمانڈز ہیں۔
- **یہ ڈیوائس کے SDK کی کال نہیں کرتا۔** `NativeUpdate.checkForUpdate()` جیسے methods صرف ڈیوائس یا براؤزر میں ہیں؛ CLI، Node پر چلتا ہے۔
- **یہ `AndroidManifest.xml` یا `Info.plist` نہیں بدلتا۔** پلیٹ فارم کی ترتیب [پلیٹ فارم رہنمائی](/platforms/android) میں ہے؛ `init` صرف JavaScript config لکھتا ہے۔
- **`backend create` کئی ایپس کی سروس نہیں بناتا۔** اس کا سرور ایک process سے، ایک ڈیوائس کلید کے ساتھ، ایک ایپ کی اپ ڈیٹ جانچ کا جواب دیتا ہے؛ اکاؤنٹس، rollout فیصد اور ڈیلٹا پیچ ہوسٹڈ سروس کا حصہ ہیں۔ [`backend create`](./backend-create.md) دیکھیں۔

## عام سوالات

### کیا CLI عالمی طور پر نصب کرنا ضروری ہے؟

نہیں۔ `native-update` dependency ہونے پر `npx native-update` پروجیکٹ کے `node_modules` سے CLI ڈھونڈ لیتا ہے۔ عالمی تنصیب سے نئی صلاحیت نہیں ملتی، اور مختلف پروجیکٹس کے ورژن مختلف ہونے کا خطرہ بڑھتا ہے۔

### کیا دو کمانڈز ایک ساتھ چل سکتی ہیں؟

صرف پڑھنے والی کمانڈز (`bundle verify`، `monitor`) ہاں۔ ایک ہی output ڈائریکٹری میں لکھنے والی (`bundle create`، `keys generate`) ایک وقت میں نہ چلائیں؛ دونوں وقت سے بننے والے نام استعمال کرتی ہیں جو ایک millisecond میں ٹکرا سکتے ہیں۔

### کیا CLI خود کسی سرور سے رابطہ کرتا ہے؟

اس میں telemetry، analytics یا خودکار update check نہیں۔ صرف آپ کی واضح طور پر چلائی ہوئی network کمانڈز رابطہ کرتی ہیں: `deploy` طے شدہ ہوسٹڈ API پر اپ لوڈ کرتا ہے اور `monitor --server <url>` دیے گئے URL کو ایک بار پڑھتا ہے، جبکہ `bundle create` نیٹ ورک استعمال نہیں کرتا۔

### Node کا کون سا ورژن چاہیے؟

Node 24.16 یا نیا، پلگ اِن کے `engines.node` کے مطابق۔ CLI، ESM اور `fetch` استعمال کرتا ہے۔

### سورس کوڈ کہاں ہے؟

CLI، [`native-update` پیکیج](https://www.npmjs.com/package/native-update) کی `cli/` ڈائریکٹری میں ہے۔ ہر کمانڈ کی الگ `cli/commands/*.js` فائل اور `cli/index.js` میں `commander` پر مبنی dispatcher ہے۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
