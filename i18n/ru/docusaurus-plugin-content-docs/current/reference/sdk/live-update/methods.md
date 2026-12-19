---
sidebar_position: 2
title: Live Update — методы
description: Справочник 20 методов Live Update в native-update — проверка, загрузка, применение, откат, просмотр и очистка.
keywords: [методы native-update, API Live Update, sync, downloadUpdate, applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — методы

Все открытые методы Live Update сгруппированы по назначению. Сигнатуры соответствуют `src/definitions.ts` и пакету `native-update` в npm. Методы возвращают `Promise<T>`; ошибка имеет тип `UpdateError` ([коды](./enums.md#updateerrorcode)). Примеры предполагают предварительный `initialize()`.

```typescript
import { NativeUpdate } from 'native-update';
```

## Проверка

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

Проверяет текущий канал на новую версию. На Android и iOS **не скачивает и не применяет** пакет; веб-реализация проверяет ожидающее обновление сервис-воркера. Для общего OTA-сценария используйте `checkForUpdate()`, `downloadUpdate()`, затем `applyUpdate()` в подходящий для перезагрузки момент.

| Параметр | Тип | По умолчанию | Назначение |
|---|---|---|---|
| `options.channel` | `string` | Настроенный канал | Канал только для этой проверки; не сохраняется. |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | `updateStrategy` | Совместимость; не заставляет нативный `sync()` применять пакет. |

Возвращает [`SyncResult`](./types.md#syncresult), на нативных платформах обычно `UP_TO_DATE`, `UPDATE_AVAILABLE` или `ERROR`. `UPDATE_AVAILABLE` **не означает установку**. Возможные ошибки: `NETWORK_ERROR`, `SERVER_ERROR`, `TIMEOUT_ERROR`; ошибка проверки пакета может прийти как `status: ERROR`.

Пример:

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

Только запрашивает у сервера метаданные последнего пакета настроенного канала; ничего не скачивает. [`LatestVersion`](./types.md#latestversion) содержит `available`, `version`, `url`, `mandatory`, `notes`, `size`, `checksum`, `signature`, `signatureAlgorithm` и при наличии `delta`.

Пример:

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Покажите сообщение о новой версии; для полного контроля скачивайте пакет сами.
}
```

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

Возвращает сведения `getLatest()` и **текущую** версию устройства, чтобы показать переход «1.0.3 → 1.0.5» без второго запроса. Тип результата — [`CheckForUpdateResult`](./types.md#checkforupdateresult).

Пример:

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

## Загрузка

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

Низкоуровневая загрузка с явным URL, версией, хешем и при необходимости подписью. После проверки плагин сохраняет пакет в состоянии `READY`. Используйте для собственного CDN или внешнего источника.

| Поле | Тип | Обязательно | Назначение |
|---|---|---|---|
| `options.url` | `string` | да | HTTPS-адрес пакета. |
| `options.version` | `string` | да | Версия SemVer. |
| `options.checksum` | `string` | да | Шестнадцатеричный хеш по `checksumAlgorithm`. |
| `options.signature` | `string` | при `requireSignature: true` | Подпись байтов пакета в Base64. |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | нет | Допускается только этот алгоритм. |
| `options.delta` | `DeltaUpdateInfo` | нет | Проверенный патч; при ошибке используется полный ZIP по `url`. |
| `options.maxRetries` | `number` | нет | Число повторов для этого вызова. |
| `options.timeout` | `number` | нет | Время ожидания в миллисекундах. |

Результат — [`BundleInfo`](./types.md#bundleinfo). Возможные ошибки: `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `STORAGE_ERROR`, `SIZE_LIMIT_EXCEEDED`, `INSECURE_URL`.

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

Без аргумента узнаёт последнюю версию канала и скачивает её. Можно указать `version`, `url`, `checksum`, `signature` и `onProgress` для одного вызова. При переопределении `url` нужен хеш и, если включена проверка подписи, подпись. `onProgress` получает данные как событие `downloadProgress`. Возвращает `BundleInfo`.

Пример:

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

Прерывает загрузку указанного пакета, переводит её в `FAILED` и убирает неполный файл.

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

Прерывает все активные загрузки, например при переходе на тарифицируемую сеть.

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

Локально сообщает, идёт ли загрузка выбранного пакета; сетевого запроса нет.

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

Число текущих загрузок — пригодится, чтобы не запускать ещё одну одновременно.

## Применение и откат

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

Назначает скачанный проверенный пакет. `applyOn: 'now'` по умолчанию переключает WebView сразу, прерывая текущую работу. `applyOn: 'next-start'` начиная с 4.4.5 оставляет текущий сеанс нетронутым и включает пакет при следующем холодном запуске. После него `notifyAppReady()` подтверждает исправность; два запуска без подтверждения вызывают откат.

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

Поведение подтверждено на Android. На iOS подготовка не меняет текущий сеанс; восстановление пакета при следующем холодном запуске ещё проверяется на устройстве.

### `reload()`

```typescript
reload(): Promise<void>
```

Перезагружает WebView. Вместе с `set()` или после `applyUpdate()` переключает его на новый пакет.

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

Применяет последний скачанный пакет в состоянии `READY` или конкретный `bundleId`. Внутри использует `set()` и `reload()` с учётом активной стратегии.

Пример:

```typescript
await NativeUpdate.applyUpdate(); // перезапустить сейчас с последним пакетом READY
```

### `reset()`

```typescript
reset(): Promise<void>
```

Возвращает веб-пакет, поставлявшийся с бинарным файлом из App Store или Play Store. Используйте при плохом пакете; после повторных неудачных запусков автоматическая защита также может откатить его.

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

Вызывайте после первого содержательного отображения приложения. Метод подтверждает успешный запуск активного пакета. Два последовательных холодных запуска без подтверждения приводят к откату при следующем старте. Вызов идемпотентен и безопасен при каждом запуске.

Пример:

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Просмотр

### `current()`

```typescript
current(): Promise<BundleInfo>
```

Возвращает активный [`BundleInfo`](./types.md#bundleinfo). У пакета из бинарного файла `bundleId: 'default'`.

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

Список пакетов на устройстве: активных, готовых, скачиваемых и неудачных.

## Настройка

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

Сохраняет новый канал для `sync()` и `getLatest()`. Следующая проверка использует его.

Пример:

```typescript
await NativeUpdate.setChannel('beta');  // пользователь подключает бета-канал
```

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

Устаревший вызов без действия. Адрес сервера блокируется после инициализации, чтобы скомпрометированный WebView не мог перенаправить загрузки. Для смены HTTPS-сервера вызовите `reset()`, затем новый `initialize()`.

## Обслуживание

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

Повторно проверяет сохранённый пакет перед применением, особенно полезно на устройствах с ослабленной изоляцией. `options` содержит `bundlePath`, ожидаемый `checksum`, необязательные `signature` и `maxSize`. [`ValidationResult`](./types.md#validationresult) отдельно сообщает `checksumValid`, `signatureValid`, `sizeValid`, `versionValid`.

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

Удаляет пакеты для освобождения места. `options.bundleId` выбирает один пакет, `keepVersions` оставляет N последних, `olderThan` удаляет пакеты старше времени Unix в миллисекундах.

Пример:

```typescript
// оставить 3 последних пакета, остальные удалить
await NativeUpdate.delete({ keepVersions: 3 });
```

## Частые коды ошибок

| Код | Когда возникает | Действие |
|---|---|---|
| `NETWORK_ERROR` | Сервер недоступен, нет сети, портал авторизации. | Повторите с увеличивающейся паузой; продолжайте работу без обновления. |
| `SERVER_ERROR` | Ошибка сервера 5xx. | Повторите и настройте оповещение при устойчивом сбое. |
| `TIMEOUT_ERROR` | Превышено время ожидания. | Измените `timeout` или момент загрузки. |
| `CHECKSUM_ERROR`, `VERIFICATION_ERROR` | Хеш не совпал. | Создайте, подпишите и загрузите пакет заново; запишите инцидент. |
| `SIGNATURE_ERROR` | Открытый ключ не проверил подпись. | Сверьте `publicKey` с закрытым ключом `bundle sign`. |
| `INSECURE_URL` | HTTP вместо HTTPS. | Используйте HTTPS. |
| `SIZE_LIMIT_EXCEEDED` | Превышен `maxBundleSize` или предел платформы. | Уменьшите пакет; при наличии проверенного патча v5 может использовать его. |
| `STORAGE_ERROR` | Нет места или доступа к файловой системе. | Удалите старые пакеты через `delete()` и сообщите пользователю о месте. |

---

<div className="nu-author-card">
Сигнатуры сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
