---
sidebar_position: 4
title: App Update — события
description: События App Update в native-update, условия срабатывания, данные события и перечисление InstallStatus.
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, события native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — события

Семь событий сопровождают обновление бинарного файла на Android через Play Core. На iOS и вебе сценарий состоит из `getAppUpdateInfo()` и `openAppStore()`, поэтому эти события там не возникают. Подписывайтесь через `addListener()`; у возвращаемого объекта есть метод `remove()`.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

## `appUpdateStateChanged`

Срабатывает при изменении состояния установки в сценарии гибкого обновления.

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| Поле | Тип | Значение |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | Новое состояние установки. |
| `installErrorCode` | `number` | Код ошибки Play Core при `status === FAILED`; см. [справочник Google](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode). |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| Элемент | Значение | Смысл |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | Начальное состояние; обновление не идёт. |
| `PENDING` | `'PENDING'` | Пользователь согласился; загрузка ещё не началась. |
| `DOWNLOADING` | `'DOWNLOADING'` | Play скачивает данные. |
| `DOWNLOADED` | `'DOWNLOADED'` | Загрузка завершена; установка ещё не началась. |
| `INSTALLING` | `'INSTALLING'` | Play устанавливает APK. |
| `INSTALLED` | `'INSTALLED'` | Готово; приложение перезапустится. |
| `FAILED` | `'FAILED'` | Ошибка загрузки или установки. |
| `CANCELED` | `'CANCELED'` | Пользователь отменил обновление. |

## `appUpdateProgress`

Повторяется во время загрузки гибкого обновления.

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

`percent` — 0–100; `bytesDownloaded` — число полученных байтов; `totalBytes` — полный размер APK. Play обычно выдаёт около 10–20 событий за одну загрузку: их можно напрямую показывать в интерфейсе.

## `appUpdateAvailable`

Срабатывает, когда `getAppUpdateInfo()` находит новую версию. Подписчик может реагировать на событие без периодического опроса.

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

`currentVersion` — установленная версия; `availableVersion` — доступная; `updatePriority` — приоритет Play от 0 до 5; `updateSize` — размер в байтах, если известен; `releaseNotes` — локализованные примечания магазина; `storeUrl` — прямая ссылка на страницу приложения.

## `appUpdateReady`

Гибкое обновление загружено и ждёт `completeFlexibleUpdate()`.

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

`message` — локализованная SDK строка, которую можно показать пользователю.

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Перезапустить', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

## `appUpdateFailed`

Срабатывает при ошибке немедленного или гибкого обновления.

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

`error` — объяснение для человека; `code` — стабильное значение `UpdateErrorCode`.

## `appUpdateNotificationClicked`

Пользователь нажал системное уведомление SDK. Актуально при включённых [фоновых обновлениях](../background-update/overview.md) и уведомлениях. Данных у события нет.

## `appUpdateInstallClicked`

Пользователь нажал «Установить» или «Перезапустить» в уведомлении о готовом обновлении. Данных нет. Обычно обработчик вызывает `NativeUpdate.completeFlexibleUpdate()`.

## Очистка подписок

```typescript
await handle.remove();
// Или удалите все подписки плагина:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
