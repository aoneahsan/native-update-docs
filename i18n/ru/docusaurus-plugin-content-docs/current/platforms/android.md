---
sidebar_position: 1
title: Руководство по Android
description: Подключение native-update к приложению Capacitor для Android — разрешения, манифест фоновых проверок, WorkManager, Play Core, R8, подпись и проверка перед публикацией.
keywords: [native-update Android, OTA Capacitor, WorkManager, Play Core, правила ProGuard]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Руководство по Android

На Android `native-update` работает как плагин Capacitor на Kotlin. Вызовы SDK проходят через стандартный мост, но фоновые проверки, обновления из Play и запрос оценки требуют настройки приложения. Ниже перечислено, что нужно добавить в Android-проект.

## Версии Capacitor и Android Gradle

`android/build.gradle` плагина задаёт минимальный SDK 26, компилируется с SDK 37 и AGP 9.4.1; Kotlin поставляется AGP. Для обновлений из магазина используется Play Core 2.1.0, для оценок — Play Review 2.0.2. Целевой SDK выбирает ваше приложение с учётом актуальных требований Play.

v5 поддерживает только Capacitor 9. Держите `@capacitor/core`, `@capacitor/android` и `@capacitor/cli` на одной основной версии: смешение версий часто вызывает `Duplicate class`.

## Необходимые разрешения

Манифест плагина `android/src/main/AndroidManifest.xml` добавляет разрешения в итоговый манифест приложения. `INTERNET` нужен для HTTPS-запросов, `ACCESS_NETWORK_STATE` — для проверки соединения. Оба выдаются при установке без запроса пользователю.

`WAKE_LOCK` поддерживает задачи WorkManager; `FOREGROUND_SERVICE` — работу службы при использовании этого режима; `POST_NOTIFICATIONS` с Android 13 (API 33) нужен для уведомления о доступном обновлении. Фоновый обработчик **проверяет наличие** пакета и сам его не скачивает. `RECEIVE_BOOT_COMPLETED` помогает восстановить запланированные задачи после перезагрузки.

Если фоновые проверки не используются, четыре последних разрешения можно удалить из манифеста приложения через `tools:node="remove"`:

```xml
<uses-permission android:name="android.permission.WAKE_LOCK" tools:node="remove" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" tools:node="remove" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" tools:node="remove" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" tools:node="remove" />
```

При необходимости добавьте `xmlns:tools="http://schemas.android.com/tools"` к корневому `<manifest>`. Проверка `sync()` на переднем плане работает без этих четырёх разрешений.

## Манифест для фоновых проверок

При использовании фоновой функции добавьте в `<application>` приложения две записи из `android/manifest-additions.xml`. Они зависят от настройки приложения и не добавляются автоматически. Без них возможен `ServiceNotFoundException`, а кнопки уведомления не сработают.

```xml
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

`tools:node="merge"` объединяет атрибуты при уже существующей записи службы. `android:exported="false"` оставляет приёмник недоступным извне приложения, как требуется начиная с Android 12.

## Ограничения WorkManager

`enableBackgroundUpdates()` создаёт `PeriodicWorkRequest`. Поля `BackgroundUpdateConfig` задают условия:

- `requireWifi` по умолчанию `true` → `NetworkType.UNMETERED`, то есть Wi-Fi или безлимитная сотовая сеть. При `false` допускается любая подключённая сеть.
- `requireBatteryNotLow` по умолчанию `true` → задача не запускается при низком заряде.
- `requireCharging` по умолчанию `false` → при включении задача ждёт зарядки.

Doze Mode и App Standby Buckets могут отложить задачу на часы или дни. Минимальный интервал `PeriodicWorkRequest` — 15 минут; более короткий `checkInterval` плагин поднимет до этого порога. Подробности — в [обзоре фоновых обновлений](/reference/sdk/background-update/overview).

## Play Core: обновление и оценка

Зависимости Google Play App Update 2.1.0 и Play Review 2.0.2 приходят через плагин; приложение может переопределить версию Review. Для обновления через Play приложение должно быть установлено из Play: APK, установленному вручную, нужен другой способ обновления.

Google сам решает, показывать ли окно оценки. Успешный `requestReview()` означает успешный вызов платформы, а не подтверждённый показ окна. См. [обзор App Review](/reference/sdk/app-review/overview). Для проверки используйте внутренний тестовый канал Play Console.

## Сетевая безопасность

Сервер обновлений и URL пакетов должны использовать HTTPS. Команда CLI `server start` предназначена для просмотра локальных пакетов и не реализует маршрут проверки обновлений v5. Разрешение обычного HTTP в Android не создаст этот маршрут и не снимет ограничение HTTPS в плагине. Для устройства используйте размещённый сервис или HTTPS-сервер по [API-контракту](/backend/api-contract). При необходимости добавьте [закрепление TLS-ключей](/reference/sdk/security/certificate-pinning).

## Правила ProGuard / R8

Плагин поставляет `android/proguard-rules.pro`, применяемый при включении R8 в приложении. Правила сохраняют открытые классы плагина, внутренние классы OkHttp, Play Core и AndroidX Security Crypto.

- `NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager`: проверьте `getDefaultProguardFile('proguard-android-optimize.txt')`, правила потребительской библиотеки и отсутствие конфликтующего `-dontkeep`.
- `UnsatisfiedLinkError` для OkHttp или Conscrypt: проверьте сохранение цели рефлексии; при необходимости добавьте `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase`.
- `NoSuchMethodError` в Play Core: проверьте, что правило `-keep class com.google.android.play.** { *; }` попало в итоговую конфигурацию.

```groovy
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## Подпись

Для Play In-App Updates приложение должно быть подписано через Google Play App Signing. Включите его при первой загрузке AAB во внутренний канал Play Console. Подпись OTA-пакета независима от подписи APK: `bundle sign` создаёт RSA-SHA256 подпись ZIP, которую SDK проверяет открытым ключом в приложении. См. [обзор безопасности](/reference/sdk/security/overview).

## Проверка перед отправкой в Play Console

**Лишние чувствительные разрешения.** Другие плагины могут добавить `CAMERA`, `RECORD_AUDIO` или `ACCESS_FINE_LOCATION`, даже если код их не использует. Перед загрузкой проверьте `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`. Указанные разрешения требуют отражения в политике конфиденциальности, форме Data Safety и понятного запроса в приложении.

**Уведомления.** Фоновый обработчик только проверяет наличие обновления; он не скачивает пакет и не показывает постоянное уведомление «Загрузка обновления». Если включены уведомления о доступном обновлении, объявите и запросите разрешение, необходимое целевой версии Android. Проверьте итоговый манифест и реальное поведение перед отправкой.

## Область жестов и отступы

Android 15 (API 35) по умолчанию использует интерфейс от края до края. Плагин показывает системные уведомления; отступы WindowInsets в собственном интерфейсе приложения остаются вашей задачей. См. руководство по переходу на Capacitor 9.

## Проверка на Android

```bash
yarn build
npx cap sync android
npx cap open android
```

На устройстве или эмуляторе вызовите `NativeUpdate.sync()`. Даже отсутствие обновления подтверждает связь с нативным мостом; смотрите `adb logcat | grep native-update`. После успешного отображения вызовите `NativeUpdate.notifyAppReady()` — без него повторные неудачные холодные запуски могут вызвать откат.

Для фоновой проверки сначала инициализируйте плагин и вызовите `enableBackgroundUpdates(config)`, затем `triggerBackgroundCheck()`: промис подтверждает постановку разовой задачи в очередь. Результат проверяйте отдельно по журналу обработчика или уведомлению. Периодическую работу наблюдайте при обычном завершении приложения: принудительная остановка не является надёжным тестом.

## Дальше

Читайте [руководство по iOS](./ios) и [конфигурацию фоновой проверки](/reference/sdk/background-update/config). После первой сборки проверьте итоговый манифест на неожиданные разрешения.

## Сопровождение

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
