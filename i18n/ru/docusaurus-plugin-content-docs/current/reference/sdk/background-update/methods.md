---
sidebar_position: 2
title: Background Update — методы
description: Методы фоновой проверки native-update — включение, отключение, состояние, расписание, разовая проверка и разрешение на уведомления.
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, методы фоновой проверки]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — методы

Общедоступные методы фоновой проверки; сигнатуры сверены с `src/definitions.ts`. Все возвращают `Promise<T>`. При отклонении промиса проверьте форму ошибки перед чтением её кода: ответы нативного моста и веба могут отличаться. См. [коды ошибок](../security/error-codes.md).

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig, BackgroundUpdateStatus, BackgroundCheckResult,
  NotificationPreferences, NotificationPermissionStatus,
} from 'native-update';
```

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

Регистрирует задачу в планировщике ОС и сохраняет конфигурацию между запусками приложения. Повторный вызов с теми же значениями ничего не меняет; с другими — заменяет расписание. Все поля описаны в [`BackgroundUpdateConfig`](./config.md). Нативная платформа может отклонить неверные настройки. Периодические задания WorkManager имеют приблизительное расписание и минимальный интервал; разрешение `SCHEDULE_EXACT_ALARM` не требуется.

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip ID задачи iOS
Текущий плагин регистрирует `com.aoneahsan.nativeupdate.background`. Добавьте этот фиксированный ID в `BGTaskSchedulerPermittedIdentifiers` приложения. Поле `taskIdentifier` не заменяет его.
:::

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

Отменяет задачу. Для возобновления снова вызовите `enableBackgroundUpdates(config)` с полной конфигурацией. Подходит для переключателя «Приостановить фоновые проверки» в настройках.

Пример:

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

Возвращает сведения о задаче для диагностического экрана: время последней и следующей проверки, число успехов и ошибок, последнюю ошибку.

Пример:

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| Поле | Тип | Значение |
|---|---|---|
| `enabled` | `boolean` | Задача зарегистрирована. |
| `lastCheckTime` | `number?` | Время последней проверки в миллисекундах Unix. |
| `nextCheckTime` | `number?` | Запланированное время следующей проверки; ОС может сдвинуть его. |
| `lastUpdateTime` | `number?` | Последняя проверка, которая нашла обновление. **Не** означает применение пакета. |
| `currentTaskId` | `string?` | ID выполняемой задачи ОС. |
| `isRunning` | `boolean` | Проверка выполняется сейчас. |
| `checkCount` | `number` | Общее число проверок. |
| `failureCount` | `number` | Общее число неудачных проверок. |
| `lastError` | `UpdateError?` | Последняя ошибка, если есть. |

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

Меняет интервал фоновой задачи, сохраняя остальные настройки. `interval` измеряется **в миллисекундах**; ОС вправе выполнить задачу позже. Нативные реализации планируют задачу заново и не требуют предварительного вызова `enableBackgroundUpdates()`.

```typescript
await NativeUpdate.scheduleBackgroundCheck(3_600_000); // один час
```

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

Запрашивает немедленную проверку наличия обновлений. На Android ставит разовую задачу WorkManager в очередь и завершается **до** результата проверки: смотрите журнал обработчика или последующее уведомление. На iOS ждёт проверки и возвращает её результат. Не принимайте завершение промиса Android за подтверждение найденного обновления.

Для кнопки «Проверить сейчас» с немедленным результатом на обеих платформах используйте `checkForUpdate()`.

Пример:

```typescript
await NativeUpdate.triggerBackgroundCheck();
// На Android это лишь подтверждает постановку задачи в очередь. Результат читайте отдельно.
```

### `BackgroundCheckResult` {#backgroundcheckresult}

| Поле | Тип | Значение |
|---|---|---|
| `success` | `boolean` | Проверка завершилась без ошибки. |
| `updatesFound` | `boolean` | Найдено обновление любого указанного типа. |
| `appUpdate` | `AppUpdateInfo?` | Данные обновления из магазина при `APP_UPDATE`. |
| `liveUpdate` | `LatestVersion?` | Данные Live Update при `LIVE_UPDATE`. |
| `notificationSent` | `boolean` | Отправлено системное уведомление. |
| `error` | `UpdateError?` | Ошибка при `success: false`. |

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

Меняет уведомления без перезапуска фоновой задачи, например после изменения настройки пользователем. Поля перечислены в [`NotificationPreferences`](./config.md#notificationpreferences).

Пример:

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

Читает состояние разрешения без показа системного запроса.

Пример:

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| Поле | Тип | Значение |
|---|---|---|
| `granted` | `boolean` | Разрешение предоставлено. |
| `canRequest` | `boolean` | ОС разрешает запросить разрешение. |
| `shouldShowRationale` | `boolean?` | Только Android: после первого отказа стоит объяснить причину перед повторным запросом. |

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

Показывает системный запрос. На Android 13+ спрашивает `POST_NOTIFICATIONS`, на более ранних версиях возвращает `true` без запроса. На iOS вызывает `UNUserNotificationCenter.requestAuthorization`. Возвращает `true`, если пользователь согласился.

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning Перед повторным запросом объясните причину
Проверьте `shouldShowRationale` через `getNotificationPermissions()` и объясните, зачем приложению уведомления. Не повторяйте запрос сразу после отказа.
:::

---

<div className="nu-author-card">
Сигнатуры сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-11</strong>. Документация команды Native Update.
</div>
