---
sidebar_position: 1
title: नेटिव Android (Kotlin और Java)
description: com.aoneahsan:native-update-android से नेटिव Kotlin या Java ऐप में हस्ताक्षरित OTA एसेट अपडेट, Google Play ऐप-भीतर अपडेट और समीक्षा।
keywords: [native android ota, kotlin asset updates, android in-app update library, play in-app review kotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# नेटिव Android (Kotlin और Java)

`com.aoneahsan:native-update-android` Kotlin या Java में लिखे Android ऐप में Native Update जोड़ता है। यह Capacitor प्लगइन वाला ही खाता, लाइसेंस और डैशबोर्ड इस्तेमाल करता है।

**क्या अपडेट होता है:** ऐप द्वारा पढ़ी जाने वाली फ़ाइलों—चित्र, JSON कॉन्फ़िगरेशन, पाठ—का *एसेट बंडल* ZIP; कोड कभी नहीं। Google Play नेटिव ऐप को कोड डाउनलोड करने नहीं देता और सर्वर नेटिव ऐप को कोड बंडल नहीं देता। कोड बदलाव स्टोर रिलीज़ से भेजें; लाइब्रेरी का Play ऐप-भीतर अपडेट सहायक उपयोगकर्ताओं को वहाँ पहुँचाता है।

| पैकेज | `com.aoneahsan:native-update-android` |
|---|---|
| संस्करण | 1.2.0 |
| Android | minSdk 26, API 36 से संकलित, Java 21 |
| निर्भरताएँ | kotlinx-coroutines, androidx.activity, Play app-update और review; कोई HTTP लाइब्रेरी नहीं। |

## इंस्टॉल करें

लाइब्रेरी GitHub Packages पर है, जो पैकेज पढ़ने के लिए भी GitHub टोकन माँगता है। केवल `read:packages` वाला टोकन बनाएँ। उसे रिपॉज़िटरी से बाहर `~/.gradle/gradle.properties` या वातावरण चर में रखें।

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
    implementation("com.aoneahsan:native-update-android:1.2.0")
}
```

## शुरू करें

किसी स्क्रीन के अपडेटेड फ़ाइल पढ़ने से पहले `Application.onCreate` में `init` बुलाएँ। वहाँ यह नई शुरुआत की अखंडता, रोलबैक और नई बाइनरी की जाँच करता है।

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

पहली स्क्रीन सही चलने के बाद, हर शुरुआत पर:

```kotlin
NativeUpdate.notifyAppReady()
```

## अपडेटेड फ़ाइलें पढ़ें

बंडल में APK के एसेट पथ जैसा ही पथ रखें: ZIP का `config/flags.json`, `assets/config/flags.json` की जगह लेता है। `file()` अपडेटेड प्रति देता है; सक्रिय बंडल में फ़ाइल न हो तो `null`।

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## जाँचें और डाउनलोड करें

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

`download(info, Activation.NOW)` तुरंत बदलता है। डिफ़ॉल्ट `NEXT_START` पहले से खुली स्क्रीन की फ़ाइलें नहीं बदलता। Java में हर कॉल `@JvmStatic` है; `checkForUpdateAsync` और `downloadAsync` लें, जिनके callback मुख्य थ्रेड पर चलते हैं।

## बंडल प्रकाशित करें

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` ZIP को फ़ाइलों का बंडल चिह्नित करता है। Capacitor या React Native ऐप को यह नहीं दिया जाता और इस लाइब्रेरी को वेब बंडल नहीं मिलता।

## इसकी गारंटी

- **अखंडता:** SHA-256 और आपकी सार्वजनिक कुंजी से RSA-SHA256 हस्ताक्षर मिलने पर ही बंडल इस्तेमाल होता है। हर नई शुरुआत पर दोबारा जाँच होती है। हस्ताक्षर केवल debuggable बिल्ड में बंद किए जा सकते हैं।
- **सुरक्षा:** ZIP खोलते समय फ़ोल्डर से बाहर जाने वाली प्रविष्टि (Zip-Slip) और आकार सीमा से अधिक सामग्री अस्वीकार होती है (डिफ़ॉल्ट 100 MB डाउनलोड, खुलने पर 300 MB)।
- **रोलबैक:** नया बंडल दो नई शुरुआतों में `notifyAppReady()` तक न पहुँचे तो लौटता है और उस डिवाइस को फिर नहीं दिया जाता।
- **नई बाइनरी:** स्टोर या साइडलोड अपडेट पुराने बिल्ड के बंडल हटाता है।
- **डिस्क:** स्वस्थ शुरुआत के बाद केवल सक्रिय बंडल, उसका रोलबैक विकल्प और तैयार डाउनलोड रखा जाता है।
- **डेल्टा डाउनलोड (1.2.0+):** डिवाइस का वर्तमान संस्करण सर्वर पर हो तो छोटा `NUDELTA/1` पैच आता है। उससे नया बंडल बनकर पूर्ण डाउनलोड जैसी जाँच से गुजरता है; समस्या हो तो पूरा डाउनलोड होता है।

## Play ऐप-भीतर अपडेट और समीक्षा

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

केवल तत्काल अपडेट प्रक्रिया दी जाती है: flexible प्रक्रिया डाउनलोड पूरा होते ही ऐप फिर शुरू करती है। Google Play के बाहर इंस्टॉल बिल्ड को `NOT_PLAY_INSTALL` मिलता है; उन उपयोगकर्ताओं को अपने डाउनलोड पेज पर भेजें।

## त्रुटि कोड

`NativeUpdateException.code` पर `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `EXTRACTION_ERROR`, `INSECURE_URL`, `VALIDATION_ERROR` और `NOT_INITIALIZED` मिलते हैं। संदेश में फ़ाइल पथ या कुंजियाँ नहीं होतीं।
