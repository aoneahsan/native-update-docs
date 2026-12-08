---
title: "Claude، ChatGPT، Claude Code یا Cursor جوڑیں"
sidebar_label: "AI ایپس (MCP)"
description: "MCP کے ذریعے AI ایپ کو Native Update سے جوڑیں؛ یہ آپ کی منتخب اجازتوں کے مطابق ریلیز دیکھ یا مرحلہ وار ترسیل بدل سکتی ہے۔ حذف کرنے سے پہلے آپ کی منظوری، اور disconnect پر فوری رسائی ختم۔"
topics: [developers, mcp, ai, oauth]
keywords: [native-update mcp, claude connector native update, chatgpt mcp ota, claude code mcp capacitor, cursor mcp native update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Claude، ChatGPT، Claude Code یا Cursor جوڑیں

**Native Update کا MCP سرور `https://nativeupdatebe.aoneahsan.com/mcp` پر ہے۔** یہی پتہ Claude، ChatGPT، Claude Code یا Cursor میں شامل کریں۔ Native Update کھلے تو سائن اِن کرکے ایپ کی اجازتیں منتخب کریں۔ پھر عام زبان میں پوچھ سکتے ہیں: *«Checkout app 4.2.1 کتنی ڈیوائسز تک پہنچی؟»* یا *«4.2.2 کی staging ترسیل روک دیں»*۔

یہ آپ کی اپنی لائی ہوئی AI ایپس ہیں۔ ڈیش بورڈ کے اندر ریلیز نوٹس لکھنے والا اور دستاویزات کا اسسٹنٹ الگ سہولتیں ہیں: [AI اسسٹنٹس اور Speak](/dashboard/ai-assistants)۔

## پتہ شامل کریں {#add}

### Claude {#claude}

1. Claude میں **Settings**، پھر **Connectors** کھولیں۔
2. **Add custom connector** چنیں۔ نام Native Update رکھیں اور پتہ چسپاں کریں۔
3. **Connect** منتخب کریں۔ Native Update کھلے گا؛ سائن اِن کرکے Claude کی اجازتیں چنیں۔
4. Chat میں tools menu سے Native Update فعال کریں۔

### ChatGPT {#chatgpt}

1. ChatGPT میں **Settings**، پھر **Apps and Connectors** کھولیں۔
2. **Advanced settings** میں **Developer mode** فعال کریں۔
3. **Create** چنیں۔ نام Native Update رکھیں، پتہ چسپاں کریں اور **OAuth** منتخب کریں۔
4. **Connect** چنیں، Native Update میں سائن اِن کریں اور ChatGPT کی اجازتیں منتخب کریں۔

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

پھر Claude Code میں `/mcp` لکھیں، `native-update` چنیں اور **Authenticate** منتخب کریں۔ براؤزر میں Native Update کھلے گا۔

### Cursor {#cursor}

یہ `~/.cursor/mcp.json` یا کسی ایک پروجیکٹ کی `.cursor/mcp.json` میں شامل کریں:

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

**Cursor Settings**، پھر **MCP** کھولیں اور `native-update` کے ساتھ **Connect** چنیں۔

## اجازت کا صفحہ {#consent}

ہر ایپ ڈیش بورڈ کے ایک ہی صفحے، `nativeupdate.aoneahsan.com/oauth/consent`، پر آتی ہے۔ یہ بتاتا ہے کون اجازت مانگ رہا ہے، آپ کو کس پتے پر واپس بھیجے گا اور ایپ کب رجسٹر ہوئی۔ اسے دی جانے والی اجازتوں پر نشان لگائیں، کنکشن کا پہچانے جانے والا نام رکھیں اور **Connect** چنیں۔ ہر نئے کنکشن کی ای میل آتی ہے۔ درخواست 10 منٹ میں ختم ہوتی ہے؛ وقت گزرے تو AI ایپ سے دوبارہ شروع کریں۔

| اجازت | کیا کرنے دیتی ہے |
|---|---|
| `account:read` | آپ کا نام، پلان اور استعمال دیکھنا |
| `apps:read` | آپ کی ایپس اور چینل دیکھنا |
| `builds:read` | بنڈلز، ترسیل اور ڈیوائسز کی تعداد دیکھنا |
| `keys:read` | ایپ کلیدوں کے نام اور پابندیاں، خود کلیدیں کبھی نہیں |
| `apps:write` | ایپس بنانا اور ان کی ترتیب بدلنا |
| `builds:write` | بنڈلز اپ لوڈ، builds دوسرے چینل پر لے جانا، ترسیل بڑھانا، کم یا روکنا |
| `keys:write` | ایپ کلیدیں محدود یا منسوخ کرنا؛ نئی کلید صرف ڈیش بورڈ میں دکھتی ہے |
| `builds:delete` | بنڈل حذف کرنے کی درخواست |
| `apps:delete` | ایپ حذف کرنے کی درخواست |

ایپ کو صرف اپنی اجازتوں والے tools دکھتے ہیں۔ read-only کنکشن کو write tool پیش نہیں ہوتا، اور اجازت کے بغیر tool کال پر `scope_required` ملتا ہے۔

| Tool | مطلوبہ اجازت |
|---|---|
| `whoami`، `get_confirmation` | `account:read` |
| `list_apps`، `get_app` | `apps:read` |
| `create_app`، `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`، `get_build` | `builds:read` |
| `change_rollout`، `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

فہرست ایک بار میں زیادہ سے زیادہ 50 اشیا دیتی ہے؛ اگلے صفحے کے لیے cursor ہوتا ہے۔ ایک کنکشن سے ایک منٹ میں زیادہ سے زیادہ 10 تبدیلیاں ہو سکتی ہیں۔

## AI ایپ کو کس چیز تک رسائی نہیں {#never}

- بلنگ ترتیبات، ادائیگی کے طریقے، ٹیم، آپ کی ای میل یا دو مرحلہ سائن اِن۔
- رسائی کے ٹوکن، ایپ کلیدیں، دستخطی کلیدیں، ویب ہک خفیہ قدریں یا ریکوری کوڈ۔ نئی ایپ کلید صرف ڈیش بورڈ میں دکھتی ہے۔
- ٹیم کے ذریعے قابلِ رسائی ایپس یا کسی اور کا اکاؤنٹ۔
- آپ کی منظوری کے بغیر حذف کرنا۔

ریلیز نوٹس اور ایپ نام آپ کے اکاؤنٹ کی عبارت کے طور پر ایپ تک پہنچتے ہیں، ہدایات کے طور پر نہیں۔

## حذف کرنے سے پہلے آپ کی منظوری {#deletes}

AI ایپ خود کچھ حذف نہیں کر سکتی۔ `prepare_delete_app`، `prepare_delete_build` اور `prepare_revoke_key` صرف **تیاری** کرتے ہیں: `nativeupdate.aoneahsan.com/developers/confirm/<ref>` کا لنک اور حذف ہونے والی چیز کا پیش منظر دیتے ہیں۔ اسے کھول کر دیکھیں، پھر ہاں یا نہیں چنیں۔ ایپ حذف کرنے کے لیے اس کا نام بالکل درست لکھنا ہوگا۔ 10 منٹ میں کسی نے منظوری نہ دی تو کچھ نہیں ہوتا۔

ایپ `get_confirmation` سے نتیجہ جانتی ہے: `waiting`، `done`، `declined`، `expired`، یا `gone` اگر چیز دوسرے طریقے سے حذف ہو چکی ہو۔ کھلی درخواستیں **AI کنکشنز** کے صفحے پر **آپ کی منظوری کے منتظر** میں درج ہیں۔

## کنکشن ختم کریں {#disconnect}

**AI کنکشنز** میں ہر منسلک ایپ اور اس کے دیکھنے، بدلنے اور حذف کی درخواست کرنے کے اختیارات دکھتے ہیں۔ **Disconnect** سے رسائی فوراً ختم ہوتی ہے: اگلی درخواست پر `401` ملتا ہے، محفوظ سائن اِن منسوخ ہوتا ہے اور منتظر حذف درخواست ختم ہوتی ہے۔ اوپر کے مراحل سے جب چاہیں دوبارہ جوڑیں۔ ختم شدہ کنکشن آپ کے پلان میں جگہ خالی کرتا ہے۔

## MCP کلائنٹ بنانے والوں کے لیے {#protocol}

- Transport: Streamable HTTP، `POST /mcp`۔
- Authorization: OAuth 2.1، PKCE کے ساتھ authorization code؛ صرف `S256`، `plain` مسترد؛ public clients (`token_endpoint_auth_method: none`)۔
- Discovery: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) resource اور authorization server بتاتا ہے؛ [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) endpoints کی فہرست دیتا ہے۔ بغیر توثیق کال کو `401` اور resource metadata کا اشارہ ملتا ہے۔
- Dynamic Client Registration: `POST https://nativeupdatebe.aoneahsan.com/oauth/register`۔ رجسٹریشن کسی شخص کی اجازت سے پہلے رسائی نہیں دیتی۔
- Scopes: اوپر کی نو اجازتیں اور `offline_access`؛ یہ کوئی tool نہیں دیتا، صرف ایپ کو بار بار پوچھے بغیر منسلک رکھتا ہے۔
- Tokens: رسائی کا ٹوکن 10 منٹ اور refresh token 30 دن چلتا ہے۔ پہلے سے گھمائے ہوئے refresh token کو دوبارہ استعمال کرنے سے پورا کنکشن ختم ہوتا ہے۔
