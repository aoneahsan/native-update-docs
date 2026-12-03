---
sidebar_position: 4
title: تحديث الخلفية — الأحداث
description: الأحداث التي تصدر عند انتهاء فحص مجدول أو ظهور إشعار تحديث أو التفاعل معه.
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update background events]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# تحديث الخلفية — الأحداث

تفحص مهام الخلفية الأصلية توفر التحديثات؛ لا تنزّل حزمة Live Update أو تجهزها أو تطبقها. تمثل هذه الأحداث ملاحظات من الشيفرة الأصلية، ولا يتوفر مستمع JavaScript إلا أثناء تشغيل WebView والجسر. قد تعمل المهمة والتطبيق مغلق؛ لذا **لا تعتمد على مستمع الأحداث وحده لتسجيل نتيجة فحص الخلفية**. افحص الحالة مجددًا عند فتح التطبيق.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

يتضمن النوع الحالات `checking` و`downloading` و`installing`، لكن مهام Android وiOS الحالية ترسل حالة ختامية فقط: `completed` أو`failed`. ترسل معها `percent: 100`؛ وليست هذه نسبة تقدم التنزيل.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

اشترك أثناء تشغيل التطبيق إذا احتجت بيانات تشخيص:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

قد تعمل المهمة دون WebView نشط. لا يُعاد إنشاء مستمع جلسة سابقة داخل تطبيق مغلق. لنتيجة فورية في الواجهة استخدم `checkForUpdate()`؛ وللعمل المجدول اعتمد إشعار النظام وافحص الحالة عند استئناف التطبيق.

## `backgroundUpdateNotification`

يرسل مدير الإشعارات الأصلي `shown` عندما ينشر إشعار توفر تحديث. وقد يرسل الإجراء `tapped` أو`dismissed` أثناء نشاط الجسر. لا يعني الحدث تنزيل حزمة.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

في شاشة التحديث، افحص التوفر من جديد ثم نفّذ مسار التنزيل والتطبيق الصريح في الواجهة. تتطلب `applyUpdate()` حزمة منزّلة محددة؛ استدعاؤها بلا حزمة عقب فحص الخلفية ليس مسار تثبيت صالحًا. قد يسلّم النظام الإشعار دون إرسال حدث إلى WebView مغلق، لذا تعامل مع فتح التطبيق واستئنافه مستقلًا عن المستمع.

<div className="nu-author-card">
تُعرَّف أنواع الأحداث في <code>src/definitions.ts</code>، وتحقق الفريق من سلوك Android وiOS الأصلي في <strong>2026-12-02</strong>.
</div>
