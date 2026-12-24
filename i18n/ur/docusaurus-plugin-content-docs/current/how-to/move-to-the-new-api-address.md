---
sidebar_position: 9
title: "نئے API پتے پر منتقل ہوں"
description: "Native Update کا سرور اب api.nativeupdate.com پر ہے اور پرانا پتہ اب بھی جواب دیتا ہے۔ اپنی ایپ، اسکرپٹس اور AI ایپس میں کیا اور کب بدلنا ہے۔"
keywords: [native-update API پتہ, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# نئے API پتے پر منتقل ہوں

24 دسمبر 2026 کو ہمارا سرور `https://api.nativeupdate.com` پر منتقل ہو گیا۔ پچھلا پتہ `https://nativeupdatebe.aoneahsan.com` اب بھی ہر درخواست کا جواب دیتا ہے، اس لیے پچھلے سال بھیجی گئی آپ کی ایپ کو آج بھی اپ ڈیٹس ملتی ہیں۔

ہم کسی دن پرانا پتہ بند کرنا چاہتے ہیں۔ یہ تبھی ہو گا جب پورا ایک مہینہ کسی نے اسے استعمال نہ کیا ہو۔ اگر آپ کی کوئی چیز اب بھی اسے استعمال کر رہی ہو تو ڈیش بورڈ بتا دے گا۔

## کیا بدلتا ہے اور کیا نہیں

| کہاں سیٹ ہے | پرانا | نیا |
|---|---|---|
| آپ کی ایپ میں `serverUrl` | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`، اگر آپ اسے استعمال کرتے ہیں | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` یا `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| مینجمنٹ API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| AI ایپس (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

ایپ ID، API keys، رسائی ٹوکنز اور signing keys ویسے ہی رہتے ہیں۔ آپ کے webhooks بھی: کال ہم کرتے ہیں، اور دستخط اسی طرح بنتا ہے۔

## آپ کی ایپ

`serverUrl` بدلیں۔ اگر آپ نے `allowedHosts` سیٹ کیا ہے تو اسے بھی اسی ریلیز میں بدلیں، کیونکہ bundles اسی پتے سے ڈاؤن لوڈ ہوتے ہیں جسے آپ کی ایپ کال کرتی ہے۔

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

اسے اگلی اسٹور ریلیز کے ساتھ بھیجیں، یا لائیو اپ ڈیٹ سے۔ لائیو اپ ڈیٹ ہو تو اسے اگلے آغاز پر لاگو ہونے دیں، چلتے سیشن کے بیچ میں نہیں: `initialize()` چلنے کے بعد configuration لاک ہو جاتی ہے۔

جو لوگ اپ ڈیٹ نہیں کرتے وہ پرانے پتے پر ہی رہتے ہیں، اور ان کے لیے وہ چلتا رہتا ہے۔

## اسکرپٹس اور CLI

اگر آپ نے کبھی سرور سیٹ نہیں کیا تو صرف `native-update` اپ ڈیٹ کریں: CLI کا ڈیفالٹ اب نیا پتہ ہے۔ اگر سیٹ کیا تھا تو `NATIVE_UPDATE_SERVER` یا `--server` بدلیں۔ جب تک CLI پرانے پتے پر ہے وہ stderr پر ایک سطر لکھتا ہے، اس لیے جو آؤٹ پٹ آپ پڑھتے ہیں وہ نہیں بدلتا۔

## AI ایپس

Claude، ChatGPT یا Cursor سے Native Update ہٹائیں، پھر نئے پتے کے ساتھ دوبارہ شامل کریں۔ ہر ایپ کے مراحل [AI ایپ جوڑیں](../developers/assistants.md) میں ہیں۔

## کیسے پتہ چلے کہ کام ہو گیا؟

پرانے پتے کے ہر جواب میں `Deprecation` ہیڈر اور نئے پتے کے اسی راستے کا `Link` ہوتا ہے۔ نیا پتہ ان میں سے کچھ نہیں بھیجتا۔
