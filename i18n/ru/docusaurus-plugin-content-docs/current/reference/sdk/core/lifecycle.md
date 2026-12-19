---
sidebar_position: 1
title: Core — жизненный цикл
description: Методы жизненного цикла native-update — initialize, isInitialized, configure, reset и cleanup; порядок вызовов и последствия каждого.
keywords: [native-update initialize, isInitialized, cleanup, жизненный цикл плагина]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — жизненный цикл

Пять методов `NativeUpdatePlugin` управляют состоянием плагина. Остальные вызовы требуют завершённого `initialize()`.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Метод | Когда использовать |
|---|---|
| [`initialize(config)`](#initialize) | При запуске, до остальных методов. |
| [`isInitialized()`](#isinitialized) | Защитная проверка, диагностика и тесты. |
| [`configure(config)`](#configure) | Альтернативная первичная настройка до инициализации. |
| [`reset()`](#reset) | Стереть скачанные пакеты и настройки, затем разрешить новую инициализацию. |
| [`cleanup()`](#cleanup) | Отменить загрузки и убрать просроченные пакеты. |

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

Настраивает хранилище, проверяет конфигурацию, регистрирует ID задач ОС при включённых фоновых проверках и завершается, когда плагин готов. Все поля — в [конфигурации Core](./config.md). Ошибки: `INVALID_CONFIG` при неверных данных, `STORAGE_ERROR` при недоступном каталоге приложения.

Повторный вызов при активной инициализации игнорируется, даже если значения отличаются. Чтобы изменить заблокированные настройки, вызовите `reset()` и инициализируйте заново.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning Место вызова
Вызывайте `initialize()` в точке входа (`src/main.ts`, `src/main.tsx`, `App.vue`) до монтирования интерфейса, а не из случайного вложенного компонента.
:::

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

Асинхронно возвращает `true` после завершения `initialize()`.

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

Принимает полную `UpdateConfig` либо обёртку `{ config: PluginInitConfig }` и выполняет первичную настройку. После инициализации отклоняется с `INVALID_CONFIG`: сервер и параметры доверия нельзя менять в текущем сеансе.

```typescript
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

Для нового кода предпочтителен `initialize()`. Канал во время работы можно переключить через `setChannel()`. Для смены URL сервера, API-ключа, открытого ключа, списка хостов или правила подписи нужны `reset()` и новая инициализация. `setUpdateUrl()` устарел и ничего не делает.

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

Отменяет загрузки, удаляет скачанные OTA-пакеты и кеш, снимает подписки, возвращает настройки по умолчанию и помечает плагин как неинициализированный. Приложение возвращается к веб-пакету из бинарного файла. Перед дальнейшими вызовами снова выполните `initialize()`.

```typescript
await NativeUpdate.reset();
```

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

Отменяет текущие загрузки и удаляет просроченные пакеты. **Не** сбрасывает настройки и не отменяет инициализацию. Используйте при завершении теста или сеанса обновления.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

Для полной очистки и смены доверенных настроек используйте `reset()`.

## Порядок вызовов

```mermaid
stateDiagram-v2
    [*] --> НеИнициализирован
    НеИнициализирован --> Инициализирован: initialize(config)
    НеИнициализирован --> Инициализирован: configure(config)
    Инициализирован --> Инициализирован: другие методы
    Инициализирован --> Инициализирован: cleanup()
    Инициализирован --> НеИнициализирован: reset()
```

До завершения `initialize()` методы функций возвращают `NOT_CONFIGURED`. `initialize()` идемпотентен; `configure()` допустим только до инициализации; `cleanup()` сохраняет её, а после `reset()` её нужно повторить.

## `PluginManager` {#plugin-manager-power-user-export}

Для собственных тестовых оболочек и нестандартного жизненного цикла экспортируется `PluginManager`:

```typescript
import { PluginManager } from 'native-update';
```

Большинству приложений достаточно методов `NativeUpdate`; низкоуровневый экспорт приведён для полноты.

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-11</strong>. Документация команды Native Update.
</div>
