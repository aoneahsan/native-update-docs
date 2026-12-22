---
sidebar_position: 1
title: Фоновые обновления — обзор
description: API Background Update в native-update проверяет обновления, когда приложение Capacitor закрыто или в фоне, учитывая сеть и заряд, и при необходимости показывает нативные уведомления.
keywords: [фоновые обновления native-update, фоновые обновления capacitor, WorkManager, BGTaskScheduler, тихая проверка обновлений]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Фоновые обновления — обзор

**API Background Update в `native-update` проверяет наличие обновлений, пока приложение Capacitor находится в фоне или закрыто.** Для этого используются Android `WorkManager` и iOS `BGTaskScheduler`; при обнаружении обновления можно показать нативное уведомление. Он объединяет проверки [Live Update](../live-update/overview.md) и [App Update](../app-update/overview.md) в задачу по расписанию с учётом сети, заряда и ограничений ОС.

Здесь описана общая схема. Подробности:

- [Методы](./methods.md) — все восемь методов и сигнатуры TypeScript.
- [Конфигурация](./config.md) — поля `BackgroundUpdateConfig` и `NotificationPreferences`.
- [События](./events.md) — `backgroundUpdateProgress`, `backgroundUpdateNotification`.

## Когда использовать фоновые обновления

| Задача | Подходит? | Примечание |
|---|---|---|
| Проверять обновления по расписанию, даже когда приложение закрыто | ✅ Да | Работой по расписанию управляют WorkManager и BGTaskScheduler. |
| Проверять обновления по Wi-Fi до открытия приложения | Только Android | Установите `requireWifi: true` на Android; iOS не применяет это ограничение. Скачивание и применение выполняйте в активном приложении. |
| Сообщать нативным уведомлением о готовом обновлении | ✅ Да | Настройте `notificationPreferences`; на Android 13+ запросите `POST_NOTIFICATIONS`. |
| Проверять каждые 30 секунд | ❌ Нет | ОС объединяют фоновые задачи: практически минимальный интервал около 15 минут на Android и нескольких часов на iOS. |
| Гарантировать доставку к определённому часу | ❌ Нет | Расписание приблизительное. Вызовите [`checkForUpdate()`](../live-update/methods.md#checkforupdate) при запуске как дополнительную проверку. |

## Поведение на платформах

| Аспект | Android | iOS | Веб |
|---|---|---|---|
| Механизм | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | В экспортируемом веб-плагине нет планировщика; `scheduleBackgroundCheck()` возвращает ошибку |
| Минимальный эффективный интервал | 15 минут | Решает ОС; гарантированного интервала нет | Плановые проверки не поддерживаются |
| Требование Wi-Fi | `NetworkType.UNMETERED` при `requireWifi: true` | Текущий планировщик не применяет `requireWifi` | Надёжно определить платное подключение нельзя |
| Ограничение по заряду | `requiresBatteryNotLow` | ОС выбирает подходящее время | Нет |
| Работа после принудительной остановки | Нет; Android останавливает запланированную работу до следующего открытия приложения | Нет; iOS приостанавливает фоновые задачи после принудительного закрытия | Нет |
| Разрешение на уведомления | `POST_NOTIFICATIONS` на Android 13+ | Разрешение iOS | Плановые уведомления не поддерживаются |

Это диапазоны, а не гарантии: ОС замедляют фоновые задачи при нехватке ресурсов. `checkInterval` — запрос к ОС, а не обещание точного расписания.

## Что делает фоновая проверка

При запуске задачи ОС SDK выполняет такую последовательность:

```mermaid
flowchart TD
    A[Система запускает задачу по расписанию] --> B{Сеть подходит?}
    B -- Нет --> Z[Пропуск и новое расписание]
    B -- Да --> C{Заряда хватает?}
    C -- Нет --> Z
    C -- Да --> D[Поиск обновлений<br/>по updateTypes]
    D --> E{Обновление найдено?}
    E -- Нет --> F[Записать lastCheckTime и выйти]
    E -- Да --> G[Отправить результат<br/>и уведомление, если настроено]
    G --> H[Приложение само решает, когда загрузить<br/>и применить обновление]
```

Ограничения ОС:

- **`requireWifi`** преобразуется в `NetworkType.UNMETERED` на Android; текущий планировщик iOS это поле не применяет.
- **`minimumBatteryLevel`** принимается конфигурацией, но текущие нативные обработчики не проверяют процент заряда.
- **`respectBatteryOptimization`** управляет ограничением WorkManager `requiresBatteryNotLow` на Android. Значение `false` снимает это ограничение; API не запрашивает освобождения от системной оптимизации батареи.

## Необходимые части сценария

1. **Вызов `enableBackgroundUpdates()` при запуске.** SDK сохраняет конфигурацию; достаточно одного вызова для каждого `appId`.
2. **Реалистичные ожидания интервала.** `checkInterval` измеряется в миллисекундах. Даже при `checkInterval: 900_000` (15 минут) Android может запускать задачу позже, а iOS — через несколько часов.
3. **Проверка в активном приложении.** Вызывайте [`checkForUpdate()`](../live-update/methods.md#checkforupdate) при запуске и возврате, затем явно скачивайте и применяйте пакет в подходящий момент. Это поможет пользователям, чьи фоновые задачи давно не выполнялись.
4. **Разрешение на уведомления.** До использования нативных уведомлений вызовите [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions); при отказе продолжайте работу без них.

## Пример настройки

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // желаемые 6 часов в миллисекундах; фактическое время решает ОС
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## Частые вопросы

### Как часто запускается задача?

Ни одна платформа не гарантирует фиксированный интервал. Android может задержать WorkManager из-за Doze, заряда, сети и частоты использования приложения. iOS выбирает удобные для ОС окна BGTaskScheduler и может вовсе пропустить запуск. Считайте `checkInterval` запросом к планировщику и проверяйте обновления снова при открытии приложения.

### Можно ли сразу запустить фоновую проверку?

Вызовите [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck), чтобы запросить проверку. На Android он ставит одноразовую задачу WorkManager в очередь и возвращает управление до получения результата. На iOS вызов ожидает завершения проверки. Для кнопки «Проверить обновления», которой нужен немедленный результат на обеих платформах, вызывайте [`checkForUpdate()`](../live-update/methods.md#checkforupdate) напрямую.

### Нужно ли разрешение на уведомления?

Только для нативных уведомлений с `notificationPreferences`. Сама проверка работает без него. На Android 13+ разрешение `POST_NOTIFICATIONS` запрашивают во время работы; в старых версиях Android оно выдаётся при установке. iOS всегда требует запросить его отдельно.

### Разряжают ли фоновые обновления батарею?

Обе ОС ограничивают фоновые задачи. Android может потребовать сеть без тарификации через `requireWifi` и по умолчанию использует ограничение «заряд не низкий». Текущие нативные обработчики проверяют наличие обновлений и не скачивают пакеты в фоне.

### Что будет после принудительного закрытия приложения?

На iOS принудительное закрытие приостанавливает фоновые задачи до следующего открытия приложения. На Android действие **Force stop** также не даёт запланированным задачам WorkManager выполняться до открытия приложения. Обычное удаление из списка недавних приложений — другое действие и не обязательно останавливает WorkManager.

### Можно ли выполнять в этой задаче другую работу?

Нет. Фоновая задача плагина предназначена только для проверок типов из `updateTypes`. Для других задач используйте отдельный плагин Capacitor, например `@capacitor/background-task` или `@capacitor-community/background-fetch`, и при необходимости запускайте проверку обновлений из него.

---

<div className="nu-author-card">
Справочные страницы команды Native Update. Источник: <code>src/definitions.ts</code> в репозитории плагина. Нашли расхождение? <a href="https://nativeupdate.aoneahsan.com/contact">Сообщите нам</a>.
</div>
