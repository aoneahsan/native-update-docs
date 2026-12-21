---
sidebar_position: 2
title: "Быстрый старт"
description: "Первое OTA-обновление с native-update: установка, настройка, проверка, загрузка, подпись и применение пакета."
keywords: [быстрый старт native-update, OTA для Capacitor, первое обновление]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Быстрый старт

Это руководство соединяет SDK с размещённым сервисом или вашим сервером. Приложение проверит наличие обновления, скачает пакет, проверит подпись и применит его.

:::info Перед началом
Вы выполнили [установку](./installation.md), и проект Capacitor 9 запускается хотя бы на одном устройстве или симуляторе.
:::

## Что мы настроим

```mermaid
sequenceDiagram
    participant App as Приложение Capacitor
    participant SDK as SDK native-update
    participant Server as Сервер обновлений
    Note over App,SDK: Запуск приложения
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: Проверить хеш и подпись
    SDK->>App: Событие updateStateChanged
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() после запуска нового пакета
```

## Шаг 1 — настройте плагин

Добавьте вызов в точку входа приложения (`src/main.ts`, `src/main.tsx`, `App.vue` и т. п.):

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.yourdomain.com',
    apiKey: '<ваш API-ключ приложения>',
    channel: 'production',
    autoUpdate: false,
    publicKey: '<открытый RSA-ключ в PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

Вызывайте `initialize()` один раз при запуске. После этого настройки заблокированы; для смены значений потребуется `reset()` и повторная инициализация. Для размещённого [сервиса Native Update](https://nativeupdate.aoneahsan.com) задайте `serverUrl` как `https://nativeupdatebe.aoneahsan.com/api`: SDK добавит `/v1/updates/check`. Для собственного сервера используйте его HTTPS API URL. `setUpdateUrl()` устарел и ничего не делает.

## Шаг 2 — подтвердите успешный запуск

После первого содержательного отображения приложения (разрешён маршрут, скрыт экран загрузки) сообщите SDK, что активный пакет исправен. Без подтверждения несколько неудачных холодных запусков подряд могут вызвать автоматический откат.

```typescript title="src/App.tsx"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Шаг 3 — проверьте и скачайте пакет

```typescript title="src/main.ts"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // На Android sync() только проверяет обновление.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// При завершении работы удалите подписки:
// progressHandle.remove();
// stateHandle.remove();
```

## Шаг 4 — выберите момент применения

| Способ | Когда вступает в силу | Когда подходит |
|---|---|---|
| **Сейчас** — `NativeUpdate.applyUpdate(bundle.bundleId)` | Проверенный пакет активируется сразу. | У пользователя нет несохранённой работы. |
| **При следующем запуске** — `NativeUpdate.set({ ...bundle, applyOn: 'next-start' })` | Пакет загрузится при следующем холодном запуске. | Текущую задачу нельзя прерывать. |

Пример шага 3 применяет пакет сразу. Для отложенного варианта замените `applyUpdate()` на `set()`. После запуска нового пакета вызовите `notifyAppReady()`.

## Шаг 5 — соберите и опубликуйте пакет

Предполагается, что веб-сборка уже есть в `dist/`, `build/` или `www/`. Для размещённого `deploy` создайте в панели токен управления и передайте его через `NATIVE_UPDATE_TOKEN` в оболочке или секретах CI. Он отличается от API-ключа приложения на устройствах.

```bash
# 1. Один раз создайте ключи; закрытый ключ держите вне Git.
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Создайте и подпишите пакет.
npx native-update bundle create ./dist --version 1.0.1 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Проверьте подпись локально.
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Опубликуйте через размещённый сервис.
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

Все команды описаны в [справочнике CLI](/reference/cli/overview).

## Проверка результата

1. Увеличьте версию пакета, например с `1.0.0` до `1.0.1`.
2. Перезапустите приложение.
3. Вызовите `installAvailableUpdate()` и следите за событиями загрузки.
4. После `notifyAppReady()` для нового пакета версия закрепится как исправная.

## Частые ошибки

| Код | Значение | Действие |
|---|---|---|
| `NETWORK_ERROR` | Не удалось связаться с `serverUrl`. | Проверьте доступность адреса с устройства; ATS на iOS блокирует обычный HTTP. |
| `VERIFICATION_ERROR` | Хеш не совпал. | Проверьте, что пакет не менялся после подписи; подпишите и загрузите заново. |
| `SIGNATURE_ERROR` | Открытый ключ не подходит к подписи. | Сверьте ключ приложения с закрытым ключом команды `bundle sign`. |
| `QUOTA_EXCEEDED` | Локальный кеш заполнен. | Удалите старые пакеты через `NativeUpdate.delete()`. |
| `PERMISSION_DENIED` | Нет записи в файловую систему приложения. | Проверьте нативную настройку и зависимость `@capacitor/filesystem`. |

Полный перечень — в [справочнике ошибок](/reference/sdk/security/error-codes).

## Что получилось

Приложение проверяет обновления при вызове `installAvailableUpdate()`, скачивает и проверяет подписанный пакет, применяет его в выбранный момент, откатывает после повторных неудачных запусков и выдаёт события для интерфейса. Дальше можно настроить [каналы](/how-to/manage-channels), [фоновые проверки](/reference/sdk/background-update/overview), [обновления из магазина](/reference/sdk/app-update/overview), [запрос оценки](/reference/sdk/app-review/overview) и [сервер](/backend/overview).

Чтобы увидеть всё в работе, запустите [примеры проектов](https://github.com/aoneahsan/native-update-examples): приложение на Capacitor и сервер на Express, который раздаёт ему обновления.

---

<div className="nu-author-card">
Страницу поддерживает команда Native Update. Вопросы? <a href="https://nativeupdate.aoneahsan.com/contact">Напишите нам</a>.
</div>
