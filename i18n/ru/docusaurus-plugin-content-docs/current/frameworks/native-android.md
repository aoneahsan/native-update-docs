---
sidebar_position: 1
title: Нативный Android (Kotlin и Java)
description: Подписанные OTA-обновления ресурсов, обновление через Google Play и запрос оценки для нативных Android-приложений на Kotlin или Java с com.aoneahsan:native-update-android.
keywords: [ota для нативного android, обновление ресурсов kotlin, библиотека обновления android, оценка google play kotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# Нативный Android (Kotlin и Java)

`com.aoneahsan:native-update-android` подключает Native Update к Android-приложениям на Kotlin или Java. Учётная запись, лицензия и панель управления те же, что у плагина Capacitor.

**Что обновляется:** *пакет ресурсов* — ZIP с файлами, которые читает приложение (изображения, JSON-конфигурация, тексты), но не код. Google Play не допускает скачивание кода нативным приложением, а сервер не предлагает такому приложению кодовый пакет. Изменения кода выпускайте через магазин; встроенный помощник обновления Play помогает пользователям перейти на новую версию.

| Пакет | `com.aoneahsan:native-update-android` |
|---|---|
| Версия | 1.2.0 |
| Android | minSdk 26, сборка с API 36, Java 21 |
| Зависимости | kotlinx-coroutines, androidx.activity, Play app-update и review. HTTP-библиотека не нужна. |

## Установка

Библиотека опубликована в GitHub Packages; для чтения пакета тоже нужен токен GitHub. Создайте токен только с разрешением `read:packages` и храните его вне репозитория: в `~/.gradle/gradle.properties` или переменной окружения.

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

## Запуск

Вызовите `init` в `Application.onCreate` до чтения обновлённых файлов на экране. Здесь выполняются проверки холодного запуска: целостность, откат и появление нового бинарного файла.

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

После успешной загрузки первого экрана вызывайте при каждом запуске:

```kotlin
NativeUpdate.notifyAppReady()
```

## Чтение обновлённых файлов

Повторите пути ресурсов APK внутри пакета: `config/flags.json` в ZIP заменит `assets/config/flags.json`. `file()` возвращает обновлённую копию или `null`, если в активном пакете её нет.

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## Проверка и скачивание

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

Вместо этого `download(info, Activation.NOW)` переключает пакет сразу. Значение по умолчанию `NEXT_START` не меняет файлы под уже открытым экраном. В Java все вызовы имеют `@JvmStatic`; используйте `checkForUpdateAsync` и `downloadAsync`, чьи обратные вызовы исполняются в основном потоке.

## Публикация пакета

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` помечает ZIP как набор файлов. Приложение Capacitor или React Native не получит такой пакет, а эта библиотека не получит веб-пакет.

## Гарантии

- **Целостность:** пакет используется только после совпадения SHA-256 и проверки подписи RSA-SHA256 вашим открытым ключом. Обе проверки повторяются при каждом холодном запуске. Отключить подписи можно только в отладочной сборке.
- **Безопасность:** распаковка отвергает записи, выходящие из каталога (Zip-Slip), и превышение лимитов размера (по умолчанию 100 МБ на скачивание и 300 МБ после распаковки).
- **Откат:** если новый пакет не достиг `notifyAppReady()` за два холодных запуска, он откатывается и больше не предлагается этому устройству.
- **Новый бинарный файл:** обновление через магазин или отдельная установка выводит из обращения пакеты прежней сборки.
- **Диск:** после успешного запуска сохраняются только активный пакет, пакет для отката и подготовленная загрузка.
- **Разностные загрузки (с 1.2.0):** если сервер ещё хранит текущую версию устройства, оно скачивает небольшой патч `NUDELTA/1`, строит новый пакет из текущего и проверяет его как полный. При проблеме скачивается полный пакет.

## Обновление и оценка через Play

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

Доступен только немедленный сценарий обновления: гибкий сценарий перезапускает приложение в момент окончания скачивания. Для сборки вне Google Play возвращается `NOT_PLAY_INSTALL`; направьте таких пользователей на свою страницу скачивания.

## Коды ошибок

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED` в `NativeUpdateException.code`. Сообщения не содержат путей к файлам и ключей.
