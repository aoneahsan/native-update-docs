---
sidebar_position: 2
title: init — создание конфигурации native-update
description: Команда native-update init создаёт native-update.config.js, запрашивая ID приложения, URL сервера, ключ API приложения и канал по умолчанию. Флаг --example добавляет рабочий пример интеграции.
keywords: [native-update init, конфигурация ota capacitor, native-update.config.js, настройка native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — создание конфигурации native-update

**`native-update init` — интерактивная команда начальной настройки. Она задаёт четыре вопроса и записывает `native-update.config.js`; с `--example` рядом создаётся пример интеграции, готовый к импорту.** Выполните её один раз после установки плагина в проект.

## Синтаксис

```bash
npx native-update init [options]
```

## Флаги

| Флаг | По умолчанию | Назначение |
|---|---|---|
| `--example` | `false` | Дополнительно создать `native-update-example.js` с последовательностью проверки, скачивания и подготовки пакета. |
| `--backend <type>` | `custom` | Меняет только список «Следующие шаги» в конце. `express` добавляет шаг с запуском `backend create express`; `custom` ничего не добавляет. `firebase` и `vercel` выводят уведомление о том, что эти шаблоны удалены в версии 5.0.4. |
| `-h, --help` | — | Показать справку и завершить работу. |

## Интерактивные вопросы

Команда всегда запрашивает следующие четыре значения: неинтерактивного режима пока нет. Флаг `--example` дополнительно создаёт начальный файл интеграции.

| Вопрос | Тип | Проверка и значение по умолчанию | Примечание |
|---|---|---|---|
| **ID приложения** | текст | Обязательная непустая строка | Укажите UUID `app_id`, выданный размещённой панелью, например `550e8400-e29b-41d4-a716-446655440000`. Значение записывается в `config.appId`; CLI проверяет только непустую строку. |
| **URL сервера обновлений** | текст | По умолчанию `https://nativeupdatebe.aoneahsan.com/api` | Записывается в `config.serverUrl`. При собственном размещении используйте HTTPS-сервер. |
| **Ключ API приложения** | текст | Обязательная непустая строка | Записывается в `config.apiKey`. Скопируйте ключ из панели и ограничьте его своим клиентом. |
| **Канал обновлений по умолчанию** | выбор | `production` / `staging` / `development` | Записывается в `config.channel`; устройство по умолчанию проверяет обновления в этом канале. |

## Примеры

### Основная настройка

```bash
npx native-update init
```

После четырёх ответов команда создаст `./native-update.config.js`. Если файл уже есть, CLI спросит перед перезаписью. Передайте также `--example`, если вместе с обновлённой конфигурацией нужен пример интеграции.

### Настройка с примером

```bash
npx native-update init --example
```

Создаёт `native-update.config.js` и `native-update-example.js`. Пример показывает последовательность: инициализация → подтверждение текущего запуска → проверка → скачивание → подготовка к следующему холодному запуску.

### Настройка для сервера Express

```bash
npx native-update init --backend express --example
```

Результат тот же, что у `init --example`, но заключительная подсказка рекомендует `npx native-update backend create express`. Флаг `--backend` меняет только подсказку и не создаёт сам сервер.

## Содержимое конфигурации

Успешный запуск `init` создаёт `native-update.config.js` такого вида (значения подставлены из ответов):

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

Поле `publicKey` оставлено для заполнения после выполнения `keys generate`.

## Частые ошибки

| Ошибка | Причина | Решение |
|---|---|---|
| `Initialization cancelled.` | При запросе на перезапись существующего `native-update.config.js` вы ответили `No`. | Повторите `init` и ответьте `Yes` либо сначала удалите файл. |
| `Initialization failed: <message>` | Не удалось записать файл: недостаточно прав, каталог доступен только для чтения или диск заполнен. | Запустите команду в доступном для записи каталоге; проверьте `ls -l`. |

## Следующие шаги

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

С `--backend express` CLI также предложит `npx native-update backend create express` — эта команда создаёт рабочий собственный сервер обновлений. Его настройка описана на странице [`backend create`](./backend-create.md).

## Примечания и ограничения

- Сейчас `init` работает **только интерактивно**. Флагов `--app-id`, `--server-url`, `--channel` нет; в автоматическом конвейере записывайте `native-update.config.js` напрямую.
- Созданный файл использует ESM (`export default { … }`). Для CommonJS измените экспорт или разместите файл в пакете с `"type": "module"`.
- `init` **не меняет** `AndroidManifest.xml`, `Info.plist` и `capacitor.config.ts`. Настройка платформ описана в руководствах по платформам.

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
