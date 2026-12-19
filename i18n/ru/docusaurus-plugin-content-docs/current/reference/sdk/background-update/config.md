---
sidebar_position: 3
title: Background Update — конфигурация
description: Поля BackgroundUpdateConfig и NotificationPreferences для плановых проверок наличия обновлений и уведомлений.
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — конфигурация

`BackgroundUpdateConfig` передаётся в [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). `NotificationPreferences` управляет уведомлениями при обнаружении обновления. Нативный фоновый обработчик только **проверяет наличие**, не скачивает и не устанавливает пакет.

## `BackgroundUpdateConfig`

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### `enabled`

Обязательное `boolean`. Общий переключатель. При `false` конфигурация регистрируется, но задача остаётся выключенной; это удобно для поэтапного включения через флаг приложения.

### `checkInterval`

Обязательное `number` **в миллисекундах**. Желаемый интервал, а не гарантия: фактическое время выбирает ОС.

| Сценарий | Значение |
|---|---|
| Частые проверки | `3_600_000` — 1 час |
| Большинство приложений | `21_600_000` — 6 часов |
| Редкие проверки | `86_400_000` — 24 часа |

Android поднимает интервалы менее 15 минут до минимального значения WorkManager; iOS может увеличить любой интервал.

### `updateTypes`

Обязательный массив [`BackgroundUpdateType[]`](#backgroundupdatetype) хотя бы с одним элементом. Определяет, какие виды обновления проверять.

### `autoInstall`

Необязательное `boolean`, по умолчанию `false`. Поле сохраняется в типе, но нынешние обработчики Android и iOS только проверяют наличие обновлений, даже при `true`. Скачивание и применение Live Update выполняйте в приложении на переднем плане. Обновление бинарного файла из Play никогда не устанавливается автоматически: Play требует запрос на переднем плане.

### `notificationPreferences`

Необязательный [`NotificationPreferences`](#notificationpreferences), по умолчанию отсутствует. При заданной настройке SDK может показать уведомление о найденном обновлении. Проверка не скачивает и не устанавливает пакет.

### `respectBatteryOptimization`

Необязательное `boolean`, по умолчанию `true`. На Android значение `true` задаёт ограничение WorkManager `requiresBatteryNotLow`; `false` его снимает. WorkManager по-прежнему выбирает время запуска. API не запрашивает освобождения от системной оптимизации батареи.

### `allowMeteredConnection`

Необязательное `boolean`, по умолчанию `false`. Поле есть в типе, но текущий обработчик Android выбирает сетевое ограничение по `requireWifi`; `allowMeteredConnection` его не переопределяет. Для проверки только в безлимитной сети задайте `requireWifi: true`; при `false` возможна сотовая сеть. Пакет при этом не скачивается.

### `minimumBatteryLevel`

Необязательное число 0–100; в нативной конфигурации по умолчанию `20`. Значение принимается, но текущие обработчики Android и iOS не сравнивают его с процентом заряда. Android использует `requiresBatteryNotLow`, когда включён `respectBatteryOptimization`.

### `requireWifi`

Необязательное `boolean`, по умолчанию `false`. При `true` Android использует `NetworkType.UNMETERED`, при `false` — `NetworkType.CONNECTED`. Текущий планировщик iOS это поле не применяет. Ограничение относится к проверке наличия, а не к загрузке пакета.

### `maxRetries`

Необязательное число, по умолчанию `3`: максимум повторных попыток в рамках одной фоновой задачи после сетевого или серверного сбоя.

### `retryDelay`

Необязательное число миллисекунд, по умолчанию `60_000`: пауза между повторами. Для длительных сбоев ограничьте число попыток и дождитесь следующей плановой проверки.

### `taskIdentifier`

Поле принимается, но текущий SDK не использует его для выбора имени нативной задачи. iOS применяет фиксированный ID `com.aoneahsan.nativeupdate.background`: добавьте именно его в `BGTaskSchedulerPermittedIdentifiers` файла `Info.plist` приложения. Android использует собственное фиксированное имя задания.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

## `BackgroundUpdateType` {#backgroundupdatetype}

| Элемент | Значение | Поведение |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | Вызывается только `getAppUpdateInfo()`. |
| `LIVE_UPDATE` | `'live_update'` | Проверяется наличие Live Update. |
| `BOTH` | `'both'` | Сначала магазинное, затем Live Update. |

Передавайте массив. `[BackgroundUpdateType.BOTH]` эквивалентен двум отдельным типам.

## `NotificationPreferences` {#notificationpreferences}

Передаётся в `BackgroundUpdateConfig.notificationPreferences`; позже можно изменить через [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

| Поле | Тип | По умолчанию | Назначение |
|---|---|---|---|
| `title` | `string` | `'Update available'` | Заголовок; переведите через свою систему i18n. |
| `description` | `string` | `'A new version is ready.'` | Текст уведомления. |
| `iconName` | `string` | Значок платформы | Только Android: имя drawable-ресурса. |
| `soundEnabled` | `boolean` | `false` | Воспроизводить звук. |
| `vibrationEnabled` | `boolean` | `false` | Вибрация на Android. |
| `showActions` | `boolean` | `true` | Показывать действия «Обновить», «Позже», «Закрыть». |
| `actionLabels` | `object` | Английские названия | Переопределение трёх подписей; задайте все для полного перевода. |
| `channelId` | `string` | `'native-update'` | ID канала уведомлений Android. |
| `channelName` | `string` | `'App updates'` | Имя канала в настройках Android. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Важность канала Android. |

## `NotificationPriority` {#notificationpriority}

| Элемент | Значение | Важность Android | Поведение |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | Без звука и значка; скрыто с экрана блокировки. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | Без звука; видно в шторке. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | Обычное уведомление со звуком и кратким показом. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Поверх экрана, со звуком и вибрацией. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` | Как `HIGH`: `IMPORTANCE_MAX` удалён в Android 8+. |

На iOS приоритет канала недоступен; работают общесистемные настройки пользователя.

## Рекомендуемая рабочая конфигурация

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000, // 6 часов в миллисекундах
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false, // нативные обработчики только проверяют наличие
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Доступно обновление YourApp',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-11</strong>. Документация команды Native Update.
</div>
