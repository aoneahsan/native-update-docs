---
sidebar_position: 2
title: Руководство по iOS
description: Подключение native-update к Capacitor на iOS — Info.plist, BGTaskScheduler, ATS, манифест конфиденциальности, оценки App Store и проверка в TestFlight.
keywords: [native-update iOS, OTA Capacitor, BGTaskScheduler, SKStoreReviewController, App Store Review]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Руководство по iOS

На iOS `native-update` работает как плагин Capacitor на Swift. Вызовы проходят через стандартный мост, но фоновые задачи, оценка в магазине и проверка обновлений требуют настройки приложения. Ниже приведены шаги для проекта iOS.

## Минимальная версия и зависимости

`NativeUpdate.podspec` требует `ios.deployment_target = '16.0'`; в `ios/App/Podfile` приложения задайте не меньшую версию. Версия 5.2.0 проверена в симуляторе iOS; перед выпуском проверьте обновлённое приложение на устройстве.

Плагин зависит от одного пакета, [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, который распаковывает бандлы; SPM и CocoaPods загружают его сами. Поддерживаются Swift Package Manager и CocoaPods; Capacitor 9 предпочитает SPM. Для SPM в Xcode выберите File → Add Package Dependencies и пакет `native-update`. Для CocoaPods:

```bash
cd ios/App
pod install
```

`npx cap sync ios` использует настроенный способ. Для `native-update` выберите один: смешение SPM и CocoaPods может вызвать конфликт путей заголовочных файлов.

## Настройки `Info.plist`

Нативные возможности должны быть объявлены в `ios/App/App/Info.plist` **приложения**, а не только в `Info.plist` фреймворка плагина.

### `BGTaskSchedulerPermittedIdentifiers`

Фоновые проверки используют `BGTaskScheduler`. Без разрешённого идентификатора `BGTaskScheduler.shared.submit()` возвращает `.notPermitted`, и задача не запускается.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

Текущий сценарий `BGAppRefreshTask` **проверяет наличие** обновления, но не скачивает и не применяет Live Update. Когда запустить задачу, решает iOS. Если вы изменили ID в собственной версии плагина, измените и эти строки, и константы `BackgroundUpdatePlugin.swift`: несовпадение приведёт к отказу регистрации.

### `UIBackgroundModes`

Для фоновой проверки нужен `fetch`. Плагин не регистрирует `BGProcessingTask`.

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

В Xcode то же настраивается через Signing & Capabilities → Background Modes → Background fetch. Возможность Remote notifications не требуется: после фоновой проверки плагин может показать локальное уведомление о доступном обновлении, без APNs. Если вы рассчитываете на него, сначала запросите разрешение на локальные уведомления.

Регистрируйте фоновую задачу при запуске приложения, чтобы iOS могла выполнить проверку, даже когда открывает приложение без экрана:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### `NSAppTransportSecurity`

Пакеты загружаются через URLSession по HTTPS. App Transport Security по умолчанию отклоняет HTTP. `Info.plist` фреймворка явно выключает `NSAllowsArbitraryLoads*`. Команда `server start` — локальный сервер для просмотра пакетов, а не сервер обновлений v5; исключение ATS не сделает его совместимым с SDK. Для проверки устройства используйте размещённый сервис или HTTPS-сервер по [API-контракту](/backend/api-contract).

### Текст запроса обновления

Для оценки приложение вызывает `SKStoreReviewController`, и текст окна задаёт система. На iOS нет аналога Play In-App Updates с системным окном установки. Если нужен собственный запрос перед переходом в App Store, покажите его в интерфейсе приложения и после согласия вызовите `NativeUpdate.openAppStore()`.

## Манифест конфиденциальности (iOS 17.4+)

Apple требует декларировать использование некоторых Required Reason API в манифесте конфиденциальности. Начиная с 5.2.0 плагин поставляет собственный `PrivacyInfo.xcprivacy` с двумя записями ниже, и Xcode включает его в отчёт о конфиденциальности приложения. Приложение на более ранней версии объявляет их в своём манифесте. См. [документацию Apple](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files). Для этого примера важны `NSPrivacyAccessedAPICategoryUserDefaults` с причиной `CA92.1` и `NSPrivacyAccessedAPICategoryFileTimestamp` с причиной `C617.1`.

Разместите `PrivacyInfo.xcprivacy` в `ios/App/App/`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

После обновления плагина проверьте исходники SDK и отчёт о конфиденциальности собранного приложения на новые категории. Отчёт App Store Connect помогает найти недостающие декларации.

## Ограничения `SKStoreReviewController`

Apple ограничивает показ тремя запросами оценки на пользователя за 365 дней. iOS сама подавляет лишние вызовы. Плагин добавляет настройки `AppReviewConfig`: `minimumLaunchCount` (по умолчанию 3 запуска), `minimumDaysSinceInstall` (7 дней) и `minimumDaysSinceLastPrompt` (90 дней). Успешный нативный вызов возвращает `shown: true` и совместимый псевдоним `displayed: true`, но **ни одно поле не подтверждает**, что пользователь увидел окно. См. [обзор App Review](/reference/sdk/app-review/overview).

## Правила App Store Review

Пункт 2.5.2 ограничивает загруженный код, который добавляет или меняет возможности приложения. Само использование `WKWebView` не разрешает любой OTA-пакет. Сверяйте каждую планируемую версию с [действующими правилами](https://developer.apple.com/app-store/review/guidelines/) и оставляйте отправленный на проверку бинарный файл работоспособным. `native-update` заменяет HTML, CSS, JS, шрифты и изображения, **не** нативные файлы Swift. Новую нативную возможность сначала выпустите в магазине, затем задайте `min_native_version` у зависящего от неё OTA-пакета.

Не отправляйте на проверку пустое приложение, которое получает всю функциональность через OTA. Новую крупную возможность лучше включить в бинарный файл для App Store Review, а OTA использовать для исправлений и следующих итераций. Иначе возможны вопросы по пунктам 2.5.2 и 4.2.2.

## Ключ подписи

**Открытый** ключ подписи задаётся в конфигурации при инициализации приложения. Метода `setSigningKey()` нет, и SDK не получает замену доверенного ключа с сервера. При смене устройства устанавливается бинарный файл с ключом, встроенным в него. **Закрытый** ключ храните вне приложения. Смена открытого ключа требует новой бинарной версии; см. [смену ключей](/how-to/rotate-signing-keys).

## Проверка в TestFlight и Xcode

Запрос оценки проверяйте в сборке разработки: по [документации StoreKit](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) окно показывается в режиме разработки, а в сборке TestFlight запрос не действует. В рабочей версии iOS может не показывать окно; `shown` не доказывает показ. Для проверки подписи используйте `npx native-update bundle verify` с открытым ключом, переданным SDK при инициализации. Он должен соответствовать закрытому ключу, подписавшему ZIP; SDK не читает `native-update.config.js` по имени.

В Console.app полезны фильтры `native-update` для сообщений плагина, `BGTaskScheduler` для причин отказа фоновой задачи (`notPermitted`, `tooManyPendingTaskRequests`, `unavailable`) и `SKStoreReviewController` для диагностики подавленного окна оценки.

## Чего плагин не делает на iOS

Плагин может показать локальное уведомление после фоновой проверки на Android и iOS, но не получает APNs-сообщения и не запускает по ним OTA. На iOS `performImmediateUpdate()` открывает App Store, а не устанавливает бинарную версию; ваше приложение решает, блокировать ли доступ при устаревшей версии. `getAppUpdateInfo()` сравнивает установленную версию с App Store через iTunes Lookup API. Плагин не собирается для watchOS, tvOS и visionOS.

## Проверка на iOS

```bash
yarn build
npx cap sync ios
npx cap open ios
```

На симуляторе или устройстве вызовите `NativeUpdate.sync()` и проверьте ответ и сообщения `[native-update]` в Xcode. После успешного отображения вызовите `notifyAppReady()`: без него повторные неудачные запуски могут вызвать откат.

Для фоновых задач используйте настоящее устройство: iOS запускает их по своему расписанию, иногда через часы. Настройте `enableBackgroundUpdates()`, заблокируйте устройство и проверьте журнал. В отладочной сборке с подключённым Xcode можно воспользоваться Debug → Simulate Background Fetch или командой LLDB:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

Закрытый `_simulate*` доступен только в отладке, не в релизной сборке.

## Дальше

[Руководство по Android](./android.md), [обзор фоновых проверок](/reference/sdk/background-update/overview) и [обзор App Review](/reference/sdk/app-review/overview).

## Сопровождение

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
