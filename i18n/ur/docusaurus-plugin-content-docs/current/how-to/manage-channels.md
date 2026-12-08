---
sidebar_position: 1
title: "ریلیز چینلز سنبھالیں"
description: "production، staging، beta یا canary چینل کے ذریعے ایپ کا کوڈ بدلے بغیر مختلف ڈیوائس گروپس کو مختلف بنڈل ورژن پہنچائیں۔"
keywords: [native-update channels, ota release channels, capacitor staging beta, native-update setChannel, ota canary release]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# طریقہ: ریلیز چینلز سنبھالیں

آپ مختلف صارف گروپس کو مختلف بنڈلز دینا چاہتے ہیں: engineers کو `beta`، QA ٹیم کو `staging`، اور حقیقی صارفین کو `production`؛ وہ بھی ایپ دوبارہ بنائے بغیر۔ چینلز اسی کام کے لیے ہیں۔ یہ رہنمائی فرض کرتی ہے کہ آپ [پہلی OTA اپ ڈیٹ](/tutorials/first-ota-update) کم از کم ایک بار مکمل کر چکے ہیں۔

## بنیادی تصور

چینل، بنڈل پر لگا ایک نام ہے۔ ہر وقت ڈیوائس کا ایک متعین چینل ہوتا ہے۔ `/api/v1/updates/check` اسی چینل کا تازہ ترین فعال بنڈل دیتا ہے؛ دوسرے چینل کا نہیں۔ `staging` والی ڈیوائس غلطی سے `production` بنڈل نہیں لیتی، اور اس کے برعکس بھی۔

چینل کے نام پہلے سے مقرر نہیں۔ عام رواج:

| چینل | گروپ | رفتار |
|---|---|---|
| `production` | تمام حقیقی صارفین | صرف مستحکم ریلیز۔ |
| `staging` | QA ٹیم | production سے پہلے RC builds۔ |
| `beta` | خود شامل ہونے والے beta صارفین | ہفتہ وار یا ہر خصوصیت پر۔ |
| `canary` | engineers اور اندرونی testers | ہر build۔ |

پلگ اِن انہیں عام strings سمجھتا ہے؛ اپنی ٹیم کے مطابق نام رکھیں۔

## قدم 1 — ایپ میں چینلز درج کریں

ڈیش بورڈ (یا اپنے سرور کے admin حصے) میں ایپ کھول کر `channels` فیلڈ بدلیں۔ یہ قابلِ قبول چینل ناموں کی JSON فہرست ہے۔ ابتدائی قدر `["production"]` ہے۔ دوسرے شامل کریں:

```json
["production", "staging", "beta", "canary"]
```

یہ فہرست اپ لوڈ پر لاگو ہوتی ہے؛ ڈیش بورڈ کا «Build اپ لوڈ کریں» فارم اسی سے چینل چنتا ہے۔ ڈیوائس کسی بھی چینل string کی درخواست کر سکتی ہے؛ غیر موجود چینل پر `available: false` ملتا ہے۔

## قدم 2 — بنڈل بناتے وقت چینل لگائیں

CLI کا `bundle create`، `--channel` لیتا ہے؛ ابتدائی قدر `production`:

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

چینل بنڈل کی JSON metadata میں شامل ہوتا ہے۔ اپ لوڈ اسی کی بنیاد پر بنڈل درست چینل میں رکھتا ہے، اور ڈیش بورڈ اسے اس چینل کی تاریخ میں دکھاتا ہے۔

## قدم 3 — چلتی ایپ میں ڈیوائس کا چینل بدلیں

SDK کا `setChannel()` ڈیوائس کو دوسرے چینل پر لے جاتا ہے:

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // checks the new channel
```

نیا چینل اگلے آغاز پر بھی برقرار رہتا ہے۔ `checkForUpdate()`، `beta` کا تازہ ترین اہل بنڈل بتاتا ہے۔ نیا فعال بنڈل نہ ہو تو `update.available`، `false` ہوتا ہے اور ڈیوائس موجودہ بنڈل پر رہتی ہے۔ چیک خود اپ ڈیٹ نصب نہیں کرتا؛ صارف کی متوقع reload کے وقت واضح طور پر ڈاؤن لوڈ اور نافذ کریں۔

## قدم 4 — چینل منتخب کرنے کی UI

زیادہ تر ایپس چینل انتخاب صرف اندرونی صارفین کو دکھاتی ہیں۔ ایک عمومی نمونہ:

```ts
// Settings → "Developer" section, only visible to specific user roles.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // reloads the app
}
```

عام صارفین والی ایپ میں چینل کو سرور کے flag سے بھی متعین کر سکتے ہیں، تاکہ صارف تبدیلی نہ دیکھے۔ مگر اس flag کی قدر پر بھی آپ کے کوڈ کو `setChannel()` کال کرنا ہوگا۔

## قدم 5 — چینل کے درمیان ریلیز منتقل کریں

Promotion کا مطلب وہی artifact اگلے چینل میں پیش کرنا ہے۔ دو طریقے ہیں:

**دوبارہ اپ لوڈ۔** اسی source tree پر `bundle create --channel production` چلائیں، دستخط کریں اور اپ لوڈ کریں۔ یہ آسان ہے، مگر metadata میں وقت بدلنے سے بنڈل کا hash بھی بدلتا ہے؛ audit trail میں فرق آتا ہے۔

**ڈیش بورڈ میں چینل بدلیں۔** بعض بیک اینڈ، بشمول ہوسٹڈ سروس، `promote` endpoint دیتے ہیں جو build دوبارہ بنائے بغیر اس کی قطار نئے چینل میں نقل کرتا ہے۔ ہوسٹڈ ڈیش بورڈ کی Build screen پر «Production پر promote کریں» بٹن ہے۔ artifact کے bytes وہی رہتے ہیں؛ سخت audit والے ماحول میں یہ بہتر ہے۔

## عام مسائل

**ڈیوائس غلط چینل پر رہ گئی۔** صارف `beta` میں شامل ہوا پھر باہر نکلا۔ `setChannel('production')` فوراً چینل بدل دیتا ہے، مگر موجودہ بنڈل تب تک چلتا ہے جب تک دوسرا نافذ نہ ہو۔ اہل production بنڈل نہ ہو تو چینل بدلنے کے بعد `NativeUpdate.reset()` سے ایپ کا اصل بنڈل بحال کریں، پھر `production` پر اپ ڈیٹ چیک کریں۔

**چینل اور API کلید میں فرق۔** بعض بیک اینڈ API کلیدیں مخصوص چینلز تک محدود کرتے ہیں؛ ہوسٹڈ سروس پہلے سے ایسا نہیں کرتی۔ آپ کے سرور میں یہ پابندی ہو تو production-only کلید والی ڈیوائس `staging` پر check میں ناکام ہوگی۔ حل تمام چینلز تک رسائی والی فی ایپ ایک کلید ہے؛ [API معاہدہ ← کلید کی شرائط](/backend/api-contract#api-key-requirements) دیکھیں۔

**چینل نام کی غلطی۔** `Beta` اور `beta` الگ ہیں۔ config، ڈیش بورڈ، CLI اور SDK میں بڑے اور چھوٹے حروف کا فرق لاگو ہوتا ہے۔ نام ایک ہی lowercase صورت میں رکھیں۔

## تصدیق

ٹیسٹ ڈیوائس کو `staging` پر بدلنے کے بعد:

```bash
adb logcat | grep native-update    # Android
# or Console.app filter on the iOS device

# You should see:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

درخواست میں پھر بھی `channel=production` ہو تو `setChannel()` محفوظ نہیں ہوا؛ دیکھیں `await` استعمال ہوا تھا اور اردگرد کے کوڈ کی کوئی خرابی persistence سے پہلے تو نہیں آئی۔

## متعلقہ صفحات

- [خراب بنڈل کی نئی ترسیل روکیں](./roll-back-bundle.md) — دوسرے گروپس کو متاثر کیے بغیر چینل کے ذریعے ترسیل سنبھالیں۔
- [SDK حوالہ ← Live Update ← Methods ← setChannel](/reference/sdk/live-update/methods#setchannel) — مکمل method signature۔

## ذمہ دار ٹیم

[Native Update ٹیم](/about) `native-update` اور اس صفحے کو برقرار رکھتی ہے۔
