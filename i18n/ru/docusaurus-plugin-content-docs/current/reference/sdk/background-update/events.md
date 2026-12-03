---
sidebar_position: 4
title: Background Update — события
description: События завершения фоновой проверки и показа уведомления о доступном обновлении.
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, события фоновой проверки native-update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — события

Нативные фоновые обработчики проверяют наличие обновления. Они не скачивают, не подготавливают и не применяют пакет Live Update. События отражают работу нативного кода, но JavaScript-подписчик доступен только при работающих WebView и мосте. Обработчик может сработать при закрытом приложении, поэтому **не полагайтесь на событие как на единственную запись результата**. При следующем открытии проверьте наличие обновления снова.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

Тип допускает состояния `checking`, `downloading` и `installing`, но текущие обработчики Android и iOS выдают только конечное `completed` или `failed`. Они передают `percent: 100` — это **не** прогресс загрузки пакета.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

Подписывайтесь во время работы приложения, если нужна диагностика:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

await handle.remove();
```

При закрытом приложении WebView может не работать, и подписка с прошлого запуска не будет восстановлена внутри обработчика. Для немедленного результата на переднем плане вызывайте `checkForUpdate()`. Для плановой проверки используйте нативное уведомление и смотрите состояние при возврате в приложение.

## `backgroundUpdateNotification`

Нативный менеджер выдаёт `shown` при публикации уведомления о доступном обновлении. Действие пользователя может выдать `tapped` или `dismissed`, если мост приложения работает. Событие **не означает**, что пакет скачан.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

На экране обновления проверьте наличие пакета снова, затем явно скачайте и примените его на переднем плане. `applyUpdate()` требует выбранный уже скачанный пакет; вызов без него после фоновой проверки не установит обновление. ОС может доставить уведомление без события для закрытого WebView, поэтому отдельно обрабатывайте запуск и возврат приложения.

<div className="nu-author-card">
Формы событий определены в <code>src/definitions.ts</code>; нативное поведение сверено с обработчиками Android и iOS <strong>2026-12-02</strong>.
</div>
