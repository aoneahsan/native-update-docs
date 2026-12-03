---
sidebar_position: 4
title: "bundle create — ویب build سے OTA بنڈل بنائیں"
description: "native-update bundle create، تیار ویب ڈائریکٹری کو version والے ZIP اور SHA-256 checksum، channel اور اضافی metadata والی JSON فائل میں پیک کرتا ہے۔"
keywords: [native-update bundle create, ota bundle zip, capacitor live update package, native-update sha256, ota bundle metadata]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — ویب build سے OTA بنڈل بنائیں

**`native-update bundle create <webDir>`، تیار ویب ڈائریکٹری (`./dist` یا `./www`) کا version والا ZIP اور ساتھ SHA-256 checksum والی JSON metadata فائل بناتا ہے۔** ہر ریلیز کا پہلا سلسلہ ہے: build، بنڈل، دستخط، پھر اپ لوڈ۔

یہ کمانڈ **نیٹ ورک استعمال نہیں کرتی**؛ صرف مقامی فائلوں پر چلتی ہے۔ اپ لوڈ آپ اپنے بیک اینڈ کے مطابق dashboard، storage یا CI سے کرتے ہیں۔

## کمانڈ کی شکل

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

## Argument

| Argument | ضروری؟ | وضاحت |
|---|---|---|
| `<webDir>` | ہاں | تیار ویب ڈائریکٹری کا راستہ۔ ڈائریکٹری موجود ہو، اس میں اوپر کی سطح پر `index.html` ہو اور یہ project root نہ ہو۔ |

## Flags

| Flag | پہلے سے قدر | وضاحت |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | ZIP اور JSON لکھنے کی ڈائریکٹری؛ نہ ہو تو بنائی جاتی ہے۔ |
| `-v, --version <version>` | قریبی `package.json` کا `version`؛ ورنہ آج کی تاریخ `YYYY.MM.DD` | بنڈل version۔ جہاں ممکن ہو SemVer استعمال کریں۔ |
| `-c, --channel <channel>` | `production` | ریلیز چینل؛ عام نام `production`، `staging`، `beta`، `canary` ہیں۔ |
| `-m, --metadata <json>` | `{}` | JSON string میں اضافی metadata۔ یہ `version`، `channel`، `created`، `platform`، `checksum`، `size` اور `filename` کے ساتھ ملتا ہے۔ |
| `-h, --help` | — | مدد دکھا کر بند کریں۔ |

## مثالیں

### پہلے سے مقرر build ڈائریکٹری

```bash
npx native-update bundle create ./www
```

یہ `./update-bundles/bundle-<version>-<epoch>.zip` اور اسی نام کی `.json` لکھتا ہے۔

### staging ریلیز کا version اور channel

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### `--metadata` سے ریلیز نوٹس

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'
```

آپ کی اضافی keys metadata میں شامل ہوتی ہیں۔ محفوظ keys (`version`، `channel`، `created`، `platform`، `checksum`، `size`، `filename`) آپ دیں تب بھی CLI اپنی قدریں لکھتا ہے؛ اپنی keys ہی دیں۔

### CI میں `package.json` کا version

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

`--version` نہ دینے پر CLI، `package.json` سے version لیتا ہے۔ وہاں نہ ملے تو تاریخ کی شکل، مثلاً `2026.05.11`، استعمال ہوتی ہے۔

## بنڈل کے اندر کیا ہوتا ہے

ZIP میں `<webDir>` کی ہر فائل archive root پر ہوتی ہے؛ `<webDir>/index.html`، ZIP میں `index.html` بنتا ہے۔ compression کی سطح 9 ہے، یعنی زیادہ compression اور نسبتاً سست پیکیجنگ۔

ساتھ والی JSON metadata کی شکل:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum`، ZIP کا hex میں لکھا SHA-256 ہے۔ SDK ڈاؤن لوڈ میں چھیڑ چھاڑ پکڑنے اور بنڈل پہلے سے محفوظ ہونے کی شناخت کے لیے استعمال کرتا ہے۔

## حفاظت: کن ڈائریکٹریوں کو مسترد کرتا ہے

`bundle create` ان میں سے کوئی بھی فائل یا ڈائریکٹری اوپر کی سطح پر ہو تو پیکیج بنانے سے انکار کرتا ہے، تاکہ source یا secrets ڈیوائس پر نہ جائیں:

- `node_modules`
- `.git`
- `.env`، `.env.local`، `.env.production`

یہ خرابی آئے تو غالباً آپ نے build output کے بجائے project root دیا ہے۔ `./dist`، `./www` یا اپنی build ڈائریکٹری دیں۔ یہ جانچ بند نہیں کی جا سکتی۔

## عام خرابیاں

| خرابی | وجہ | حل |
|---|---|---|
| `<webDir> is not a directory` | راستہ فائل ہے یا موجود نہیں۔ | build output ڈائریکٹری دیں۔ |
| `No index.html found in <webDir>` | ڈائریکٹری کی اوپر کی سطح پر `index.html` نہیں۔ | bundler کی output ترتیب درست کریں۔ |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | آپ نے project root دیا۔ | `.` کے بجائے `./dist` یا `./www` دیں۔ |
| `Invalid JSON in --metadata: <reason>` | `--metadata` کی string درست JSON نہیں۔ | keys اور strings double quotes میں لکھیں؛ shell میں اندرونی quotes مناسب escape کریں۔ |
| `Failed to create bundle: EACCES …` | output یا ویب ڈائریکٹری پر اجازت نہیں۔ | اجازت درست کریں یا قابل تحریر `--output` دیں۔ |

خرابی پر exit code `1` اور کامیابی پر `0` ہوتا ہے۔

## کامیابی کا پیغام

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## نوٹس

- **streaming SHA-256۔** Node کا `crypto.createHash`، ZIP بہتے ہوئے پڑھتا ہے؛ 100 MB سے بڑا بنڈل بھی مکمل میموری میں نہیں آتا۔
- **بنڈل ID۔** شکل `bundle-<version>-<epoch_ms>` ہے؛ millisecond timestamp ایک version کے دو بنڈلز کو بھی منفرد بناتا ہے۔
- **دوبارہ build۔** ایک ہی source پر `bundle create` دو بار چلانے سے timestamp اور archive ترتیب بدل سکتی ہے، اس لیے checksums مختلف ہوں گے۔ بننے کے بعد ہر بنڈل کو ناقابل تبدیلی سمجھیں۔
- **دہرے version کی روک تھام نہیں۔** CLI پہلے بھیجا version نہیں دیکھتا؛ بیک اینڈ کو ایک ہی `version` اور `channel` کا دوسرا بنڈل روکنا چاہیے۔ ہوسٹڈ سروس ایسا کرتی ہے۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
