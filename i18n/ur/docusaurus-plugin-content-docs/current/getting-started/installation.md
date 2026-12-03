---
sidebar_position: 1
title: "تنصیب"
description: "موجودہ یا نئے Capacitor 9 پروجیکٹ میں native-update پلگ اِن نصب کریں؛ package، iOS pod، Android sync اور تصدیق کے مراحل۔"
keywords: [native-update install, capacitor plugin install, native-update setup, OTA install]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# تنصیب

اس رہنما سے موجودہ Capacitor 9 پروجیکٹ میں `native-update` نصب کریں۔ ابھی Capacitor پروجیکٹ نہیں تو پہلے [اس کی سرکاری ہدایات](https://capacitorjs.com/docs/getting-started) سے بنائیں۔ v5 کی کم از کم بنیاد Node.js 24.16+، Capacitor 9، iOS 16+ اور Android API 26+ ہے۔

## پہلے سے ضروری چیزیں

| چیز | کم از کم | وضاحت |
|---|---|---|
| Node.js | 24.16.0 | package اور CI یہی حد استعمال کرتے ہیں۔ |
| Yarn | 4.x (تجویز کردہ) | یہ پروجیکٹ Yarn 4.17 پر ہے؛ package استعمال کرنے والے اپنی ایپ کا package manager استعمال کر سکتے ہیں۔ |
| Capacitor | `@capacitor/core ^9.0.0` | پلگ اِن کی peer dependency؛ v5 پہلے majors معاونت نہیں کرتا۔ |
| Xcode | 15+ | صرف iOS builds کے لیے؛ Apple Silicon Mac بھی چلتا ہے۔ |
| Android Studio | Hedgehog (2023.1) یا نیا | صرف Android builds کے لیے۔ |
| JDK | 21 | Android build اور CI استعمال کرتے ہیں۔ |
| Android | API 26+ | پلگ اِن API 37 کے خلاف compile ہوتا ہے؛ target SDK ایپ طے کرتی ہے۔ |

## مرحلہ 1 — پیکیج شامل کریں

```bash
yarn add native-update
# or: npm install native-update
# or: pnpm add native-update
```

اس میں یہ شامل ہیں:

- TypeScript SDK (`dist/esm/`)
- CLI (`cli/index.js`، `native-update` bin کے نام سے)
- Android source (`android/src/main/`، Capacitor Gradle پلگ اِن خود ڈھونڈتا ہے)
- iOS source (`ios/Plugin/`، `NativeUpdate.podspec` سے متعلق)

## مرحلہ 2 — native پروجیکٹس sync کریں

```bash
npx cap sync
```

یہ ایک کمانڈ Android module کو رجسٹر کرتی ہے تاکہ اس کا manifest ایپ میں مل سکے، `android/app/capacitor.build.gradle` میں پلگ اِن شامل کرتی ہے، `ios/App/Podfile` میں pod درج کرتی ہے، اور Xcode موجود ہو تو iOS پر `pod install` چلاتی ہے۔ صرف ایک پلیٹ فارم کے لیے `npx cap sync ios` یا `npx cap sync android` چلائیں۔

## مرحلہ 3 — iOS کی ترتیب

`cap sync` کے بعد iOS workspace کھولیں:

```bash
cd ios/App && open App.xcworkspace
```

Live Update کے لیے عموماً `Info.plist` بدلنے کی ضرورت نہیں۔ **Background updates** کے لیے [iOS رہنما](/platforms/ios) میں درج یہ چیزیں درکار ہیں:

- **Background Modes** میں **Background fetch** اور **Background processing**
- `Info.plist` کے `BGTaskSchedulerPermittedIdentifiers` array میں پلگ اِن کا task identifier

## مرحلہ 4 — Android کی ترتیب

`npx cap sync` پلگ اِن module رجسٹر کرتا ہے۔ Android build کے بعد merged manifest دیکھیں۔ اختیاری background-service اندراجات `android/manifest-additions.xml` میں ہیں؛ فیچر کھولنے پر ان کا جائزہ لے کر شامل کریں۔ پلگ اِن یہ permissions استعمال کرتا ہے:

- `INTERNET` — ہمیشہ ملتی ہے
- `ACCESS_NETWORK_STATE` — نیٹ ورک کی حالت کے مطابق background checks
- `POST_NOTIFICATIONS` — Android 13+ پر، صرف background-update notifications کے لیے
- `FOREGROUND_SERVICE` پلگ اِن کے manifest میں درج ہے۔ موجودہ background workers صرف دستیابی چیک کرتے ہیں، بنڈل ڈاؤن لوڈ نہیں کرتے؛ host کے merged manifest میں foreground-service اندراجات کو ایپ کے حقیقی رویے سے ملائیں

Build کے بعد `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml` دیکھیں۔ مکمل permission audit [Android رہنما](/platforms/android) میں ہے۔

## مرحلہ 5 — تنصیب کی تصدیق

ایپ کے آغاز میں مختصر جانچ شامل کریں:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Cheap call — does not hit the network or take any action.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

ایپ چلائیں:

```bash
npx cap run ios     # or: npx cap run android
```

درست تنصیب پر `[native-update] initialized? false` آتا ہے۔ `false` اس لیے ہے کہ آپ نے ابھی `initialize()` نہیں کال کیا؛ یہ [Quick Start](/getting-started/quick-start) میں ہوگا۔ “Plugin not implemented on android/ios” آئے تو native source شامل نہیں ہوا۔ `npx cap sync` دوبارہ چلائیں اور Android پر `./gradlew clean` یا iOS پر `Product → Clean Build Folder` سے build صاف کریں۔

## مرحلہ 6 — اختیاری: CLI عالمی طور پر نصب کریں

مرحلہ 1 کے بعد CLI فوراً `npx native-update <command>` سے چلتی ہے۔ عالمی binary چاہیے تو:

```bash
yarn global add native-update
# or: npm install -g native-update

native-update --help
```

[Quick Start](/getting-started/quick-start) میں CLI سے signing keys اور پہلا بنڈل بنائیں گے۔

---

## عام تنصیب کی خرابیاں

### “Plugin not implemented on android”

`npx cap sync android` چلائیں، پھر Android Studio میں **Build → Clean Project** اور **Build → Rebuild Project** کریں۔ مسئلہ رہے تو `android/app/build.gradle` میں `implementation project(':native-update')` دیکھیں؛ Capacitor Gradle پلگ اِن اسے خود شامل کرتا ہے۔

### “Plugin not implemented on ios”

`cd ios/App && pod install --repo-update` چلائیں۔ Apple Silicon پر architecture کی خرابی ہو تو `arch -x86_64` کے ساتھ دوبارہ چلائیں۔

### “Cannot find module 'native-update' or its corresponding type declarations”

TypeScript server دوبارہ شروع کریں۔ VS Code میں Cmd+Shift+P → **TypeScript: Restart TS Server**۔ پیکیج کا `dist/esm/index.d.ts`، `package.json` کے `types` سے ملتا ہے، مگر editor cache پیچھے رہ سکتی ہے۔

### تنصیب پر `peerDependencies` تنبیہ

`native-update` v5 کو `@capacitor/core ^9.0.0` چاہیے۔ پرانا Capacitor major ہو تو پہلے native shell کو `npx @capacitor/cli@latest migrate` سے اپ ڈیٹ کریں۔

### پیکیج کے حجم کا سوال

پیکیج minified شکل میں 60 KB سے کم ہے اور tree-shake ہو سکتا ہے۔ صرف مطلوب imports کافی ہیں؛ الگ “lite” build نہیں۔

---

## اگلے مراحل

- **[Quick Start](/getting-started/quick-start)** — پہلی OTA اپ ڈیٹ کا سلسلہ۔
- **[CLI حوالہ](/reference/cli/overview)** — `keys generate`، `bundle create`، `bundle sign`۔
- **[بیک اینڈ کا تعارف](/backend/overview)** — ہوسٹڈ سروس یا اپنا سرور۔

---

<div className="nu-author-card">
Native Update ٹیم اس صفحے کی دیکھ بھال کرتی ہے۔ خرابی یا غیر واضح مرحلہ ملا؟ <a href="https://nativeupdate.aoneahsan.com/contact">ہمیں بتائیں</a>۔
</div>
