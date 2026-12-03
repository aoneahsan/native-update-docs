---
sidebar_position: 4
title: "Background Update — Events"
description: "طے شدہ چیک کے ختم ہونے یا اپ ڈیٹ notification دکھنے اور استعمال ہونے پر آنے والے events۔"
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update background events]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — Events

Native background workers صرف دستیابی چیک کرتے ہیں؛ Live Update بنڈل نہ ڈاؤن لوڈ، نہ محفوظ اور نہ نافذ کرتے ہیں۔ یہ events، native code کی مشاہداتی خبر ہیں۔ JavaScript listener صرف تب دستیاب ہوتا ہے جب ایپ کی WebView اور bridge چل رہی ہوں۔ Worker بند ایپ میں بھی چل سکتا ہے، اس لیے **background نتیجے کا واحد ریکارڈ event listener نہ بنائیں**۔ ایپ کھلنے پر دوبارہ چیک کریں۔

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

Type میں `checking`، `downloading` اور `installing` statuses موجود ہیں، مگر موجودہ Android اور iOS background workers صرف آخری `completed` یا `failed` بھیجتے ہیں۔ اس event میں `percent: 100` ڈاؤن لوڈ کی پیش رفت نہیں بتاتا۔

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

تشخیص درکار ہو تو ایپ چلتے وقت listener لگائیں:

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

Worker، WebView کے بغیر بھی چل سکتا ہے۔ گزشتہ بار ایپ کھلنے پر لگایا listener بند ایپ میں دوبارہ نہیں بنتا۔ فوری foreground نتیجے کے لیے `checkForUpdate()` استعمال کریں۔ طے شدہ background کام میں native notification اور ایپ resume ہونے پر status دیکھیں۔

## `backgroundUpdateNotification`

Native notification manager، اپ ڈیٹ دستیاب ہونے کا notification شائع کرے تو `shown` بھیجتا ہے۔ ایپ bridge فعال ہو تو notification پر عمل سے `tapped` یا `dismissed` آ سکتا ہے۔ اس event کا مطلب بنڈل ڈاؤن لوڈ ہونا نہیں۔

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

اس screen پر دستیابی دوبارہ چیک کریں، پھر واضح foreground download اور apply flow چلائیں۔ `applyUpdate()` کو منتخب، پہلے سے ڈاؤن لوڈ شدہ بنڈل چاہیے؛ background check کے بعد بنڈل دیے بغیر اسے کال کرنا درست تنصیب نہیں۔ نظام بند WebView تک event پہنچائے بغیر notification دے سکتا ہے، اس لیے ایپ launch اور resume کو listener سے الگ سنبھالیں۔

<div className="nu-author-card">
Events کی شکل <code>src/definitions.ts</code> میں ہے؛ native رویہ <strong>2026-12-02</strong> کو Android اور iOS workers سے ملایا گیا۔
</div>
