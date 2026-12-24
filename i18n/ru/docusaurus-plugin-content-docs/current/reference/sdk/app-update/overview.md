---
sidebar_position: 1
title: Обновление приложения — обзор
description: API App Update объединяет Google Play In-App Updates и проверку версии в iOS App Store, чтобы приложение Capacitor могло предложить обновить бинарный файл.
keywords: [native-update app update, обновление capacitor в приложении, play in-app updates, проверка версии ios app store, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Обновление приложения — обзор

**API App Update в `native-update` объединяет Google Play In-App Updates и проверку версии iOS App Store в одном интерфейсе. Приложение Capacitor может предложить пользователю обновить бинарный файл из магазина.** Это второе из четырёх направлений плагина наряду с [быстрыми обновлениями](../live-update/overview.md), запросами оценки и фоновыми обновлениями. Когда исправление затрагивает нативный код, его нельзя доставить через Live Update: выпустите новый бинарный файл и используйте App Update, чтобы помочь пользователю перейти на него.

Здесь описана схема работы. Полный справочник:

- [Методы](./methods.md) — все пять методов и сигнатуры TypeScript.
- [Типы](./types.md) — `AppUpdateInfo`, `OpenAppStoreOptions`.
- [События](./events.md) — семь событий жизненного цикла.
- [Конфигурация](./config.md) — поля `AppUpdateConfig`.

## Когда использовать App Update

| Задача | Подходит? | Примечание |
|---|---|---|
| Перевести пользователей на критическое исправление нативного кода | ✅ Да | `performImmediateUpdate()` на Android и флаг `mandatory` в `AppUpdateInfo`. |
| Дать скачать несрочное обновление в фоне | ✅ Да, только Android | `startFlexibleUpdate()`. |
| Открыть страницу приложения в магазине | ✅ Да, на всех платформах | `openAppStore()` работает везде. |
| Обновить только JavaScript или веб-ресурсы | ❌ Нет | Для этого есть [Live Update](../live-update/overview.md). |
| Самостоятельно передать файл бинарного обновления | ❌ Нет | App Update запускает только сценарии магазина. |

## Поведение на платформах

Магазины предоставляют разные API. Плагин объединяет их в один интерфейс:

| Метод | Android (Play Core) | iOS (App Store) | Веб |
|---|---|---|---|
| `getAppUpdateInfo()` | Вызывает `AppUpdateManager.getAppUpdateInfo()`; возвращает версию, приоритет и доступные сценарии. | Запрашивает iTunes Lookup API по ID приложения; возвращает версию и URL магазина. | Запрашивает серверный JSON, если задан `serverUrl`, иначе сообщает об отсутствии обновления. |
| `performImmediateUpdate()` | Запускает блокирующее полноэкранное обновление Play. | **Не поддерживается:** ошибка `PLATFORM_NOT_SUPPORTED`. У Apple нет аналога. | **Не поддерживается.** |
| `startFlexibleUpdate()` | Запускает гибкое обновление Play: фоновая загрузка с последующим предложением установки. | **Не поддерживается:** `PLATFORM_NOT_SUPPORTED`. | **Не поддерживается.** |
| `completeFlexibleUpdate()` | Перезагружает приложение для применения скачанного гибкого обновления. | **Не поддерживается.** | **Не поддерживается.** |
| `openAppStore()` | Открывает глубокую ссылку Play Store для `packageName`. | Открывает глубокую ссылку App Store для `appStoreId`. | Открывает веб-страницу магазина в новой вкладке. |

Пример для критического исправления нативного кода:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web, or Android device that opted out of in-app updates
  await NativeUpdate.openAppStore();
}
```

## Приоритеты обновлений (Android) {#update-priorities-android}

Play In-App Updates назначает каждому релизу приоритет от 0 до 5. Чем выше число, тем срочнее обновление. Плагин передаёт его без изменений в `AppUpdateInfo.updatePriority`; интерфейс выбирает ваше приложение:

| Приоритет | Типичный случай | Рекомендуемый интерфейс |
|---|---|---|
| 0 | Срочности нет | Не показывать запрос до следующего релиза. |
| 1–2 | Улучшения и небольшие исправления | Ненавязчивая плашка, которую можно закрыть. |
| 3 | Важные исправления | Диалог с возможностью отложить один раз. |
| 4 | Критические исправления | Диалог без отсрочки; гибкое обновление. |
| 5 | Безопасность или целостность данных | `performImmediateUpdate()`: блокировать работу до обновления. |

Задайте приоритет при выпуске релиза в Play Console или через [Play Developer API](https://developers.google.com/android-publisher/api-ref/edits/tracks#resource). На iOS аналога нет; приоритет можно определить по `clientVersionStalenessDays` и серверному значению `minimumVersion`.

## Схема работы

```mermaid
sequenceDiagram
    participant App as Ваше приложение на Capacitor
    participant SDK as SDK native-update
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: запрос к Play Core / iTunes
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, доступно немедленное обновление
        App->>SDK: performImmediateUpdate()
        SDK->>Store: открывает обновление на весь экран
        Store-->>App: установкой управляет Play
    else Некритическое (Android, гибкое)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: загрузка в фоне
        SDK-->>App: события appUpdateProgress
        Store-->>SDK: событие appUpdateReady
        App->>SDK: completeFlexibleUpdate()
    else iOS или запасной путь
        App->>SDK: openAppStore()
        SDK->>Store: прямая ссылка на магазин
    end
```

## Что нужно каждому сценарию

1. **Настроенные `appStoreId` и `packageName`.** Укажите оба поля в [конфигурации](./config.md), чтобы `openAppStore()` работал в обоих магазинах.
2. **Источник минимальной версии.** Приоритет Play действует только на Android; серверная конфигурация может работать на обеих платформах. Плагин сам не предоставляет серверное ограничение версий: это задача вашего сервера или системы флагов.
3. **Запасной путь через `openAppStore()`.** Немедленное и гибкое обновление доступны только на Android. На iOS человек всегда попадает на страницу App Store; предусмотрите этот сценарий в интерфейсе.

## Частые вопросы

### Почему на iOS нет немедленного и гибкого обновления?

На момент написания текста Apple не предоставляла API, аналогичный Play In-App Updates. Доступный путь — получить сведения о версии из App Store, сравнить их и открыть страницу магазина. На iOS плагин делает это через `getAppUpdateInfo()` и `openAppStore()`.

### Чем на Android отличаются немедленное и гибкое обновления?

**Немедленное** открывает полноэкранный блокирующий сценарий: приложение недоступно до принятия обновления или отмены, после которой приложение закрывается. Это подходит для исправлений безопасности. **Гибкое** скачивается в фоне, пока человек пользуется приложением; после скачивания предложите быстрый перезапуск через `completeFlexibleUpdate()`.

### Можно ли определить, установлен ли Play Store?

На устройствах без Play `getAppUpdateInfo()` вернёт `updateAvailable: false`, `flexibleUpdateAllowed: false` и `immediateUpdateAllowed: false`. Перед запуском обновления всегда проверяйте флаги.

### Работает ли это на tvOS, watchOS или wearOS?

Нет. Плагин предназначен для телефонов и планшетов с iOS, iPadOS или Android.

### Как проверить обновление без публикации в продакшене?

Для сообщения о доступном обновлении Google требует, чтобы код версии тестовой сборки был **ниже** кода доступной сборки. Используйте [внутреннее тестирование Play Console](https://support.google.com/googleplay/android-developer/answer/9844679) со сборкой ниже текущей рабочей версии. У Apple подобного тестового пути нет; `getAppUpdateInfo()` можно имитировать через сервер разработки.

### Учитываются ли эти запросы в лимите предложений оценить приложение Apple?

Нет. App Update и App Review независимы. Ограничения оценки описаны в [обзоре App Review](../app-review/overview.md).

---

<div className="nu-author-card">
Справочные страницы команды Native Update. Источник: <code>src/definitions.ts</code> в репозитории плагина. Нашли расхождение? <a href="https://nativeupdate.aoneahsan.com/contact">Сообщите нам</a>.
</div>
