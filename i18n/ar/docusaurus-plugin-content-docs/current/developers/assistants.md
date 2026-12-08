---
title: ربط Claude أو ChatGPT أو Claude Code أو Cursor
sidebar_label: تطبيقات الذكاء الاصطناعي (MCP)
description: اربط تطبيق ذكاء اصطناعي بـ Native Update عبر MCP ليفحص الإصدارات ويغيّر الإتاحة بحسب الأذونات التي تختارها. يتطلب الحذف موافقتك، ويوقف فصل الاتصال وصول التطبيق فورًا.
topics: [developers, mcp, ai, oauth]
keywords: [Native Update MCP, Claude, ChatGPT, Claude Code, Cursor]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# ربط Claude أو ChatGPT أو Claude Code أو Cursor

**يتوفر خادم MCP الخاص بـ Native Update على `https://nativeupdatebe.aoneahsan.com/mcp`.** أضف هذا العنوان إلى Claude أو ChatGPT أو Claude Code أو Cursor، ثم سجّل دخولك إلى Native Update واختر ما تسمح للتطبيق بفعله. بعد ذلك يمكنك السؤال بلغة عادية: «إلى أين وصلت إتاحة الإصدار 4.2.1 لتطبيق Checkout؟» أو «أوقف إتاحة الإصدار 4.2.2 على قناة staging».

تجلب تطبيقات الذكاء الاصطناعي هذه بنفسك. وهي تختلف عن مساعد كتابة ملاحظات الإصدار ومساعد التوثيق المضمنين في لوحة التحكم: [المساعدون وSpeak](/dashboard/ai-assistants).

## إضافة العنوان {#add}

### Claude {#claude}

1. افتح **Settings** ثم **Connectors** في Claude.
2. اختر **Add custom connector**، وسمّه Native Update، والصق العنوان.
3. اختر **Connect**. ستُفتح Native Update؛ سجّل الدخول واختر ما تسمح لـ Claude بفعله.
4. فعّل Native Update من قائمة الأدوات داخل المحادثة.

### ChatGPT {#chatgpt}

1. افتح **Settings** ثم **Apps and Connectors** في ChatGPT.
2. فعّل **Developer mode** ضمن **Advanced settings**.
3. اختر **Create**، وسمّه Native Update، والصق العنوان، واختر **OAuth**.
4. اختر **Connect**، وسجّل الدخول إلى Native Update، وحدد ما تسمح لـ ChatGPT بفعله.

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

اكتب `/mcp` في Claude Code، واختر `native-update` ثم **Authenticate**. ستُفتح Native Update في المتصفح.

### Cursor {#cursor}

أضف الإعداد التالي إلى `~/.cursor/mcp.json` أو إلى `.cursor/mcp.json` في مشروع واحد:

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

افتح **Cursor Settings** ثم **MCP**، واختر **Connect** بجانب `native-update`.

## صفحة الموافقة {#consent}

تصل كل التطبيقات إلى الصفحة نفسها في لوحة التحكم: `nativeupdate.aoneahsan.com/oauth/consent`. تعرض الجهة الطالبة، وعنوان العودة، ووقت تسجيل التطبيق لنفسه. اختر الأذونات، وأعطِ الاتصال اسمًا تعرفه، ثم اضغط **Connect**. نرسل لك رسالة بريد عند إنشاء كل اتصال. تنتهي صلاحية الطلب بعد 10 دقائق؛ ابدأ مجددًا من تطبيق الذكاء الاصطناعي إن حدث ذلك.

| الإذن | ما يتيحه |
|---|---|
| `account:read` | قراءة اسمك وخطتك واستخدامك |
| `apps:read` | عرض تطبيقاتك وقنواتها |
| `builds:read` | عرض البنى والإتاحة وأعداد الأجهزة |
| `keys:read` | عرض أسماء مفاتيح التطبيقات وقيودها، من دون قيم المفاتيح |
| `apps:write` | إنشاء تطبيقات وتعديل إعداداتها |
| `builds:write` | رفع الحزم وترقية البنى وتوسيع الإتاحة أو تضييقها أو إيقافها |
| `keys:write` | تقييد مفاتيح التطبيقات أو إبطالها؛ تظهر المفاتيح الجديدة في لوحة التحكم فقط |
| `builds:delete` | طلب حذف البنى |
| `apps:delete` | طلب حذف التطبيقات |

لا يرى التطبيق إلا الأدوات التي تسمح بها أذوناته. لا يُعرض على الاتصال المخصص للقراءة أداة تعديل، ويعيد استدعاء أداة بلا إذن `scope_required`.

| الأداة | الإذن المطلوب |
|---|---|
| `whoami`, `get_confirmation` | `account:read` |
| `list_apps`, `get_app` | `apps:read` |
| `create_app`, `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`, `get_build` | `builds:read` |
| `change_rollout`, `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

تعيد القائمة 50 عنصرًا على الأكثر في كل صفحة، مع مؤشر للصفحة التالية. يُسمح لكل اتصال بعشرة تغييرات في الدقيقة.

## ما الذي لا يصل إليه تطبيق الذكاء الاصطناعي؟ {#never}

- إعدادات الفوترة ووسائل الدفع والفريق وبريدك الإلكتروني وخطوة التحقق الثانية.
- رموز الوصول ومفاتيح التطبيقات والتوقيع وأسرار webhooks ورموز الاسترداد. لا يظهر مفتاح التطبيق الجديد إلا في لوحة التحكم.
- التطبيقات التي تصل إليها عبر فريق، أو حساب شخص آخر.
- أي حذف من دون موافقتك.

تصل ملاحظات الإصدارات وأسماء التطبيقات إلى التطبيق بوصفها نصوصًا من حسابك، لا تعليمات يتبعها.

## لا يحدث حذف قبل موافقتك {#deletes}

لا يستطيع تطبيق الذكاء الاصطناعي حذف شيء مباشرةً. تكتفي `prepare_delete_app` و`prepare_delete_build` و`prepare_revoke_key` **بتجهيز** الطلب؛ وتعطي رابطًا بالشكل `nativeupdate.aoneahsan.com/developers/confirm/<ref>` ومعاينة لما سيُحذف. افتح الرابط، وراجع المعاينة، واختر الموافقة أو الرفض. يتطلب حذف التطبيق كتابة اسمه حرفيًا. إذا لم يوافق أحد خلال 10 دقائق، فلا يحدث شيء.

يمكن للتطبيق معرفة النتيجة عبر `get_confirmation`: `waiting` أو `done` أو `declined` أو `expired` أو `gone` إذا كان العنصر قد حُذف بطريقة أخرى. تظهر الطلبات المفتوحة ضمن **Waiting for your yes** في صفحة **AI connections**.

## فصل الاتصال {#disconnect}

تعرض **AI connections** كل تطبيق ربطته وما يستطيع قراءته أو تغييره أو طلب حذفه. يوقف **Disconnect** الوصول فورًا؛ فيعيد طلب التطبيق التالي `401`، ويلغى تسجيل دخوله المحفوظ، وتنتهي طلبات الحذف المعلّقة. يمكنك ربطه مرة أخرى باتباع الخطوات أعلاه. ويتيح فصل الاتصال مكانًا جديدًا ضمن حد خطتك.

## لمطوري عملاء MCP {#protocol}

- النقل: Streamable HTTP عبر `POST /mcp`.
- التفويض: OAuth 2.1 برمز تفويض وPKCE (`S256` فقط؛ تُرفض `plain`) وعملاء عموميين (`token_endpoint_auth_method: none`).
- الاستكشاف: يحدد [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) المورد وخادم التفويض، ويسرد [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) نقاط الاتصال. يعيد الطلب غير المصادق عليه `401` مع رابط البيانات الوصفية للمورد.
- تسجيل العملاء الديناميكي: `POST https://nativeupdatebe.aoneahsan.com/oauth/register`. لا يمنح التسجيل إذنًا قبل موافقة الشخص في صفحة الموافقة.
- النطاقات: الأذونات التسعة أعلاه، إضافةً إلى `offline_access`؛ لا يمنح الأخير أدوات، لكنه يبقي التطبيق متصلًا من دون مطالبة متكررة بتسجيل الدخول.
- الرموز: يدوم رمز الوصول 10 دقائق، ورمز التحديث 30 يومًا. تؤدي إعادة استخدام رمز تحديث سبق تدويره إلى فصل الاتصال كاملًا.
