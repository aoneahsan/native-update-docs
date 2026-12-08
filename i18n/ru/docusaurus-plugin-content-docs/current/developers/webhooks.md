---
title: Вебхуки
description: Native Update отправляет подписанный POST на ваш сервер при изменениях сборки, приложения или ключа. Примеры событий, проверка подписи, повторы и ограничения адресов.
topics: [developers, webhooks, standard webhooks]
keywords: [вебхуки native-update, события OTA, проверка Standard Webhooks в Node и PHP]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Вебхуки

**Вебхук — подписанный запрос `POST`, который Native Update отправляет на ваш сервер при выбранном событии:** поступил пакет, изменился процент доставки, выпуск приостановлен или отозван ключ приложения. Ваш сервер проверяет подпись, отвечает `2xx` и выполняет нужное действие: публикует сообщение в `#releases`, создаёт задачу или обновляет собственную панель.

## Добавление адреса {#add}

1. В панели откройте **Вебхуки** в разделе разработчика и выберите **Добавить адрес**.
2. Введите `https://`-адрес сервера и при необходимости примечание, например «сообщения в #releases».
3. Выберите хотя бы одно событие.
4. Скопируйте секрет подписи (`whsec_…`) в настройки сервера. Мы отправим письмо о добавлении адреса.
5. Нажмите **Отправить тест**. Ответ появится в журнале доставки.

При добавлении адреса на экране показывается секрет, поэтому требуется вход в течение последних 10 минут. Если включён [двухэтапный вход](/developers/two-step-sign-in), нужен и код приложения-аутентификатора. Повторный показ секрета подчиняется тем же правилам.

## Формат запроса {#request}

Каждый запрос использует `POST`, `content-type: application/json`, `user-agent: NativeUpdate-Webhooks/1.0` и три заголовка [Standard Webhooks](https://www.standardwebhooks.com):

| Заголовок | Содержимое |
|---|---|
| `webhook-id` | ID события, например `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`. Он сохраняется при повторах и **повторной отправке**; используйте его для удаления дубликатов. |
| `webhook-timestamp` | Время отправки попытки в секундах Unix. |
| `webhook-signature` | Префикс `v1,` и HMAC-SHA256 от `id.timestamp.body` в Base64. В течение 24 часов после смены секрета содержит две подписи через пробел. |

Тело всегда состоит из трёх полей. В `data` входят только поля, перечисленные для типа события; новый столбец нашей базы не попадёт на ваш сервер случайно.

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## Проверка подписи {#verify}

Проверяйте подпись по **исходным байтам тела** до разбора JSON. Отклоняйте временную метку, отличающуюся от часов сервера более чем на 5 минут, чтобы перехваченный запрос нельзя было повторить позже. Любая [библиотека Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks) принимает секрет `whsec_` без изменений; примеры ниже обходятся без дополнительных пакетов.

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

В Express читайте тело без разбора на этом маршруте: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)` и передавайте `req.body.toString('utf8')`.

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

Передайте `file_get_contents('php://input')` и заголовки в нижнем регистре через `array_change_key_case(getallheaders())`. В Laravel используйте `$request->getContent()` и `$request->header('webhook-id')`.

### Проверка по эталонному ответу {#test-vector}

Обе функции выше возвращают `true` для запроса, созданного подписывающим кодом Native Update. Секрет взят из общедоступного тестового примера Standard Webhooks. Так как метка времени уже прошла, передайте `now = 1795253400000` в Node или `1795253400` в PHP.

| | |
|---|---|
| Секрет | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

Тело, байт в байт:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

Измените один символ тела: обе функции должны вернуть `false`.

## Все события {#events}

Каждый пример показывает полное тело. ID, даты и числа приведены для иллюстрации.

### `build.uploaded` {#build-uploaded}

Пакет получен, его проверки начались. Если проверка завершится сразу, вслед за этим придёт `build.rolled_out`.

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

Пакет прошёл проверки и доступен устройствам своего канала.

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

Пакет не прошёл проверку, например из-за несовпадения подписи.

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

Сборка скопирована в другой канал. `data` описывает новую сборку, `promoted_from_id` — исходную.

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

Процент доставки увеличен или уменьшен, доставка остановлена или возобновлена вручную либо автоматической защитой после неудачных запусков. Остановка обозначается `status: "paused"`.

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

Сборка удалена. `data` содержит её данные до удаления.

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

Приложение создано.

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

Приложение удалено вместе со сборками и ключами. Для них не отправляются отдельные события `build.deleted` или ключей.

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

Для приложения создан ключ `nu_app_`. Сам секрет никогда не входит в вебхук.

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

Ключ приложения получил новый секрет. Старый перестал работать сразу; `key_preview` содержит начало нового.

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

Ключ приложения отозван и сразу перестал работать.

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

Отправляется только после нажатия **Отправить тест** и только на выбранный адрес.

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## Ответы, повторы и отключение {#retries}

- **Доставлено:** любой ответ `2xx` за 10 секунд.
- **Ошибка:** любой другой ответ, включая перенаправление — переход по нему не выполняется. Native Update сохраняет только статус и первые 4 КБ тела ответа, без заголовков.
- **Повторы:** всего 8 попыток — сразу, затем через 5 секунд, 5 минут, 30 минут, 2 часа, 5 часов, 10 часов и ещё 10 часов. `webhook-id` не меняется.
- **`410 Gone`** сразу отключает адрес.
- **Пять дней последовательных ошибок** тоже отключают адрес. В обоих случаях мы отправим письмо с последним ответом и числом неотправленных событий.

**Включить снова** повторно проверяет адрес и отправляет новые события. События за время отключения сохраняются в журнале: действие **Отправить снова** отправит выбранное событие с прежним `webhook-id`.

## Приостановка {#pause}

**Приостановить** прекращает отправку без удаления адреса. События этого периода попадают в журнал со статусом **пропущено** и не отправляются; после **Возобновить** любое из них можно отправить из журнала. Приостановленный или отключённый адрес продолжает учитываться в лимите тарифа.

## Новый секрет подписи {#rotate}

**Создать новый секрет** выдаёт адресу новый `whsec_…`. Следующие 24 часа запросы содержат две подписи — по одной на каждый секрет, чтобы вы успели перенастроить сервер. Затем остаётся только новый секрет.

## Недопустимые адреса {#refused}

Native Update проверяет адрес при добавлении и перед каждой отправкой, затем подключается только к проверенному адресу:

- Только `https://`, порт 443 или 8443, не более 2048 символов.
- Без имени пользователя и пароля в URL: для проверки запросов используйте секрет подписи.
- Без локальных и частных сетей: loopback, private, link-local, carrier-grade NAT, диапазонов документации и multicast, IPv4 внутри IPv6 и числовых форм хоста вроде `2130706433`. Если имя разрешается хотя бы в один такой адрес, оно отклоняется.
- Без собственных хостов Native Update и имён `localhost`, `.local`, `.internal`.

Отклонённая отправка считается ошибкой; данные по адресу не читаются.

## Журнал доставки {#log}

На странице **Вебхуки** видны последние 50 запросов с фильтрами по адресу и результату (доставлен, ошибка, ожидает, пропущен). Для каждого есть тело, ответ сервера, длительность и время следующей попытки. Журнал хранится 30 дней.
