---
sidebar_position: 5
title: "Быстрые обновления — события"
description: "Справочник событий downloadProgress и updateStateChanged в API Live Update: структура данных, момент отправки, подписка и удаление обработчиков."
keywords: [события native-update, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Быстрые обновления — события

В жизненном цикле Live Update возникают два события. Подпишитесь через `addListener()`; возвращённый объект содержит метод `remove()` для удаления обработчика, когда он больше не нужен, например при размонтировании компонента.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

Многократно отправляется во время скачивания пакета. Частота зависит от платформы: обычно примерно раз в 100 мс или после изменения на 1%, в зависимости от того, что происходит реже. Событие можно напрямую связать с индикатором загрузки.

### Данные события

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| Поле | Тип | Описание |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | Число полученных байтов. |
| `totalBytes` | `number` | Полный размер пакета; заполняется после получения заголовков ответа. |
| `bundleId` | `string` | Постоянный ID скачиваемого пакета; помогает различать несколько одновременных загрузок. |

### Когда отправляется

- На каждом шаге прогресса при `download()` или `downloadUpdate()`.
- Последнее событие пакета имеет `percent === 100`. О готовности пакета затем сообщает `updateStateChanged` со статусом `READY`.

### Пример

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

Отправляется при каждом изменении [`BundleStatus`](./enums.md#bundlestatus). Особенно полезно для ответа на вопрос «стал ли новый пакет активным?».

### Данные события

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| Поле | Тип | Описание |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | Новое состояние. |
| `bundleId` | `string` | ID пакета. |
| `version` | `string` | Семантическая версия пакета, состояние которого изменилось. |

### Обычная последовательность

```
PENDING → DOWNLOADING → READY → ACTIVE
```

Ошибка проверки или отмена скачивания переводит пакет в `FAILED`.

### Когда отправляется

| Переход | Причина |
|---|---|
| `→ PENDING` | Сервер сообщил о новой версии, скачивание не началось. |
| `→ DOWNLOADING` | Началось скачивание после `download()` или `downloadUpdate()`. |
| `→ READY` | Пакет скачан **и** проверен. |
| `→ ACTIVE` | Пакет применён через `applyUpdate()`, `set()` с `reload()` или настроенную стратегию. |
| `→ FAILED` | Ошибка проверки, отмена скачивания или автоматический откат из-за отсутствия `notifyAppReady()` при предыдущем запуске. |

### Пример: интерфейс «Перезапустить для обновления»

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## Удаление обработчиков

Объект из `addListener()` содержит метод `remove()`. Вызывайте его, когда обработчик больше не нужен:

```typescript
await handle.remove();
```

Чтобы удалить все подписки, например при выходе или в тестах:

```typescript
await NativeUpdate.removeAllListeners();
```

Это удаляет обработчики всех типов событий плагина, а не только Live Update.

---

## Частые ошибки

- **Забыли `remove()` при размонтировании компонента React.** Каждый новый вызов регистрации добавляет подписку; удаляйте её в очистке `useEffect`.
- **Меняете состояние после размонтирования.** Перед обновлением состояния проверьте, что компонент ещё активен, или используйте ref.
- **Подписываетесь после запуска скачивания.** Зарегистрируйте обработчики до `download()` или `downloadUpdate()`, чтобы не пропустить первое событие.

---

<div className="nu-author-card">
События сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
