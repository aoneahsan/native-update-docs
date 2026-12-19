---
sidebar_position: 3
title: Live Update — типы
description: Типы TypeScript для Live Update в native-update — BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion и результаты проверки и загрузки.
keywords: [типы native-update, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — типы

Здесь перечислены интерфейсы TypeScript, используемые методами Live Update. Для каждого поля указаны тип, обязательность и назначение. Все типы экспортируются из корня пакета:

```typescript
import type {
  BundleInfo, SyncOptions, SyncResult, DownloadOptions, DeleteOptions,
  LatestVersion, CheckForUpdateResult, DownloadUpdateOptions,
  ValidateOptions, ValidationResult,
} from 'native-update';
```

## `SyncOptions`

Необязательный аргумент [`sync()`](./methods.md#syncoptions). `channel` выбирает канал только для этой проверки. `updateMode` принимается для совместимости, но на Android и iOS не заставляет `sync()` устанавливать пакет.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `channel` | `string` | нет | Временное переопределение канала. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | нет | Временное переопределение `updateStrategy`. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

## `SyncResult`

Результат [`sync()`](./methods.md#syncoptions); главное поле — `status`.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | да | `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED` или `ERROR`. |
| `version` | `string` | нет | Версия нового пакета, если применимо. |
| `description` | `string` | нет | Примечания к выпуску от сервера. |
| `mandatory` | `boolean` | нет | Сервер пометил обновление обязательным. |
| `error` | `UpdateError` | нет | Заполняется только при `status === ERROR`. |

На Android и iOS результат может быть `{ status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }` без загрузки пакета.

```typescript
const result: SyncResult = await NativeUpdate.sync();
// На Android и iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

## `DownloadOptions`

Обязательный аргумент [`download()`](./methods.md#downloadoptions), когда нужно самостоятельно выбрать источник пакета.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `url` | `string` | да | HTTPS-адрес пакета; HTTP отклоняется. |
| `version` | `string` | да | Версия пакета в SemVer. |
| `checksum` | `string` | да | Шестнадцатеричный хеш по выбранному `checksumAlgorithm`. |
| `signature` | `string` | при `requireSignature: true` | Подпись байтов подписанного пакета в Base64. |
| `maxRetries` | `number` | нет | Число повторных попыток для вызова. |
| `timeout` | `number` | нет | Время ожидания в миллисекундах. |

## `DownloadUpdateOptions`

Необязательный аргумент [`downloadUpdate()`](./methods.md#downloadupdateoptions). Без аргумента скачивается последняя версия настроенного канала.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `version` | `string` | нет | Конкретная версия. |
| `url` | `string` | нет | Переопределение серверного URL. |
| `checksum` | `string` | при переопределении `url` | Ожидаемый хеш. |
| `signature` | `string` | при переопределении `url` и `requireSignature: true` | Ожидаемая подпись. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | нет | Обработчик прогресса, данные как у `downloadProgress`. |

## `BundleInfo`

Основное описание пакета. Возвращается `download()`, `downloadUpdate()`, `current()` и `list()`; передаётся в `set()`.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `bundleId` | `string` | да | Постоянный ID; у пакета из бинарного файла — `'default'`. |
| `version` | `string` | да | Версия SemVer. |
| `path` | `string` | да | Путь к распакованному пакету на устройстве. |
| `downloadTime` | `number` | да | Время завершения загрузки в миллисекундах Unix. |
| `size` | `number` | да | Размер в байтах. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | да | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE` или `FAILED`. |
| `checksum` | `string` | да | Проверенная контрольная сумма. |
| `signature` | `string` | нет | Подпись при наличии. |
| `verified` | `boolean` | да | Проверка хеша и, если требуется, подписи прошла. |
| `metadata` | `Record<string, unknown>` | нет | Произвольные метаданные сервера: примечания, автор, номер сборки. |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

## `DeleteOptions`

Аргумент [`delete()`](./methods.md#deleteoptions). Задайте хотя бы одно поле; пустой объект ничего не делает.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `bundleId` | `string` | нет | Удалить указанный пакет. |
| `keepVersions` | `number` | нет | Сохранить N последних пакетов. |
| `olderThan` | `number` | нет | Удалить загруженные до указанного времени Unix в миллисекундах. |

## `LatestVersion`

Результат [`getLatest()`](./methods.md#getlatest). Поля кроме `available` заполняются только при наличии обновления.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `available` | `boolean` | да | Есть более новая версия в канале. |
| `version` | `string` | нет | Версия SemVer. |
| `url` | `string` | нет | URL пакета. |
| `mandatory` | `boolean` | нет | Серверная пометка обязательности. |
| `notes` | `string` | нет | Примечания к выпуску. |
| `size` | `number` | нет | Размер в байтах. |
| `checksum` | `string` | нет | Ожидаемый хеш. |
| `signature` | `string` | нет | Подпись RSA-SHA256. |
| `signatureAlgorithm` | `'RSA-SHA256'` | нет | Алгоритм на проводе. |
| `delta` | `DeltaUpdateInfo` | нет | Метаданные разностного патча. |
| `held` | `boolean` | нет | Начиная с 4.2.0: новая версия существует, но доставка приостановлена из-за превышения лимитов тарифа после льготного периода; `available` остаётся `false`. |
| `heldMessage` | `string` | нет | Причина приостановки для пользователя. |

## `CheckForUpdateResult`

Результат [`checkForUpdate()`](./methods.md#checkforupdate). Добавляет `currentVersion`, чтобы показать переход «старая → новая» без ещё одного вызова.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `available` | `boolean` | да | На сервере есть более новая версия. |
| `latestVersion` | `string` | нет | Серверная версия SemVer. |
| `currentVersion` | `string` | да | Активная версия на устройстве. |
| `url` | `string` | нет | URL пакета. |
| `mandatory` | `boolean` | нет | Серверная пометка обязательности. |
| `notes` | `string` | нет | Примечания к выпуску. |
| `size` | `number` | нет | Размер в байтах. |
| `checksum` | `string` | нет | Ожидаемый хеш. |
| `signature` | `string` | нет | Ожидаемая подпись. |
| `signatureAlgorithm` | `'RSA-SHA256'` | нет | Алгоритм на проводе. |
| `delta` | `DeltaUpdateInfo` | нет | Источник, URL, размер и хеши патча. |
| `held` | `boolean` | нет | Начиная с 4.2.0: новая версия есть, но доставка приостановлена из-за оплаты; файл не скачивается. |
| `heldMessage` | `string` | нет | Объяснение приостановки. |

### `DeltaUpdateInfo`

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | да | Формат патча. |
| `fromVersion` | `string` | да | Версия активного пакета, к которому применяется патч. |
| `patchUrl` | `string` | да | Краткосрочный подписанный HTTPS-адрес патча. |
| `patchSize` | `number` | да | Размер патча в байтах. |
| `patchChecksum` | `string` | да | SHA-256 документа патча. |
| `targetChecksum` | `string` | да | SHA-256 восстановленного ZIP. |

## `ValidateOptions`

Аргумент [`validateUpdate()`](./methods.md#validateupdateoptions) для повторной проверки пакета между загрузкой и применением.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `bundlePath` | `string` | да | Путь к пакету, обычно `BundleInfo.path`. |
| `checksum` | `string` | да | Ожидаемый хеш. |
| `signature` | `string` | нет | Подпись, если требуется. |
| `maxSize` | `number` | нет | Максимальный размер в байтах. |

## `ValidationResult`

Результат [`validateUpdate()`](./methods.md#validateupdateoptions). Поле `details` помогает различить успешную проверку хеша и ошибку подписи.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `isValid` | `boolean` | да | Все запрошенные проверки прошли. |
| `error` | `string` | нет | Понятное человеку объяснение ошибки. |
| `details.checksumValid` | `boolean` | нет | Результат проверки хеша. |
| `details.signatureValid` | `boolean` | нет | Результат проверки подписи. |
| `details.sizeValid` | `boolean` | нет | Результат проверки размера. |
| `details.versionValid` | `boolean` | нет | Результат проверки версии. |

---

<div className="nu-author-card">
Типы сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
