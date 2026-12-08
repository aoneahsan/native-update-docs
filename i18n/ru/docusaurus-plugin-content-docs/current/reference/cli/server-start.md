---
sidebar_position: 7
title: server start — локальный сервер для просмотра пакетов
description: native-update server start запускает локальный сервер Express для просмотра созданных пакетов и метаданных. Он не реализует контракт проверки обновлений SDK v5.
keywords: [native-update server start, локальный сервер ota, просмотр пакетов capacitor, сервер express native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — локальный сервер для просмотра пакетов

**`native-update server start` запускает небольшой сервер Express для просмотра созданных пакетов и метаданных.** Его конечные точки `/api/latest` и `/bundles/<filename>` предназначены для проверки результатов CLI. SDK v5 вызывает `/v1/updates/check`, требует ключ API приложения и HTTPS для нативного скачивания. Поэтому этот сервер нельзя использовать как `serverUrl` для обновления устройства.

Это **инструмент разработки** без авторизации, ограничений частоты, постоянной базы данных и процентного развёртывания. Для работы с устройствами используйте облачную службу или настоящий сервер по контракту.

## Синтаксис

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## Флаги

| Флаг | По умолчанию | Описание |
|---|---|---|
| `-p, --port <port>` | `3000` | Порт сервера; убедитесь, что он свободен. |
| `-d, --dir <dir>` | `./update-bundles` | Каталог ZIP-пакетов и JSON-метаданных; по умолчанию в него пишет `bundle create`. |
| `--cors` | `true` | Включить свободный CORS (`Access-Control-Allow-Origin: *`). Он уже включён; `--no-cors` отключает. |
| `-h, --help` | — | Показать справку и завершить работу. |

## Примеры

### Стандартный запуск на порту 3000

```bash
npx native-update server start
```

Вы увидите:

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### Другой порт и каталог пакетов

```bash
npx native-update server start --port 8765 --dir ./releases
```

### Просмотр локального пакета

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## Конечные точки

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | Метаданные новейшего пакета канала; по умолчанию `production`. Добавляет `downloadUrl` для `/bundles/<filename>` на том же сервере. При отсутствии пакета возвращает **404**. |
| `GET` | `/api/bundles` | Список ZIP-файлов в виде `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`. |
| `GET` | `/bundles/<filename>` | Содержимое ZIP через `express.static`, без проверки подписи и авторизации. |
| `GET` | `/health` | `{ "status": "ok", "server": "native-update-dev" }`. |

### Формат ответа `/api/latest`

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

Поля соответствуют JSON-метаданным от `bundle create`; `downloadUrl` добавляется при запросе.

## Проверка обновления на устройстве

Используйте облачную службу или собственный сервер по [контракту API v5](/backend/api-contract), с HTTPS и подписанными метаданными пакета. Локальный сервер просмотра не реализует этот контракт. Кроме того, мобильное устройство не может открыть сервер вашей машины через собственный адрес `localhost`.

## Частые ошибки

| Ошибка | Причина | Решение |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | Порт 3000 занят. | Передайте `--port <free port>` или остановите другой процесс. |
| `Error: ENOENT, no such file or directory '<dir>'` при первом запросе | Каталог `--dir` отсутствует. | Сначала выполните `bundle create` или укажите существующий каталог. |
| `404 {"error":"No bundles found"}` | Нет JSON-метаданных нужного канала в `--dir`. | Создайте пакет с `--channel <channel>` для нужного канала. |

## Чего сервер разработки не делает

- **Не проверяет подпись.** Он выдаёт любой ZIP из каталога и не создаёт подписанный ответ проверки, требуемый SDK v5.
- **Не авторизует.** В локальной сети любой может обратиться к `http://<your-ip>:3000`. Не открывайте сервер вне доверенной сети.
- **Не ограничивает частоту.** Запросами его легко перегрузить.
- **Не задаёт процент охвата.** Всегда выдаёт последний пакет канала; для постепенного развёртывания используйте облачную службу.
- **Не собирает аналитику.** Для статистики скачиваний используйте [`monitor`](./monitor.md) с настоящим сервером.
- **Не поддерживает HTTPS.** Один TLS-прокси не добавит отсутствующую конечную точку проверки v5.
- **Не хранит данные помимо файлов.** Перезапуск ничего не удаляет, удаление каталога пакетов стирает все данные.

## Остановка сервера

`Ctrl+C` останавливает сервер. CLI не устанавливает для этой команды обработчиков сигналов, поэтому процесс завершается штатным поведением Node и порт освобождается.

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
