---
sidebar_position: 1
title: Android الأصلي (Kotlin وJava)
description: تحديثات OTA موقّعة للملفات، وتحديث Google Play وتقييمه داخل التطبيق، لتطبيقات Android الأصلية باستخدام com.aoneahsan:native-update-android.
keywords: [native android ota, تحديث ملفات kotlin, مكتبة android in-app update, play in-app review kotlin]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Android الأصلي (Kotlin وJava)

تأتي `com.aoneahsan:native-update-android` بوظائف Native Update إلى تطبيق Android مكتوب بـKotlin أو Java، باستخدام حساب إضافة Capacitor وترخيصها ولوحة تحكمها نفسها.

**ما تحدّثه:** *حزمة ملفات*، وهي ZIP للملفات التي يقرؤها التطبيق، مثل الصور وتهيئة JSON والنصوص، وليست شيفرة تنفيذية. لا يسمح Google Play لتطبيق أصلي بتنزيل شيفرة، ولا يعرض الخادم حزمة شيفرة لتطبيق أصلي. انشر تغييرات الشيفرة عبر المتجر؛ ويمكن لمساعد تحديث Play في المكتبة توجيه الناس إليها.

| الحزمة | `com.aoneahsan:native-update-android` |
|---|---|
| الإصدار | 1.3.0 |
| Android | minSdk 26، وتجميع مقابل API 36، وJava 21 |
| التبعيات | kotlinx-coroutines وandroidx.activity وتحديث Play وتقييمه؛ لا مكتبة HTTP. |

## التثبيت

توجد المكتبة على GitHub Packages، الذي يطلب رمز GitHub حتى لقراءة الحزمة. أنشئ رمزًا بصلاحية `read:packages` فقط، واحتفظ به خارج المستودع في `~/.gradle/gradle.properties` أو متغير بيئة.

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

## بدء التشغيل

استدعِ `init` في `Application.onCreate` قبل أن تقرأ أي شاشة ملفًا محدّثًا. هنا يفحص بدء التشغيل سلامة الحزمة وحالات التراجع ووجود ملف تطبيق جديد.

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

بعد ظهور أول شاشة وعملها، عند كل بدء:

```kotlin
NativeUpdate.notifyAppReady()
```

## قراءة الملفات المحدّثة

طابق مسارات ملفات APK داخل الحزمة: يستبدل `config/flags.json` في ZIP الملف `assets/config/flags.json`. يعيد `file()` النسخة المحدّثة أو `null` إذا لم تحتوها الحزمة النشطة.

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## الفحص والتنزيل

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

يحوّل `download(info, Activation.NOW)` الحزمة فورًا. الإعداد الافتراضي `NEXT_START` لا يغيّر الملفات تحت شاشة معروضة. في Java، كل استدعاء موسوم `@JvmStatic`؛ استخدم `checkForUpdateAsync` و`downloadAsync`، وتعمل استدعاءات العودة على الخيط الرئيسي.

## نشر حزمة

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

يحدد `--payload-type assets` أن ZIP يحتوي ملفات. لا يُعرض على تطبيق Capacitor أو React Native، ولا تُعرض حزمة ويب على هذه المكتبة.

## الحد الأدنى للإصدار {#update-floor}

يمكنك تعيين حد أدنى لإصدار التطبيق في Native Update. يحاول الجهاز الذي يشغّل إصدارًا أقدم أن يحدّث نفسه، ثم يُعلم المستخدم، وفي وضع الحظر يتوقف عند شاشة حظر كاملة. يقرأ التطبيق الحد الأدنى بعد رسم الشاشة الأولى من التشغيل البارد، ثم عند كل عودة إليه. ولا يعمل شيء على مؤقّت.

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

دون الحد الأدنى:

1. يحدّث الجهاز نفسه أولًا: تحديث Play الفوري على Android، ثم حزمة موقّعة للتشغيل التالي. وفي هذه المرة الأولى يكون الحكم `WAIT` مدة لا تتجاوز 10 دقائق (مدة انتظار التشغيل الأول المحددة مع الحد الأدنى)، فلا يعرض تطبيقك شيئًا بعد. يُستدعى `UpdateFloor.status(context)` مرة أخرى عند `floor.waitUntil` أو عند العودة التالية إلى التطبيق، من دون إرسال أي طلب.
2. يعرض كل تشغيل بارد لاحق إشعارك مع عدد مرات التشغيل المتبقية. ولا تُحسب العودة إلى التطبيق تشغيلًا أبدًا.
3. في الثالث من مرات التشغيل هذه (يمكن ضبط العدد من 1 إلى 50) يرسل الجهاز إلى Native Update تقريرًا واحدًا عن كونه عالقًا مع سجل تحديثه. وفي وضع الحظر يعرض تطبيقك شاشة الحظر منذ ذلك الحين، وفي وضع المراقبة، وهو الافتراضي، يبقى الإشعار.
4. يرسل الجهاز الذي يبلغ الحد الأدنى إشارة تعافٍ واحدة.

الإشعار وشاشة الحظر من شاشات تطبيقك وبكلماتك: لا يرسم SDK شيئًا. يفتح زر «التحديث الآن» رابط Play المحدد مع الحد الأدنى، أو أي رابط HTTPS آخر محدد معه، أو صفحة هذا التطبيق في Play. ومن دون اتصال لا يُحسب أي تشغيل ولا يُرسل أي تقرير، ويلتزم الجهاز بآخر حد أدنى قرأه. يحمل التقرير الإصدارات ونظام التشغيل وطراز الجهاز ونوع الشبكة وسجل التحديث مع معرّف تثبيت عشوائي ينشئه SDK، ولا شيء شخصيًا.

يتخطى `UpdateFloorOptions(storeUpdate = false)` أو `UpdateFloorOptions(otaUpdate = false)` تلك الخطوة من التحديث الذاتي. في Java: `UpdateFloor.checkAsync(activity, FloorTrigger.COLD_START, callback)`، ومعه `statusAsync` و`updateNowAsync` و`resetAsync`.

للمزيد: [تعيين حد أدنى للإصدار](/how-to/set-an-update-floor).

## ما الذي تضمنه؟

- **السلامة:** لا تُستخدم الحزمة إلا بعد مطابقة SHA-256 والتحقق من توقيع RSA-SHA256 بمفتاحك العام. يُعاد الفحص عند كل بدء جديد. لا يمكن تعطيل التواقيع إلا في بناء قابل للتصحيح.
- **الأمان عند الفك:** تُرفض أي مادة تغادر مجلدها (Zip-Slip) وأي حزمة تتجاوز حدود الحجم، افتراضيًا 100 MB للتنزيل و300 MB بعد الفك.
- **التراجع:** إذا لم تصل الحزمة الجديدة إلى `notifyAppReady()` خلال محاولتي تشغيل جديدتين، تعود سابقتها ولا تُعرض الحزمة المعطوبة على الجهاز مرة أخرى.
- **ملف تطبيق جديد:** يُخرج تحديث المتجر أو التثبيت المباشر الحزم المصممة للبناء الأقدم من الخدمة.
- **القرص:** بعد بدء سليم، لا تُحتفظ إلا بالحزمة النشطة وهدف التراجع وتنزيل مجهّز.
- **التنزيلات الجزئية منذ 1.2.0:** إذا شغّل الجهاز إصدارًا ما زال الخادم يحتفظ به، ينزّل ترقيع `NUDELTA/1` صغيرًا ويعيد بناء الحزمة الجديدة من الحالية، ثم يفحصها كحزمة كاملة. يعود إلى التنزيل الكامل عند أي مشكلة.

## تحديث Google Play والتقييم داخل التطبيق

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

يتوفر تدفق التحديث الفوري فقط؛ أما التدفق المرن فيعيد تشغيل التطبيق عند اكتمال تنزيله. يُعيد البناء المثبّت خارج Google Play `NOT_PLAY_INSTALL`؛ وجّه أصحابه إلى صفحة التنزيل لديك.

## رموز الأخطاء

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED` في `NativeUpdateException.code`. لا تتضمن الرسائل مسارات ملفات أو مفاتيح.
