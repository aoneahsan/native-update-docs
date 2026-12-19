---
sidebar_position: 3
title: "App Update — اقسام"
description: "native-update کی App Update API کی TypeScript اقسام کا حوالہ، AppUpdateInfo اور OpenAppStoreOptions کی ہر فیلڈ، جدول اور مثالوں کے ساتھ۔"
keywords: [AppUpdateInfo, OpenAppStoreOptions, native-update types, in-app update types]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — اقسام

دو TypeScript interfaces، App Update API کی ساخت بتاتے ہیں۔ دونوں پیکیج کی root سے دستیاب ہیں:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

[`getAppUpdateInfo()`](./methods.md#getappupdateinfo) کا نتیجہ۔ زیادہ تر فیلڈز اختیاری ہیں، کیونکہ بنیادی Play Core اور iTunes lookup APIs انہیں مخصوص حالتوں میں ہی بھرتی ہیں۔

| فیلڈ | قسم | لازمی | وضاحت |
|---|---|---|---|
| `updateAvailable` | `boolean` | ہاں | اسٹور میں نئی binary ہو تو `true`۔ |
| `currentVersion` | `string` | ہاں | پلیٹ فارم کے مطابق موجودہ نصب binary کا ورژن۔ |
| `availableVersion` | `string` | نہیں | Android پر Play کا دستیاب version **code** string میں ملتا ہے؛ iOS پر update ہو تو App Store کا version string ملتا ہے۔ |
| `updatePriority` | `number` | نہیں | Android پر Play کی ترجیح 0–5 ملتی ہے۔ iOS پر اندرونی `minimumVersion` سے installed version کم ہو تو 5 آ سکتی ہے، ورنہ فیلڈ نہیں ہوتی۔ [ترتیب](./config.md) دیکھیں۔ |
| `immediateUpdateAllowed` | `boolean` | نہیں | Android پر ترجیح اور تازگی کے اصول `performImmediateUpdate()` کی اجازت دیں تو `true`۔ iOS اور web پر ہمیشہ `false`۔ |
| `flexibleUpdateAllowed` | `boolean` | نہیں | Android پر `startFlexibleUpdate()` کی اجازت ہو تو `true`۔ iOS اور web پر ہمیشہ `false`۔ |
| `clientVersionStalenessDays` | `number` | نہیں | صارف کے نصب ورژن کو نیا ترین ہوئے کتنے دن گزرے۔ «آپ کی ایپ N دن پرانی ہے» جیسی UI کے لیے۔ |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | نہیں | flexible update جاری ہو تو بھرا جاتا ہے۔ |
| `bytesDownloaded` | `number` | نہیں | جاری flexible update میں اب تک ڈاؤن لوڈ bytes۔ |
| `totalBytesToDownload` | `number` | نہیں | جاری flexible update کے کل bytes۔ |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### فیصلہ کرنے کا نمونہ

درست UX چننے کے لیے `AppUpdateInfo` کی بنیاد پر راستہ منتخب کریں:

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';                     // iOS / web fallback
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

---

## `OpenAppStoreOptions`

[`openAppStore()`](./methods.md#openappstore) کا اختیاری argument۔ کسی دوسری ایپ کا اسٹور صفحہ کھولنے سمیت مخصوص منزل دینے کے لیے اسے استعمال کریں۔ native defaults ہر platform پر مختلف ہیں؛ [ترتیب](./config.md) دیکھیں۔

| فیلڈ | قسم | لازمی | وضاحت |
|---|---|---|---|
| `appId` | `string` | نہیں | iOS پر عددی App Store ID، مثلاً `'1234567890'`؛ Android پر Java package name، مثلاً `'com.yourcompany.yourapp'`۔ |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

دونوں اسٹورز کے ID مختلف ہوں تو ہر platform پر درست `appId` دیں۔ Android پر installed app کا Play صفحہ کھولنے کے لیے اسے چھوڑ سکتے ہیں۔ iOS، Info.plist کا `AppStoreId` یا متعین `storeUrl.ios` سے نکالی ID بھی استعمال کر سکتا ہے۔

---

<div className="nu-author-card">
اقسام کی تعریفیں پلگ اِن ریپوزٹری کی <code>src/definitions.ts</code> سے <strong>2026-05-10</strong> کو ملائی گئیں۔ دستاویز: Native Update ٹیم۔
</div>
