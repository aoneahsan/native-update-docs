---
sidebar_position: 6
title: Live Update — конфигурация
description: Поля LiveUpdateConfig с типами, значениями по умолчанию и настройками для рабочего и тестового окружения.
keywords: [LiveUpdateConfig, настройка native-update, канал обновлений, publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — конфигурация

`LiveUpdateConfig` описывает настройки Live Update в форме `UpdateConfig`, передаваемой через `configure({ liveUpdate: ... })` **до** инициализации. `NativeUpdate.initialize()` принимает плоские поля `PluginInitConfig`. Обязателен `appId`; для рабочего сервиса фактически нужны также `serverUrl`, `publicKey` и проверка подписи.

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

## Полный тип

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // начиная с v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

## Поля

### `appId`

Обязательный `string` — UUID приложения, выданный сервером Native Update. Он отличается от нативного ID в `capacitor.config.ts` и определяет, какие пакеты разрешено скачивать устройству.

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

### `serverUrl`

`string`, обязателен для Live Update. HTTPS-адрес сервера; обычный HTTP отклоняется при запуске даже в разработке. Завершающий `/` необязателен. Плагин сам добавляет `/v1/updates/check`.

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

### `apiKey`

`string`, обязателен для размещённого сервиса. Начиная с v3.1.3 передаётся как `X-API-Key` при каждой веб- и нативной проверке. Управление: панель → Приложения → ваше приложение → API-ключи. Одновременно активно не более трёх ключей.

```typescript
apiKey: 'nu_app_…'
```

### `channel`

Необязательный `string`, обычно `'production'` по соглашению сервера. Другие типичные значения — `staging`, `beta`, `dev`; SDK не ограничивает список. Для смены во время работы используйте [`setChannel()`](./methods.md#setchannel).

### `autoUpdate`

Необязательный `boolean`, по умолчанию `false`. Поле совместимости: на Android и iOS `sync()` только проверяет обновление независимо от него. Для установки явно вызовите [`checkForUpdate()`](./methods.md#checkforupdate), [`downloadUpdate()`](./methods.md#downloadupdateoptions) и [`applyUpdate()`](./methods.md#applyupdatebundleid).

### `updateStrategy`

Необязательный [`UpdateStrategy`](./enums.md#updatestrategy), по умолчанию `'background'`. Поле совместимости: нативный `sync()` не применяет пакет на его основании. Момент скачивания и применения выбирает приложение.

### `publicKey`

Открытый RSA-ключ в PEM (`string`), обязателен при `requireSignature: true`. Создаётся `npx native-update keys generate` с RSA 2048 или 4096 бит. **Закрытый** ключ держите в системе подписи и не включайте в приложение.

### `requireSignature`

Необязательный `boolean`, по умолчанию `true`. Каждый пакет должен иметь подпись RSA-SHA256, проверяемую `publicKey`. Для отключения в разработке дополнительно требуется `allowUnsignedDevelopmentUpdates: true`; нативная релизная сборка игнорирует это исключение.

### `checksumAlgorithm`

Необязательный [`ChecksumAlgorithm`](./enums.md#checksumalgorithm), по умолчанию `'SHA-256'`. Должен соответствовать контрольной сумме в метаданных пакета. Подпись RSA-SHA256 исходных байтов ZIP проверяется отдельно.

### `checkInterval`

Необязательное число **миллисекунд**, по умолчанию `86_400_000` (24 часа) в общей конфигурации. На Android и iOS не планирует загрузку или проверку Live Update; на вебе также не запускает проверки через сервис-воркер. Для проверки при запуске или возврате вызывайте `checkForUpdate()` сами. Отдельное расписание имеет [Background Update API](/reference/sdk/background-update/overview).

### `allowEmulator`

Необязательный `boolean`, по умолчанию `false`. При `false` проверки на эмуляторе или симуляторе могут завершиться `PLATFORM_NOT_SUPPORTED`. Для тестирования задайте `true`; в релизной конфигурации оставьте `false`.

### `mandatoryInstallMode`

Необязательный [`InstallMode`](./enums.md#updatemode), по умолчанию `'immediate'`. Поле совместимости: нативный `sync()` **не** перезагружает приложение и не применяет обязательный пакет. Логику обязательного обновления и явное применение скачанного пакета реализуйте в приложении.

### `optionalInstallMode`

Необязательный [`InstallMode`](./enums.md#updatemode), по умолчанию `'on_next_restart'`. Нативный `sync()` не подготавливает и не применяет необязательный пакет; момент выбирает приложение.

### `maxBundleSize`

Необязательное число байтов, по умолчанию 100 МБ. Пакет большего размера отклоняется до установки.

### `maxUncompressedBundleSize`

Необязательное число байтов, по умолчанию 500 МБ. Ограничивает суммарный размер распаковки ZIP независимо от размера архива и защищает от ZIP-бомб.

### `enableDeltaUpdates`

Необязательный `boolean`, по умолчанию `true`. Используются проверенные патчи `NUDELTA/1`, если сервер предложил патч для текущего пакета. При несовпадении или ошибке плагин переходит к полному подписанному ZIP.

### `allowUnsignedDevelopmentUpdates`

Необязательный `boolean`, по умолчанию `false`; нужен только при `requireSignature: false` в явном отладочном сценарии. Нативные релизные сборки его игнорируют.

### `allowedHosts`

Необязательный `string[]`, по умолчанию `[]` — любой HTTPS-хост. Непустой список ограничивает хосты загрузки пакета и патча; несовпадение даёт `INSECURE_URL`. После инициализации настройки заблокированы: для смены нужны `reset()` и повторная инициализация. `setUpdateUrl()` устарел и ничего не делает.

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

## Рекомендуемая рабочая конфигурация

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## Конфигурация для разработки

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  updateStrategy: UpdateStrategy.IMMEDIATE,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning Только для разработки
Отказ от подписи допустим только в явной отладке и игнорируется нативными релизными сборками. Даже в разработке Live Update требует HTTPS: используйте доверенный локальный TLS-сервер или туннель.
:::

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-08-05</strong>. Документация команды Native Update.
</div>
