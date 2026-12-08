---
sidebar_position: 1
title: CLI — обзор
description: CLI native-update входит в пакет npm. Он создаёт конфигурацию, ключи и пакеты, подписывает и проверяет их, раздаёт пакеты локально для изучения, развёртывает релизы, читает статистику и создаёт собственный сервер обновлений.
keywords: [cli native-update, cli capacitor, cli для ota-пакетов, команды native-update, cli подписи пакетов]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — обзор

**CLI `native-update` — инструмент Node.js из того же пакета npm, что и плагин.** Он создаёт конфигурацию и ключи подписи, упаковывает веб-сборку, подписывает и проверяет пакеты, отправляет релизы на облачный сервер, раздаёт пакеты локально для изучения, читает статистику развёртываний с сервера и создаёт собственный сервер обновлений. SDK работает на устройстве; CLI — на вашей машине и в CI.

Глобальная установка не нужна. CLI находится в поле `bin` пакета `native-update`, поэтому `npx native-update <command>` работает, когда пакет добавлен в `package.json` проекта.

## Когда использовать CLI

| Задача | Команда | Примечание |
|---|---|---|
| Создать `native-update.config.js` с вопросами | [`init`](./init.md) | Интерактивно запрашивает ID приложения, URL сервера, ключ API и канал |
| Создать пару RSA-ключей подписи | [`keys generate`](./keys-generate.md) | Записывает `private-*.pem` и `public-*.pem` с временной меткой |
| Упаковать `./dist` или `./www` в ZIP и JSON-метаданные | [`bundle create`](./bundle-create.md) | SHA-256, версия, канал и дополнительные данные |
| Подписать пакет закрытым ключом | [`bundle sign`](./bundle-sign.md) | RSA-SHA256, отдельный JSON-файл `.sig` |
| Проверить подпись открытым ключом | [`bundle verify`](./bundle-verify.md) | При неверной подписи код завершения 1 |
| Загрузить и выпустить подписанный пакет в облачной службе | [`deploy`](./deploy.md) | Поддерживает процент охвата и ожидание обработки |
| Запустить небольшой локальный сервер Express | [`server start`](./server-start.md) | Только для разработки и проверки работы на устройстве |
| Один раз прочитать статистику сервера, который отдаёт `/api/stats` | [`monitor`](./monitor.md) | Одно чтение и выход |
| Создать собственный сервер обновлений на Express для своего HTTPS-хоста | [`backend create`](./backend-create.md) | Одно приложение, один ключ устройства, пакеты на диске |

## Установка CLI

CLI входит в пакет npm `native-update`. Есть три варианта:

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` выводит версию установленного пакета.

## Общая справка

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

Короткий `-V` и полный `--version` выводят версию пакета CLI.

## Быстрый рабочий процесс

Чаще всего в проекте команды выполняются так:

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

Затем выполните [`npx native-update deploy`](./deploy.md) для облачной службы или загрузите подписанный ZIP и `.sig` через выпускной процесс собственного сервера. После публикации работу продолжит SDK на устройстве.

## Коды завершения

Команды соблюдают единый контракт, удобный для скриптов и CI:

| Код | Значение |
|---|---|
| `0` | Успех. |
| `1` | Обработанная ошибка: неверный аргумент, отсутствие файла, ошибка JSON, несовпадение подписи, недоступность сервера и т. п. Перед выходом CLI пишет сообщение в `stderr`. |

В рабочих сценариях CLI не должен выводить стек исключения: ошибки перехватываются и сопровождаются понятным сообщением перед `process.exit(1)`. Стек Node указывает на ошибку CLI, о которой стоит сообщить.

## Формат вывода

- **Строки состояния** имеют цветной значок: `🔨` создание, `🔏` подпись, `🔍` проверка, `🔑` ключи, `🚀` сервер и настройка, `📊` мониторинг.
- **Успех** завершается зелёной строкой `✅`, часто с подсказкой о дальнейших шагах.
- **Ошибка** завершается красной строкой `❌` в `stderr`. Команда `<cmd> 2>error.log` сохранит только ошибки.
- **Долгая команда** `server start` показывает заголовок и работает, пока вы не остановите её через `Ctrl+C`. `monitor` читает один раз и завершается.

## Где создаются файлы по умолчанию

| Артефакт | Путь | Как изменить |
|---|---|---|
| Конфигурация | `./native-update.config.js` | Нельзя |
| Пример интеграции | `./native-update-example.js`, только с `--example` | Нельзя |
| Ключи (`private-<ts>.pem`, `public-<ts>.pem`) | `./keys/` | `keys generate --output <dir>` |
| ZIP и JSON-метаданные | `./update-bundles/` | `bundle create --output <dir>` |
| Подписанная копия и `.sig` | Рядом с исходным пакетом | `bundle sign --output <path>` |
| Собственный сервер обновлений | `./native-update-backend/` | `backend create express --output <dir>` |

Файлы можно перемещать и переименовывать. SDK на устройстве важно не их расположение на машине сборки, а URL выдачи пакета.

## Чего CLI не делает

- **`deploy` загружает пакеты в облачную службу.** Он принимает пакет и, при необходимости, подпись, затем создаёт релиз. Отдельные `bundle create`, `sign` и `verify` работают локально.
- **CLI не вызывает SDK на устройстве.** Методы вроде `NativeUpdate.checkForUpdate()` существуют в приложении или браузере; CLI работает в Node.
- **CLI не меняет `AndroidManifest.xml` и `Info.plist`.** Настройка платформ описана в [руководствах](/platforms/android); `init` создаёт только JS-конфигурацию.
- **`backend create` не создаёт сервис для нескольких приложений.** Его сервер отвечает на проверку обновлений для одного приложения с одним ключом устройства в одном процессе; аккаунты, процентная раскатка и дельта-патчи есть в облачном сервисе. См. страницу [`backend create`](./backend-create.md).

## Частые вопросы

### Нужна ли глобальная установка?

Нет. После добавления `native-update` в зависимости проекта `npx native-update` использует CLI из `node_modules`. Глобальная установка допустима, но не даёт дополнительных функций и может привести к расхождению версий между проектами.

### Можно ли запускать две команды одновременно?

Команды чтения (`bundle verify`, `monitor`) — да. Команды, записывающие в один каталог (`bundle create`, `keys generate`), — нет: имена основаны на времени, и при совпадении миллисекунды возможен конфликт.

### Обращается ли CLI к удалённым серверам сам?

У CLI нет телеметрии, аналитики и автоматической проверки обновлений. Сетевые запросы выполняются явно запущенными командами: `deploy` загружает данные в настроенный облачный API, `monitor --server <url>` один раз читает указанный URL. `bundle create` не использует сеть.

### Какая версия Node нужна?

Node 24.16 или новее, как указано в `engines.node` пакета. CLI использует ESM и `fetch`.

### Где исходный код?

CLI находится в каталоге `cli/` [репозитория `native-update`](https://www.npmjs.com/package/native-update). Каждая команда реализована в `cli/commands/*.js`, а диспетчер на `commander` — в `cli/index.js`.

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
