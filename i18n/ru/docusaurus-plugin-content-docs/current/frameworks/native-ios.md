---
sidebar_position: 1.5
title: Нативный iOS (Swift)
description: Подписанные обновления ресурсов по воздуху с откатом и минимальной версией для нативных iOS-приложений на Swift и SwiftUI с пакетом Swift NativeUpdateSDK.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Нативный iOS (Swift)

`NativeUpdateSDK` подключает Native Update к iOS-приложению на Swift или SwiftUI. Он использует тот же аккаунт, лицензию и панель, что и плагин Capacitor.

**Что обновляется:** *пакет ресурсов*, ZIP с файлами, которые читает приложение (изображения, JSON-настройки, тексты), но не код. Правило 2.5.2 App Store запрещает нативному приложению скачивать код, и сервер никогда не предлагает iOS-приложению пакет с кодом. Изменения кода выпускайте через App Store; минимальная версия приведёт к ним пользователей.

| Пакет | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| Версия | 1.4.0, из тега репозитория `v5.2.0` |
| iOS | 16.0, Swift 5.9 |
| Зависимости | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. CryptoKit, Security и URLSession входят в систему. |

## Установка

В Xcode выберите **File → Add Package Dependencies**, введите `https://github.com/aoneahsan/native-update` и добавьте библиотеку `NativeUpdateSDK` в таргет приложения. В `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

Пакет поставляется со своим манифестом конфиденциальности (`UserDefaults`, причина `CA92.1`), поэтому он попадает в отчёт о конфиденциальности приложения.

## Запуск

Инициализируйте SDK один раз при запуске, до того как какой-либо экран прочитает обновлённый файл. Там же проходят проверки холодного старта: целостность, откат, новая сборка.

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

Когда первый экран показан и работает, при каждом запуске:

```swift
NativeUpdate.notifyAppReady()
```

## Чтение обновлённых файлов

`file()` возвращает обновлённую копию из активного пакета или `nil`, если в пакете её нет. Тогда берите копию, встроенную в приложение:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## Проверка и загрузка

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` переключает сразу. Значение по умолчанию, `.nextStart`, никогда не меняет файлы под уже открытым экраном.

## Публикация пакета

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` помечает ZIP как файлы. Приложениям Capacitor и React Native он не предлагается, а этому пакету никогда не предлагается веб-пакет.

## Что гарантируется

- **Целостность:** пакет используется только после совпадения SHA-256 и проверки подписи RSA-SHA256 вашим открытым ключом. Обе проверки повторяются при каждом холодном старте. Отключить подписи можно только в отладочной сборке.
- **Безопасность:** при распаковке отклоняется любой элемент, выходящий за пределы своей папки, и всё, что превышает ограничения размера (по умолчанию 100 МБ загрузки и 300 МБ в распакованном виде).
- **Откат:** новый пакет, не дошедший до `notifyAppReady()` за два холодных старта, откатывается, и этому устройству он больше не предлагается.
- **Новая сборка:** обновление из App Store убирает пакеты, сделанные для прежней сборки.
- **Диск:** пакеты хранятся в Application Support и не попадают в резервные копии. После успешного запуска остаются только активный пакет, его цель для отката и подготовленная загрузка.
- **Разностные загрузки:** если сервер ещё хранит текущую версию устройства, оно скачивает небольшой патч `NUDELTA/1`, собирает новый пакет из текущего и проверяет его так же, как полную загрузку. При любой ошибке скачивается полный пакет.

## Минимальная версия

`UpdateFloor.check(.coldStart)` при запуске и `UpdateFloor.check(.resume)` при возврате в приложение читают самую низкую версию, которую вы допускаете на iOS. Ниже неё приложение сначала пробует собственное обновление ресурсов, затем несколько запусков показывает ваше уведомление и сообщает об устройстве; в режиме блокировки оно блокирует работу. Уведомление и экран блокировки рисует ваше приложение; `UpdateFloor.updateNow()` открывает страницу в App Store.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

Задайте минимальную версию в панели или командой `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## Пример приложения

`sdk/ios/Example` в репозитории — приложение на SwiftUI с этим пакетом: активный пакет, проверка, загрузка к следующему запуску или сразу, уведомление и блокировка минимальной версии.

## Коды ошибок

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, в `NativeUpdateError.code`. Сообщения никогда не содержат путей к файлам и ключей.
