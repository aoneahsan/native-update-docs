---
sidebar_position: 4
title: bundle create — упаковка веб-сборки для OTA
description: Команда native-update bundle create упаковывает собранный веб-каталог в ZIP и создаёт JSON с версией, каналом, размером и контрольной суммой SHA-256.
keywords: [native-update bundle create, ZIP-пакет OTA, Capacitor, SHA-256, метаданные пакета]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — упаковка веб-сборки для OTA

**`native-update bundle create <webDir>` упаковывает готовый веб-каталог (`./dist` или `./www`) в версионированный ZIP и создаёт рядом JSON с контрольной суммой SHA-256.** Обычная последовательность выпуска: собрать приложение, создать пакет, подписать его, затем загрузить. Команда работает только с локальными файлами и не обращается к сети.

## Синтаксис

```bash
npx native-update bundle create <webDir> [options]
# Псевдоним:
npx native-update bundle create-bundle <webDir> [options]
```

`<webDir>` обязателен: это существующий каталог с `index.html` в корне. Указывать корень исходного проекта нельзя.

## Параметры

| Параметр | По умолчанию | Назначение |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | Каталог ZIP и JSON; создаётся при необходимости. |
| `-v, --version <version>` | `version` ближайшего `package.json`, иначе дата `YYYY.MM.DD` | Версия пакета, желательно SemVer. |
| `-c, --channel <channel>` | `production` | Канал, например `production`, `staging`, `beta`, `canary`. |
| `-m, --metadata <json>` | `{}` | Дополнительные поля JSON. Служебные поля CLI перезаписывает. |
| `-h, --help` | — | Справка. |

## Примеры

```bash
npx native-update bundle create ./www
npx native-update bundle create ./dist --version 1.2.0 --channel staging
npx native-update bundle create ./www --metadata '{"releaseNotes":"Исправления ошибок","sha":"abc123"}'
yarn build
npx native-update bundle create ./dist --channel production
```

Первый вызов создаёт `./update-bundles/bundle-<version>-<epoch>.zip` и одноимённый `.json`. Пользовательские поля `--metadata` добавляются к метаданным; `version`, `channel`, `created`, `platform`, `checksum`, `size`, `filename` всегда задаёт CLI.

## Содержимое

В ZIP лежат все файлы `<webDir>` относительно корня архива: `index.html` остаётся в корне. Используется максимальный уровень сжатия. Пример JSON:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` — шестнадцатеричная SHA-256 сумма ZIP. SDK сверяет её после загрузки и может определить, что пакет уже есть на устройстве.

## Защита от упаковки исходников

Команда отклоняет каталог, если в его корне есть `node_modules`, `.git`, `.env`, `.env.local` или `.env.production`. Это защита от случайной публикации исходного проекта и секретов. Указывайте каталог результата сборки; проверку нельзя отключить.

## Частые ошибки

| Сообщение | Причина | Действие |
|---|---|---|
| `<webDir> is not a directory` | Путь не существует или указывает на файл. | Укажите каталог сборки. |
| `No index.html found in <webDir>` | В корне нет `index.html`. | Проверьте настройку сборщика. |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | Указан корень проекта. | Используйте `./dist` или `./www`. |
| `Invalid JSON in --metadata: <reason>` | Неверный JSON. | Исправьте кавычки и синтаксис. |
| `Failed to create bundle: EACCES …` | Недостаточно прав. | Проверьте права или выберите доступный `--output`. |

Успех возвращает код `0`, ошибка — `1`. При успехе CLI выводит путь ZIP, размер, сумму, JSON и следующие шаги: подписать пакет и загрузить на сервер.

## Замечания

- SHA-256 вычисляется потоком: даже пакет больше 100 МБ не загружается целиком в память.
- ID имеет вид `bundle-<version>-<epoch_ms>`; метка времени позволяет повторно собрать ту же версию.
- Повторная упаковка тех же файлов может дать другую сумму из-за временной метки и порядка архивации. После создания считайте пакет неизменяемым.
- CLI не проверяет, выпускали ли вы уже сочетание версии и канала. Размещённый сервер отклоняет дубликаты; собственный должен делать то же.

## Сопровождение

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
