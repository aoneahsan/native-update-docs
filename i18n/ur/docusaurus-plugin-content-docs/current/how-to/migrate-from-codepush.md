---
sidebar_position: 4
title: "CodePush سے منتقلی"
description: "Microsoft CodePush سے native-update پر عملی منتقلی: تصورات کا موازنہ، دونوں کو عارضی طور پر ساتھ چلانا اور عام غلطیوں سے بچنا۔"
keywords: [codepush migration, native-update vs codepush, app center retirement migration, capacitor codepush alternative, react-native-code-push migration]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# CodePush سے منتقلی

Microsoft نے App Center، 31 مارچ 2025 کو بند کیا۔ production میں CodePush استعمال کیا ہو تو OTA جاری رکھنے کے لیے متبادل درکار ہے۔ `native-update` کی طرف منتقلی میں زیادہ تر API calls کے نام اور backend بدلتے ہیں، مگر بنڈل پر دستخط کا ایک اہم فرق پہلے سمجھیں۔

## یہ رہنما کس کے لیے ہے

آپ کی Capacitor یا Cordova ایپ `cordova-plugin-code-push` یا Capacitor wrapper سے CodePush چلا رہی ہے، اور کم سے کم رکاوٹ کے ساتھ OTA جاری رکھنا چاہتے ہیں۔ `react-native-code-push` استعمال کرنے والے React Native پروجیکٹ کے بنڈل کا فارمیٹ مختلف ہے؛ ان کے لیے الگ منتقلی چاہیے، اگرچہ نیچے کا تصوری موازنہ مدد دیتا ہے۔

اگر CodePush بنیادی طور پر analytics یا staging-deployment کے لیے تھا، تو اس کے native-update متبادل موجود ہیں مگر backend اور channels کی ہدایات بھی تفصیل سے پڑھیں۔

## تصورات کا موازنہ

| CodePush | `native-update` میں متبادل |
|---|---|
| Deployment (`Staging` / `Production`) | Channel (`staging` / `production`)۔ |
| Deployment key | ایک ایپ کی API key، جو تمام channels میں چلتی ہے۔ |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`، پھر `downloadUpdate()` اور `set({ ...bundle, applyOn: 'next-start' })` یا `applyUpdate()`۔ Native `sync()` صرف چیک کرتا ہے۔ |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`۔ |
| `codePush.allowRestart()` / `disallowRestart()` | ابھی دستیاب نہیں؛ [Core lifecycle](/reference/sdk/core/lifecycle) دیکھیں۔ |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`۔ |
| لازمی updates | بنڈل کا `mandatory` boolean، dashboard یا upload API میں۔ |
| فیصدی rollout | ہر build کا `Rollout %`۔ |
| خراب rollout روکنا | `Rollout %` کو `0` کریں یا `Is Active` بند کریں؛ نئی ترسیل رکے گی۔ پہلے نصب کرنے والی ڈیوائسز کو مقامی rollback یا درست ریلیز چاہیے؛ [خراب بنڈل سے واپسی](./roll-back-bundle.md) دیکھیں۔ |
| Diff packages | Delta patches؛ صرف بدلی فائلیں جاتی ہیں، patch نہ لگے تو مکمل بنڈل آتا ہے۔ |
| CodePush میں اختیاری دستخط | `native-update` میں لازمی؛ نیچے مرحلہ 3۔ |

## مرحلہ 1 — بیک اینڈ تیار کریں

[Backend تعارف](/backend/overview) میں API معاہدہ اور سرور کے راستے درج ہیں:

- [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) کی ہوسٹڈ سروس، CodePush جیسی managed خدمت؛ Free اور paid plans ہیں۔
- اپنا سرور جو [API Contract](/backend/api-contract) نافذ کرے، اگر data کا اختیار اپنے پاس رکھنا ہو۔
- منتقلی کی آزمائش کے لیے ہوسٹڈ یا اپنے بیک اینڈ پر الگ test channel استعمال کریں۔ CLI کا مقامی inspection server، v5 ڈیوائس update contract نافذ نہیں کرتا۔

سائن اَپ یا سرور deploy کرنے کے بعد ڈیش بورڈ میں ایپ بنائیں۔ سرور کا جاری کردہ `app_id` UUID اور تخلیق کے وقت ایک بار دکھائی جانے والی API کلید محفوظ کریں۔ یہ UUID، `capacitor.config.ts` میں موجود مقامی پیکیج شناخت کنندہ سے مختلف ہے۔

## مرحلہ 2 — CodePush کے ساتھ `native-update` نصب کریں

```bash
yarn add native-update
npx cap sync
```

ابھی `cordova-plugin-code-push` یا اس کا wrapper نہ ہٹائیں۔ Test کے دوران دونوں نصب ہو سکتے ہیں؛ ان کی state الگ ہے۔ مرحلہ 6 میں CodePush ہٹائیں گے۔

## مرحلہ 3 — Signing keys بنائیں

CodePush میں دستخط اختیاری تھے؛ `native-update` کو `.sig` فائل چاہیے اور غلط یا غیر دستخط شدہ بنڈل مسترد ہوتا ہے۔ keypair بنائیں:

```bash
npx native-update keys generate --type rsa --size 4096
```

`keys/private-*.pem` کو CI secret manager میں رکھیں۔ `keys/public-*.pem` کا مواد `native-update.config.js` میں دیں۔ نجی key کے راستے کو `.gitignore` میں رکھیں۔

اگر صنعت یا معاہدے میں code signing لازم ہے تو اس طریقے سے وہ شرط پوری کرنے میں مدد ملتی ہے، مگر build pipeline میں ایک اضافی مرحلہ شامل ہوگا۔

## مرحلہ 4 — API calls بدلیں

عام CodePush طریقہ:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

`native-update` میں:

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Native check ایک ہی کال میں download یا install نہیں کرتا۔ ہر پرانی CodePush کال دیکھیں اور download و apply کا وقت طے کریں۔ واپس آنے والے objects بھی الگ ہیں؛ [Live Update Types](/reference/sdk/live-update/types) دیکھیں۔

### `sync` options کا موازنہ

| CodePush option | `native-update` میں متبادل |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | download کے بعد `applyUpdate(bundle.bundleId)`؛ ایپ دوبارہ لوڈ ہوتی ہے۔ |
| `installMode: InstallMode.ON_NEXT_RESTART` | download کے بعد `set({ ...bundle, applyOn: 'next-start' })`۔ |
| `installMode: InstallMode.ON_NEXT_RESUME` | Native `sync()` خود نہیں کرتا؛ app resume handler میں بنڈل لگائیں۔ |
| `mandatoryInstallMode` | upload پر `mandatory: true`۔ |
| `updateDialog` | موجود نہیں؛ React، Vue یا اپنی UI سے `checkForUpdate()` اور تصدیق پر `downloadUpdate()` کال کریں۔ |

## مرحلہ 5 — پہلا بنڈل بنائیں، دستخط اور اپ لوڈ کریں

CodePush کی `code-push release ...` ایک کمانڈ تھی۔ یہاں دستخط شامل کرنے کے لیے مراحل الگ ہیں:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
# Upload via dashboard, or POST to /api/v1/bundles/upload — see API Contract.
```

CI میں یہ مراحل اور upload جوڑنے کے لیے [CI/CD رہنما](./ci-cd-github-actions.md) دیکھیں۔

## مرحلہ 6 — کچھ عرصہ ساتھ چلائیں، پھر CodePush ہٹائیں

1. دونوں پلگ اِن والی binary جاری کریں۔ CodePush فعال OTA راستہ رہے؛ `native-update` ابھی check یا download نہ کرے۔
2. اندرونی dev یا staging گروپ کو `native-update` دیں؛ ان کے لیے CodePush روکیں۔
3. تقریباً ایک ہفتہ crash، تنصیب اور rollback کی شرح کو CodePush کے سابقہ اعداد سے ملائیں۔
4. حالت درست ہو تو نئی binary جاری کریں جس میں ایپ `checkForUpdate()`، `downloadUpdate()` اور `set({ ...bundle, applyOn: 'next-start' })` یا `applyUpdate()` استعمال کرے۔ CodePush calls ہٹائیں، مگر اس کا نصب پلگ اِن ابھی غیر فعال رہ سکتا ہے۔
5. تقریباً مزید دو ہفتے بعد CodePush پلگ اِن بھی ہٹا کر binary جاری کریں، تاکہ دیر سے update کرنے والے صارفین کا وقفہ گزر جائے۔

دونوں پلگ اِن الگ filesystem جگہوں پر بنڈلز رکھتے ہیں؛ منتقلی کے دوران کچھ storage دوہری لگ سکتی ہے، جو پرانا پلگ اِن ہٹنے پر واپس ملتی ہے۔

## عام غلط فہمیاں

**CodePush deployment keys براہ راست منتقل نہیں ہوتیں۔** وہاں ہر deployment کی الگ key تھی۔ یہاں عموماً ہر ایپ کی ایک key تمام channels میں چلتی ہے۔ ہر channel کی الگ key چاہیے تو issue درج کریں؛ schema میں گنجائش ہے مگر dashboard UI ابھی نہیں۔

**دو `sync()` calls مختلف ہیں۔** CodePush ایک کال میں download اور apply کر سکتا تھا۔ Android اور iOS پر `native-update.sync()` صرف چیک کرتا ہے۔ ہر سابقہ CodePush call site کا جائزہ لیں اور الگ download، `set()` یا `applyUpdate()` منتخب کریں۔

**Delta patch ناکام ہو تو مکمل بنڈل آتا ہے۔** سرور کے پاس ڈیوائس کا موجودہ version ہو اور `NUDELTA/1` patch ملے تو کلائنٹ اسے ڈاؤن لوڈ اور تصدیق کرتا ہے، پھر دوبارہ بنے بنڈل کی بھی تصدیق کرتا ہے۔ ورنہ مکمل ZIP آتا ہے۔ بچت versions کے فرق پر منحصر ہے۔

**لازمی اپ ڈیٹ کا app flow خود بنائیں۔** CodePush کے `sync({mandatoryInstallMode: IMMEDIATE})` کے برعکس یہاں check جواب میں `mandatory` ملتا ہے۔ ایپ download، apply اور restart کی وضاحت طے کرتی ہے؛ ایک کال والا native `sync()` install نہیں۔

**Web متبادل بھی ہے۔** CodePush میں PWA حصہ الگ ہو تو `native-update` کا web target اسی code میں service-worker-aware update prompt API دیتا ہے؛ [Web رہنما](/platforms/web) دیکھیں۔

## تصدیق

ساتھ چلانے کے چوتھے مرحلے کے بعد:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

Dashboard کے Build صفحے پر test گروپ کے ساتھ downloads اور installs بڑھنے چاہییں۔ CodePush بھی اسی گروپ کو update دے رہا ہو تو دونوں بنڈلز دستیاب ہو سکتے ہیں، مگر ایپ کا فعال codepath ہی کسی ایک کو لگاتا ہے۔

## متعلقہ صفحات

- [پہلی OTA اپ ڈیٹ](/tutorials/first-ota-update) — ہر ایپ کے لیے مکمل سلسلہ۔
- [Live Update Methods](/reference/sdk/live-update/methods) — باقی CodePush calls کا متبادل ڈھونڈیں۔

## دیکھ بھال

[Native Update ٹیم](/about)، `native-update` اور اس صفحے کی دیکھ بھال کرتی ہے۔
