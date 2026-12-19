---
sidebar_position: 1
title: "مقامی Android (Kotlin اور Java)"
description: "com.aoneahsan:native-update-android کے ساتھ مقامی Kotlin یا Java Android ایپس میں دستخط شدہ asset OTA اپ ڈیٹس، Google Play in-app update اور review۔"
keywords: [native android ota, kotlin asset updates, android in-app update library, play in-app review kotlin, native-update-android]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# مقامی Android (Kotlin اور Java)

`com.aoneahsan:native-update-android`، Kotlin یا Java میں لکھی Android ایپ کو Native Update سے جوڑتا ہے۔ یہ Capacitor پلگ اِن والا ہی اکاؤنٹ، لائسنس اور ڈیش بورڈ استعمال کرتا ہے۔

**کیا اپ ڈیٹ ہوتا ہے؟** *Asset bundle*، یعنی ایپ کی پڑھی جانے والی فائلوں (تصاویر، JSON config، عبارت) کی ZIP، کوڈ نہیں۔ Google Play مقامی ایپ کو کوڈ ڈاؤن لوڈ کرنے کی اجازت نہیں دیتا، اور سرور مقامی ایپ کو code bundle پیش نہیں کرتا۔ کوڈ بدلنے کے لیے اسٹور ریلیز جاری کریں؛ لائبریری کی Play in-app update سہولت صارفین کو اس تک پہنچاتی ہے۔

| پیکیج | `com.aoneahsan:native-update-android` |
|---|---|
| ورژن | 1.3.0 |
| Android | minSdk 26، API 36 کے خلاف compile، Java 21 |
| Dependencies | kotlinx-coroutines، androidx.activity، Play app-update اور review؛ HTTP لائبریری نہیں۔ |

## تنصیب

لائبریری GitHub Packages پر ہے، جو پیکیج پڑھنے کے لیے بھی GitHub token مانگتا ہے۔ صرف `read:packages` والا token بنائیں اور ریپوزٹری سے باہر رکھیں: `~/.gradle/gradle.properties` یا environment variable میں۔

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.3.0")
}
```

## آغاز

کوئی screen اپ ڈیٹ شدہ فائل پڑھنے سے پہلے `Application.onCreate` میں `init` کال کریں۔ اسی جگہ cold-start کی سالمیت، واپسی اور نئی binary کی جانچ ہوتی ہے۔

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,          // the app's nu_app_ key
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY, // verifies every bundle
            ).build(),
        )
    }
}
```

ہر آغاز پر، پہلی screen درست کام کرنے لگے تو:

```kotlin
NativeUpdate.notifyAppReady()
```

## اپ ڈیٹ شدہ فائلیں پڑھیں

بنڈل میں APK کے assets کے راستے دہرائیں: ZIP کا `config/flags.json`، `assets/config/flags.json` کی جگہ لیتا ہے۔ `file()` اپ ڈیٹ شدہ فائل، یا فعال بنڈل میں نہ ہونے پر `null` دیتا ہے۔

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## چیک اور ڈاؤن لوڈ

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

`download(info, Activation.NOW)` فوری تبدیلی کرتا ہے۔ پہلے سے طے `NEXT_START`، دکھائی جا رہی screen کے نیچے فائلیں نہیں بدلتا۔ Java میں ہر کال `@JvmStatic` ہے؛ `checkForUpdateAsync` اور `downloadAsync` استعمال کریں، جن کے callbacks main thread پر آتے ہیں۔

## بنڈل شائع کریں

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets`، ZIP کو فائلوں کا بنڈل نشان زد کرتا ہے۔ Capacitor یا React Native ایپ کو یہ نہیں ملتا، اور اس لائبریری کو ویب بنڈل نہیں ملتا۔

## کم از کم ورژن {#update-floor}

Native Update میں ایپ کا کم از کم ورژن مقرر کریں۔ اس سے پرانا ورژن چلانے والی ڈیوائس پہلے خود کو اپ ڈیٹ کرنے کی کوشش کرتی ہے، پھر صارف کو بتاتی ہے، اور بلاک موڈ میں پوری اسکرین کے بلاک پر رک جاتی ہے۔ ایپ کم از کم ورژن کو کولڈ اسٹارٹ کی پہلی اسکرین بننے کے بعد پڑھتی ہے، اور ہر بار ایپ پر واپسی پر دوبارہ۔ ٹائمر پر کچھ نہیں چلتا۔

```kotlin
// After the first frame of a cold start. In onResume, pass FloorTrigger.RESUME.
lifecycleScope.launch {
    val floor = UpdateFloor.check(this@MainActivity, FloorTrigger.COLD_START)
    when (floor.verdict) {
        FloorVerdict.NOTICE -> if (!floor.noticeDismissed) showUpdateNotice(floor.startsLeft)
        FloorVerdict.BLOCK -> showUpdateBlock()
        FloorVerdict.WAIT, FloorVerdict.ALLOW -> Unit
    }
}

UpdateFloor.dismissNotice()                                        // the notice's close button
lifecycleScope.launch { UpdateFloor.updateNow(this@MainActivity) } // Update Now
```

کم از کم ورژن سے نیچے:

1. ڈیوائس پہلے خود کو اپ ڈیٹ کرتی ہے: Android پر Play کی فوری اپ ڈیٹ، پھر اگلے اسٹارٹ کے لیے دستخط شدہ بنڈل۔ اس پہلی بار میں نتیجہ زیادہ سے زیادہ 10 منٹ تک `WAIT` رہتا ہے (کم از کم ورژن میں مقرر پہلی بار کا انتظار)، اس لیے آپ کی ایپ ابھی کچھ نہیں دکھاتی۔ `floor.waitUntil` پر یا اگلی بار ایپ پر واپسی پر `UpdateFloor.status(context)` دوبارہ کال کریں؛ اس سے کوئی درخواست نہیں بھیجی جاتی۔
2. بعد کا ہر کولڈ اسٹارٹ باقی اسٹارٹس کے ساتھ آپ کی اطلاع دکھاتا ہے۔ ایپ پر واپسی کبھی اسٹارٹ نہیں گنی جاتی۔
3. ان میں سے تیسرے اسٹارٹ پر (1 سے 50 تک مقرر ہو سکتے ہیں) ڈیوائس اپنے اپ ڈیٹ لاگ کے ساتھ Native Update کو اٹکنے کی ایک رپورٹ بھیجتی ہے۔ بلاک موڈ میں آپ کی ایپ تب سے بلاک اسکرین دکھاتی ہے؛ نگرانی موڈ میں، جو ڈیفالٹ ہے، اطلاع برقرار رہتی ہے۔
4. کم از کم ورژن تک پہنچنے والی ڈیوائس بحالی کا ایک سگنل بھیجتی ہے۔

اطلاع اور بلاک آپ کی ایپ کی اپنی اسکرینیں ہیں، آپ کے الفاظ میں: SDK کچھ نہیں بناتا۔ “ابھی اپ ڈیٹ کریں” کم از کم ورژن میں دیا گیا Play کا لنک، وہاں دیا گیا کوئی اور HTTPS لنک، یا اس ایپ کا اپنا Play صفحہ کھولتا ہے۔ آف لائن ہونے پر نہ کوئی اسٹارٹ گنا جاتا ہے، نہ کوئی رپورٹ بھیجی جاتی ہے؛ ڈیوائس آخری بار پڑھے گئے کم از کم ورژن پر قائم رہتی ہے۔ رپورٹ میں ورژن، OS، ڈیوائس ماڈل، نیٹ ورک کی قسم اور اپ ڈیٹ لاگ ہوتے ہیں، SDK کے بنائے ہوئے ایک بے ترتیب انسٹال ID کے ساتھ، اور کچھ بھی ذاتی نہیں۔

`UpdateFloorOptions(storeUpdate = false)` یا `UpdateFloorOptions(otaUpdate = false)` خود کو اپ ڈیٹ کرنے کا وہ مرحلہ چھوڑ دیتا ہے۔ Java: `UpdateFloor.checkAsync(activity, FloorTrigger.COLD_START, callback)`، ساتھ میں `statusAsync`، `updateNowAsync` اور `resetAsync`۔

مزید: [کم از کم ورژن مقرر کریں](/how-to/set-an-update-floor)۔

## حفاظتی یقین دہانیاں

- **سالمیت:** بنڈل تبھی استعمال ہوتا ہے جب SHA-256 checksum اور عوامی کلید سے RSA-SHA256 دستخط درست ہوں۔ ہر cold start پر دونوں دوبارہ جانچے جاتے ہیں۔ دستخط صرف debuggable build میں بند کیے جا سکتے ہیں۔
- **حفاظت:** unpack کرتے وقت فولڈر سے باہر نکلنے والی entry (Zip-Slip) یا مقررہ سائز سے بڑی فائل مسترد ہوتی ہے؛ پہلے سے حد 100 MB ڈاؤن لوڈ اور 300 MB unpacked ہے۔
- **واپسی:** نیا بنڈل دو cold starts میں `notifyAppReady()` تک نہ پہنچے تو پچھلا بحال ہوتا ہے، اور خراب بنڈل اس ڈیوائس کو دوبارہ پیش نہیں کیا جاتا۔
- **نئی binary:** اسٹور یا sideload سے نئی binary آنے پر پرانی build کے بنڈلز غیر فعال ہوتے ہیں۔
- **Disk:** صحت مند آغاز کے بعد صرف فعال بنڈل، اس کی rollback نقل اور staged download رکھے جاتے ہیں۔
- **Delta ڈاؤن لوڈ (1.2.0+):** ڈیوائس کا موجودہ ورژن سرور پر ہو تو چھوٹا `NUDELTA/1` patch آتا ہے؛ اس سے نیا بنڈل بنتا اور مکمل ڈاؤن لوڈ جیسی جانچ سے گزرتا ہے۔ مسئلہ ہو تو مکمل بنڈل لیا جاتا ہے۔

## Play in-app update اور review

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

صرف فوری اپ ڈیٹ flow دیا جاتا ہے؛ flexible flow کا ڈاؤن لوڈ مکمل ہوتے ہی ایپ دوبارہ شروع ہو جاتی ہے۔ Google Play کے باہر سے نصب build کو `NOT_PLAY_INSTALL` ملتا ہے؛ ایسے صارفین کو اپنے ڈاؤن لوڈ صفحے پر بھیجیں۔

## خرابی کے کوڈ

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED`، جو `NativeUpdateException.code` میں آتے ہیں۔ پیغامات میں فائل کے راستے یا کلیدیں نہیں ہوتیں۔
