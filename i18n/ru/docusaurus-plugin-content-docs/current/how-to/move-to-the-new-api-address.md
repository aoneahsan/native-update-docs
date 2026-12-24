---
sidebar_position: 9
title: "Переход на новый адрес API"
description: "Сервер Native Update теперь находится на api.nativeupdate.com, а старый адрес продолжает отвечать. Что и когда изменить в приложении, скриптах и ИИ-приложениях."
keywords: [адрес api native-update, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# Переход на новый адрес API

24 декабря 2026 года наш сервер переехал на `https://api.nativeupdate.com`. Прежний адрес, `https://nativeupdatebe.aoneahsan.com`, по-прежнему отвечает на все запросы, поэтому приложение, выпущенное в прошлом году, и сегодня получает обновления.

Когда-нибудь мы хотим отключить старый адрес. Это случится только после целого месяца, за который к нему никто не обратился. Если им ещё пользуется что-то ваше, панель управления об этом скажет.

## Что меняется, а что нет

| Где задаётся | Было | Стало |
|---|---|---|
| `serverUrl` в приложении | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, если вы его используете | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` или `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| API управления | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| ИИ-приложения (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

Идентификаторы приложений, ключи API, токены доступа и ключи подписи остаются прежними. Вебхуки тоже: запросы вам отправляем мы, и подпись создаётся так же.

## Приложение

Измените `serverUrl`. Если задан `allowedHosts`, поменяйте его в том же релизе: бандлы скачиваются с того адреса, к которому обращается приложение.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

Выпустите это со следующей версией в магазине или отправьте живым обновлением. Во втором случае пусть оно применится при следующем запуске, а не посреди сеанса: после вызова `initialize()` конфигурация блокируется.

Те, кто не обновится, останутся на старом адресе, и у них всё продолжит работать.

## Скрипты и CLI

Если вы никогда не указывали сервер, просто обновите `native-update`: новый адрес уже используется в CLI по умолчанию. Если указывали, измените `NATIVE_UPDATE_SERVER` или `--server`. Пока задан старый адрес, CLI пишет одну строку в stderr, поэтому вывод, который вы разбираете, не меняется.

## ИИ-приложения

Удалите Native Update из Claude, ChatGPT или Cursor и добавьте снова с новым адресом. Шаги для каждого описаны на странице [Подключение ИИ-приложения](../developers/assistants.md).

## Как понять, что всё получилось?

Каждый ответ со старого адреса содержит заголовок `Deprecation` и `Link` на тот же путь на новом. Новый адрес не отправляет ни того, ни другого.
