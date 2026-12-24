---
sidebar_position: 9
title: "الانتقال إلى عنوان API الجديد"
description: "خادم Native Update موجود الآن على api.nativeupdate.com، والعنوان القديم ما زال يستجيب. ما الذي تغيّره في تطبيقك ونصوصك البرمجية وتطبيقات الذكاء الاصطناعي، ومتى."
keywords: [عنوان native-update API, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# الانتقال إلى عنوان API الجديد

في 24 ديسمبر 2026 انتقل خادمنا إلى `https://api.nativeupdate.com`. أما العنوان السابق `https://nativeupdatebe.aoneahsan.com` فما زال يستجيب لكل طلب، ولذلك يستمر تطبيق نشرته العام الماضي في تلقي تحديثاته اليوم.

نريد إيقاف العنوان القديم يومًا ما. ولن يحدث ذلك إلا بعد شهر كامل لا يستخدمه فيه أحد، ولوحة التحكم تخبرك إن كان شيء لديك ما زال يستخدمه.

## ما الذي يتغير وما الذي يبقى

| مكان الضبط | القديم | الجديد |
|---|---|---|
| `serverUrl` في تطبيقك | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts` إن كنت تستخدمه | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` أو `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| واجهة الإدارة API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| تطبيقات الذكاء الاصطناعي (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

تبقى معرّفات التطبيقات ومفاتيح API ورموز الوصول ومفاتيح التوقيع كما هي. وكذلك webhooks: نحن من يتصل بك، والتوقيع يُنشأ بالطريقة نفسها.

## تطبيقك

غيّر `serverUrl`. وإن كنت تضبط `allowedHosts` فغيّره في الإصدار نفسه، لأن الحزم تُنزَّل من العنوان الذي يتصل به تطبيقك.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

انشره مع إصدار المتجر القادم، أو أرسله كتحديث مباشر. وفي حالة التحديث المباشر اجعله يُطبَّق عند التشغيل التالي لا في منتصف الجلسة: تُقفل الإعدادات بمجرد تنفيذ `initialize()`.

من لا يحدّث تطبيقه يبقى على العنوان القديم، ويستمر في العمل لديه.

## النصوص البرمجية وأداة CLI

إن لم تضبط خادمًا من قبل فحدّث `native-update` وانتهى الأمر: العنوان الجديد هو الافتراضي في CLI. وإن ضبطته فغيّر `NATIVE_UPDATE_SERVER` أو `--server`. وما دامت الأداة تشير إلى العنوان القديم فإنها تكتب سطرًا واحدًا في stderr، فلا يتغير الخرج الذي تعالجه.

## تطبيقات الذكاء الاصطناعي

أزل Native Update من Claude أو ChatGPT أو Cursor، ثم أضفه من جديد بالعنوان الجديد. خطوات كل تطبيق في [ربط تطبيق ذكاء اصطناعي](../developers/assistants.md).

## كيف أعرف أن الأمر نجح؟

يحمل كل رد من العنوان القديم ترويسة `Deprecation` ورابط `Link` إلى المسار نفسه على العنوان الجديد. أما العنوان الجديد فلا يرسل أيًّا منهما.
