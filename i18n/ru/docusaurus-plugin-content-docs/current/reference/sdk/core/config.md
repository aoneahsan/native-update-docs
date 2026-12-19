---
sidebar_position: 2
title: "Core — конфигурация PluginInitConfig"
description: "Все поля PluginInitConfig, передаваемого в NativeUpdate.initialize() при запуске приложения: сервер, подписи, Live Update, магазин и оценки."
keywords: [PluginInitConfig, NativeUpdate.initialize, настройка native-update, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — конфигурация (`PluginInitConfig`)

`PluginInitConfig` — **плоский** объект для [`NativeUpdate.initialize()`](./lifecycle.md#initialize). Поля TypeScript необязательны, но для работающего сценария с размещённым сервером понадобятся `appId`, `serverUrl`, `apiKey` и открытый ключ подписи `publicKey`.

Настройки отдельных функций (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig`, `SecurityConfig`) описаны на своих страницах. До инициализации `configure()` может преобразовать отдельную форму `UpdateConfig`.

Начиная с 5.0.1, Android-плагин также читает `plugins.NativeUpdate` из `capacitor.config.ts`. Полный блок конфигурации запускает плагин до выполнения JavaScript. Последующий вызов `initialize()` переопределяет переданные поля. Блок включается в приложение, поэтому ограничьте API-ключ его Android-пакетом и сертификатом подписи. В веб-сборке используются значения из `initialize()`.

```typescript
import type { PluginInitConfig } from 'native-update';
```

## Сервер и соединение

### `appId`

`string`, обязателен для сервера. UUID приложения, выданный сервером Native Update; он отличается от нативного ID в `capacitor.config.ts` и определяет доступные устройству пакеты.

### `serverUrl`

`string`, нужен для рабочего обновления. HTTPS-адрес сервера. Обычный HTTP отклоняется при запуске.

### `baseUrl`

Необязательный `string`, старое имя `serverUrl`; используйте `serverUrl`. URL самих пакетов приходят в ответе сервера и проверяются по `allowedHosts`, если список задан.

### `apiKey`

`string`, обязателен для размещённого сервиса и собственного сервера с проверкой ключа. Привязанный к приложению ключ из панели Native Update передаётся в `X-API-Key` каждого запроса к серверу.

:::warning Ключ не хранится отдельно
Плагин не сохраняет API-ключ в собственных настройках. Передавайте его при каждом запуске веб-части или включите в блок конфигурации Capacitor для Android. Это клиентский ключ: задайте ограничения для приложения в панели Native Update.
:::

### `allowedHosts`

Необязательный `string[]`, по умолчанию `[]` — любой HTTPS-хост. Непустой список ограничивает хосты скачивания пакетов и разностных патчей; несовпадение даёт `INSECURE_URL`. Настройки сервера блокируются после инициализации; `setUpdateUrl()` устарел и ничего не делает.

## Поведение Live Update

### `channel`

Необязательный `string`, обычно `'production'`. Канал выпусков устройства.

### `autoCheck`

Необязательный `boolean`, по умолчанию `false`. Поле совместимости: нативный `sync()` не планирует повторную проверку. Для результата при запуске или возврате в приложение вызывайте `checkForUpdate()` сами.

### `autoUpdate`

Необязательный `boolean`, по умолчанию `false`. Старое поле совместимости. На Android и iOS `sync()` только сообщает результат проверки; для установки нужны `downloadUpdate()` и `applyUpdate()`.

### `updateStrategy`

Необязательный `UpdateStrategy`, по умолчанию `'background'`. Настройка совместимости. Нативный `sync()` только проверяет наличие; приложение явно скачивает и применяет выбранный пакет.

### `requireSignature`

Необязательный `boolean`, по умолчанию `true`. Для отключения также нужно `allowUnsignedDevelopmentUpdates: true`, а нативные релизные сборки игнорируют это исключение. См. [конфигурацию Live Update](../live-update/config.md#requiresignature).

### `checksumAlgorithm`

Необязательный `ChecksumAlgorithm`, по умолчанию `'SHA-256'`; см. [перечисление](../live-update/enums.md#checksumalgorithm).

### `publicKey`

Открытый RSA-ключ в PEM (`string`), обязателен при `requireSignature: true`. С его помощью проверяется подпись пакета. Закрытый ключ в приложение не включайте.

### `checkInterval`

Необязательное число **миллисекунд**, по умолчанию `86_400_000` (24 часа) в общей конфигурации. Ни оно, ни `LiveUpdateConfig.checkInterval` не планируют нативные проверки Live Update. Отдельный планировщик — в `BackgroundUpdateConfig`. Для предсказуемой проверки вызывайте `checkForUpdate()` при запуске или возврате приложения.

## Загрузка

| Поле | Тип и значение по умолчанию | Назначение |
|---|---|---|
| `maxBundleSize` | Байты; `100 * 1024 * 1024` | Максимальный размер ZIP; превышение даёт `SIZE_LIMIT_EXCEEDED`. |
| `maxUncompressedBundleSize` | Байты; `500 * 1024 * 1024` | Максимальный суммарный размер распаковки, защита от ZIP-бомб. |
| `enableDeltaUpdates` | `boolean`; `true` | Проверенные патчи `NUDELTA/1` с возвратом к полному подписанному ZIP при ошибке. |
| `downloadTimeout` | Миллисекунды; `30_000` | Время ожидания отдельного запроса загрузки. |
| `retryAttempts` | `number`; `3` | Число повторов неудачной загрузки. |
| `retryDelay` | Миллисекунды; `1_000` | Пауза между повторами. |
| `cacheExpiration` | Миллисекунды; `86_400_000` | Срок хранения скачанного, но не применённого пакета. |

## Безопасность и проверка

### `enableSignatureValidation`

Необязательный `boolean`, по умолчанию `true`. Общий переключатель проверки подписи, оставленный для совместимости; предпочтительнее `requireSignature`.

### `security`

Необязательный [`SecurityConfig`](../security/overview.md), по умолчанию `{ enforceHttps: true, validateInputs: true }`. Содержит сетевую безопасность и проверку входных данных.

## Подмена файловой системы и настроек

`filesystem` имеет тип `typeof Filesystem` из `@capacitor/filesystem`, `preferences` — `typeof Preferences` из `@capacitor/preferences`. Оба необязательны и обычно подгружаются автоматически. Передавайте собственные реализации в основном для тестов.

## Магазин и оценки

| Поле | Тип и значение по умолчанию | Назначение |
|---|---|---|
| `appStoreId` | `string`; нет значения | Числовой ID iOS App Store для App Update и App Review. |
| `packageName` | `string`; без значения по умолчанию | Укажите имя Java-пакета Android для обновления и оценки. |
| `webReviewUrl` | `string`; нет значения | Адрес оценки для платформ без нативного API. |

См. [App Update](../app-update/config.md) и [App Review](../app-review/config.md).

## Журнал

`enableLogging` — необязательный `boolean`, по умолчанию `false`. При `true` SDK пишет структурированные диагностические сообщения. Для событий безопасности дополнительно включите `SecurityConfig.logSecurityEvents`.

## Рекомендуемая рабочая конфигурация

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 50 * 1024 * 1024,
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{ hostname: 'updates.yourdomain.com', sha256: [import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN, import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN] }],
    },
    logSecurityEvents: true,
  },
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
  enableLogging: false,
});
```

Значения `VITE_UPDATE_ACTIVE_SPKI_PIN` и `VITE_UPDATE_BACKUP_SPKI_PIN` должны иметь вид `sha256/<base64>` и соответствовать открытым ключам проверенной TLS-цепочки.

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-12-03</strong>. Документация команды Native Update.
</div>
