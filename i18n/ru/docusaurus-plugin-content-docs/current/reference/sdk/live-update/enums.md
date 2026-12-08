---
sidebar_position: 4
title: Быстрые обновления — перечисления
description: Перечисления API Live Update в native-update — UpdateStrategy, UpdateMode, ChecksumAlgorithm, SyncStatus, BundleStatus и относящиеся к ним коды UpdateErrorCode.
keywords: [перечисления native-update, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Быстрые обновления — перечисления

Ниже приведены перечисления API Live Update и их значения при передаче и хранении. Они сохраняются после компиляции TypeScript и экспортируются как значения времени выполнения:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

Тип конфигурации сохраняет эти значения, однако на Android и iOS `sync()` только проверяет наличие обновления. Значения не запускают загрузку или применение нативного пакета. После явной загрузки выберите момент установки через `applyUpdate()` или `set({ ...bundle, applyOn: 'next-start' })`.

| Элемент | Значение | Поведение |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Допустимое значение конфигурации; само по себе не заставляет нативный `sync()` устанавливать пакет. |
| `BACKGROUND` | `'background'` | Допустимое значение конфигурации; само по себе не применяет нативный пакет при возврате в приложение. |
| `MANUAL` | `'manual'` | Допустимое значение конфигурации; нативное приложение всё равно должно явно скачать и применить пакет. |

---

## `UpdateMode`

Сохраняется для совместимости в [`SyncOptions.updateMode`](./types.md#syncoptions). На Android и iOS `sync()` не применяет пакет ни при одном из этих значений.

| Элемент | Значение | Поведение |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Не заставляет нативный `sync()` применять пакет; после загрузки вызовите `applyUpdate()`. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | Нативный `sync()` не подготавливает пакет; вызовите `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | Не планирует нативное применение; при необходимости реализуйте обработчик возврата в приложение. |

---

## `ChecksumAlgorithm`

Хеш-алгоритм проверки целостности пакета. Настройка [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) должна соответствовать метаданным пакета. Подпись проверяется отдельно: RSA-SHA256 применяется к исходным байтам ZIP.

| Элемент | Значение | Примечание |
|---|---|---|
| `SHA256` | `'SHA-256'` | По умолчанию. Хеш около 32 байт, быстрая проверка на любом устройстве; достаточен против случайного повреждения и большинства подмен. |
| `SHA512` | `'SHA-512'` | Хеш около 64 байт. На старых устройствах проверка немного медленнее; выбирайте, если аудит безопасности требует SHA-512. |

---

## `SyncStatus`

Возвращается в [`SyncResult.status`](./types.md#syncresult). Используйте значение для выбора действия после проверки.

| Элемент | Значение | Значение статуса |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | На сервере нет более нового пакета канала. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | Обновление есть. На Android и iOS `sync()` возвращает статус без скачивания. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | Пакет скачан и применён сценарием платформы, который это поддерживает. `sync()` на Android и iOS этот статус не возвращает. |
| `ERROR` | `'ERROR'` | Проверка не удалась; типизированная ошибка находится в `result.error`. |

---

## `BundleStatus`

Состояние пакета на устройстве. Доступно в [`BundleInfo.status`](./types.md#bundleinfo) и событиях [`updateStateChanged`](./events.md#updatestatechanged).

| Элемент | Значение | Значение статуса |
|---|---|---|
| `PENDING` | `'PENDING'` | Сервер сообщил о пакете, но скачивание не началось. |
| `DOWNLOADING` | `'DOWNLOADING'` | Идёт получение данных. |
| `READY` | `'READY'` | Пакет скачан и проверен; будет применён по активной стратегии. |
| `ACTIVE` | `'ACTIVE'` | WebView сейчас выполняет этот пакет. Одновременно активен ровно один пакет. |
| `FAILED` | `'FAILED'` | Проверка не пройдена, скачивание отменено или пакет откатился. |

---

## `UpdateErrorCode` для Live Update {#updateerrorcode}

`UpdateErrorCode` используется всем плагином. Ниже коды, наиболее вероятные при работе с Live Update; полный список — в [справочнике ошибок](../security/error-codes.md).

### Сеть

| Код | Значение | Причина |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Ошибка DNS, отсутствие сети или портал авторизации. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Сервер ответил кодом 5xx. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Превышено время ожидания; настройка `DownloadOptions.timeout`. |

### Скачивание

| Код | Значение | Причина |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Общая ошибка скачивания: TLS или преждевременный разрыв. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Не удалось записать данные в область приложения: диск заполнен или нет прав. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Размер превышает `maxBundleSize` или ограничение платформы. |

### Безопасность

| Код | Значение | Причина |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Общая ошибка проверки, включая две следующие. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | Вычисленная контрольная сумма не совпала с ожидаемой. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Открытый ключ не подтвердил подпись RSA-SHA256 исходных байтов ZIP. |
| `INSECURE_URL` | `'INSECURE_URL'` | В метод скачивания передан HTTP-URL вместо HTTPS. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Сертификат TLS не прошёл проверку цепочки или закрепления. |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP содержит путь за пределы каталога установки, например `../../etc/passwd`. |

### Установка

| Код | Значение | Причина |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Не удалось разместить пакет для использования. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Откат к прежнему пакету не удался. Редко; обычно требуется переустановка. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | Версия пакета не совпала с полем версии ответа сервера. |

### Конфигурация

| Код | Значение | Причина |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | В [`LiveUpdateConfig`](./config.md) отсутствует обязательное поле. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Метод вызван до завершения `initialize()`. |

---

<div className="nu-author-card">
Значения перечислений сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
