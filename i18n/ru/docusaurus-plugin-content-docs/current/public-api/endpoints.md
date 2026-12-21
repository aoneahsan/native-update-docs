---
sidebar_position: 2
title: Публичный API — маршруты
description: Маршруты публичного API управления с примерами curl — токены, приложения, API-ключи, подпись, резервная копия хранилища ключей, пакеты, публикация, охват и задания.
keywords: [маршруты native-update API, API загрузки OTA, создание приложения, управление API-ключами, ключ подписи, резервная копия хранилища ключей, публикация пакета, охват, curl native update]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# Маршруты

Базовый URL: `https://nativeupdatebe.aoneahsan.com/api/public/v1`. Каждый запрос передаёт заголовок `Authorization: Bearer nu_pat_…`.

В примерах заданы:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

Вместо `{app}` можно указать числовой ID или `app_id`, который Native Update создаёт для приложения (например, `07a6b603-fefc-4d0d-941e-8989a59ca780`). В CI используйте `app_id`: он остаётся постоянным на протяжении жизни приложения. Новое приложение получает новый `app_id`. Значение вида `com.example.app` — это `bundle_id` приложения.

## Токен

### `GET /token`

Показывает назначение токена и доступные ему приложения. Вызовите первым, чтобы проверить ID приложений и право на удаление.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

`all_apps: true` даёт доступ ко всем вашим приложениям, включая созданные позже. Список `apps` в таком случае отражает только текущее состояние. Секрет токена здесь не возвращается: скопируйте его из панели.

## Приложения

### `GET /apps`

Список приложений, которыми управляет токен. Постраничная выдача: 20 по умолчанию, максимум 50.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

Возвращает приложение, включая `id`, `app_id`, `bundle_id`, `name`, `platform`, `platforms`, `channels` и `created_at`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

### `POST /apps` — создание

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| Поле | Обязательно | Примечание |
|---|---|---|
| `name` | Да | Отображаемое имя. |
| `bundle_id` | Нет | ID пакета в обратной DNS-нотации. Уникален на платформе; после задания не меняется. |
| `platform` | Нет | `ios`, `android` или `both` (по умолчанию). |
| `description` | Нет | Произвольное описание. |

Ответ **201** содержит новое приложение. Токен с доступом к выбранным приложениям автоматически получает доступ к созданному им приложению. Ошибки: **409 `BUNDLE_ID_TAKEN`**, если `bundle_id` занят; **422 `APP_LIMIT_REACHED`**, если достигнут лимит плана.

### `PATCH /apps/{app}` — изменение

Меняет `name`, `platform` и `description`. Поле `bundle_id` неизменно и здесь не принимается. Ответ **200** содержит обновлённое приложение.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

### `DELETE /apps/{app}`

Требуется право **`apps.delete`**; иначе ответ **403 `TOKEN_PERMISSION_DENIED`**. Удаление безвозвратно и также удаляет пакеты и API-ключи приложения.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

Ответ: `{"data":{"deleted":true,"id":12}}`.

Ответ:

```json
{ "data": { "deleted": true, "id": 12 } }
```

## Пакеты

### `GET /apps/{app}/builds`

Пакеты от новых к старым. Фильтры: `channel` (`production`, `staging`, `development`) и `status` (`uploading`, `processing`, `active`, `archived`, `failed`, `paused`). Параметр `per_page`: 1–50, по умолчанию 20; `page` — номер страницы. Неизвестный канал или статус даёт **422**, а не игнорируется.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

### `GET /apps/{app}/builds/{build}`

Возвращает `id`, `version`, `channel`, `status`, `checksum`, `checksum_algorithm`, `signature`, `file_size`, `release_notes`, `min_native_version`, `payload_type`, `rollout_percentage`, `mandatory`, `promoted_from_id` и `created_at`.

### `POST /apps/{app}/builds` — загрузка

Загрузка всегда ставится в очередь. Ответ **202** содержит `job_id`, `status_url` и сведения о пакете; отслеживайте его через [очередь заданий](/public-api/async-jobs).

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

| Поле | Обязательно | Примечание |
|---|---|---|
| `file` | Да | ZIP-пакет, по умолчанию не больше 100 МБ. |
| `version` | Да | Строгий SemVer, например `1.2.0`; новее текущей версии канала. |
| `channel` | Да | `production`, `staging` или `development`. |
| `release_notes` | Нет | До 5000 символов. |
| `min_native_version` | Нет | Минимальная нативная версия приложения. |
| `payload_type` | Нет | `web_bundle` (по умолчанию) — код Capacitor или React Native; `assets` — файлы, читаемые нативным Android- или Flutter-приложением, но не код. Устройству предлагается лишь пакет, который его SDK умеет применять. |
| `rollout_percentage` | Нет | 1–100, по умолчанию 100. |
| `mandatory` | Нет | `true` помечает выпуск как обязательный в метаданных для устройства. Политику применяет приложение; SDK не устанавливает обновление автоматически. По умолчанию `false`. |
| `signature` | Нет | Отдельная подпись байтов пакета RSA-SHA256 в base64 (с версии **4.1.0**). |

:::tip Два способа подписи
Если у приложения есть серверный ключ подписи, сервер подписывает пакет сам. При локальной подписи командой `native-update bundle sign` отправьте полученную подпись в поле `signature`; она имеет приоритет перед серверной. Закрытый ключ остаётся у вас, открытый встроен в бинарный файл приложения. CLI `deploy` автоматически подхватывает соседний файл `.sig` и отказывается загружать пакет, контрольная сумма которого не совпадает с записанной. Сервер не может проверить вашу локальную подпись без открытого ключа: проверка на устройстве завершается отказом при неверной подписи. До версии 4.1.0 передать такую подпись было нельзя.
:::

До постановки задания сервер отклоняет повторную версию с **409 `VERSION_ALREADY_EXISTS`** и версию не новее активной с **422 `VERSION_NOT_NEWER`**. Это не даёт понизить версию действующего канала или повторно опубликовать уже исправленную версию.

### `PATCH /apps/{app}/builds/{build}` — приостановка, возобновление, архивирование

Поля: `status` (`active`, `paused`, `archived`), `release_notes` (до 5000 символов), `min_native_version` (строка либо `null`), `mandatory` (логическое значение). Устройствам выдаются только активные пакеты, поэтому приостановка действует со следующей проверки. Попытка сделать активным пакет со статусом `uploading`, `processing` или `failed` даёт **422 `BUILD_NOT_READY`**: активация происходит после завершения задания загрузки.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

### `POST /apps/{app}/builds/{build}/promote`

Копирует запись пакета в другой канал без повторной загрузки файла; новая запись ссылается на тот же объект хранилища. Передайте `target_channel`. Ответ **201** содержит новый пакет и `promoted_from_id`; продвижение в исходный канал даёт **422 `ALREADY_IN_CHANNEL`**.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

### `PATCH /apps/{app}/builds/{build}/rollout`

Передайте `rollout_percentage` от 0 до 100 (например, 10 → 25 → 50 → 100; 0 останавливает новую выдачу), `enabled` (`false` — приостановить, `true` — возобновить) или оба поля. Приостановка не меняет процент и не откатывает уже установленные пакеты.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

### `DELETE /apps/{app}/builds/{build}`

Требуется **`builds.delete`**, иначе **403 `TOKEN_PERMISSION_DENIED`**. Удаление безвозвратно; файл очищается в фоне. Продвинутый в другой канал пакет продолжит работать: очистка учитывает общие файлы.

## API-ключи

Ключи приложения `nu_app_…` авторизуют плагин на маршрутах устройств. Здесь можно создавать, менять, показывать, ограничивать и отзывать их. Секрет показывается только при создании, смене или явном просмотре.

### `GET /apps/{app}/api-keys`

Список ключей без полных секретов. Ответ содержит `id`, `name`, `key_preview`, `status`, `recoverable`, `restrictions`, `unrestricted`, `blocked_count`, `last_blocked_at`, `last_blocked_reason`, `last_used_at`, `rotated_at` и `created_at`.

Ответ:

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — создание

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

Ответ **201** содержит `plaintext_key`. Ошибки: **422 `MAX_KEYS_REACHED`** при трёх активных ключах и **429 `KEY_ACTION_RATE_LIMITED`** при слишком частых операциях. При 429 дождитесь срока из `Retry-After`.

Ответ:

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `GET /apps/{app}/api-keys/{key}`

Один ключ; только безопасные поля, без полного секрета.

### `POST /apps/{app}/api-keys/{key}/rotate`

Выдаёт новый `plaintext_key` и немедленно делает старый недействительным. Ответ **200**.

Ответ:

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

Повторно показывает секрет восстанавливаемого ключа. Ответ **200**. Для ключа, выпущенного до появления восстановления, ответ **409 `PLAINTEXT_UNAVAILABLE`**; смените его.

Ответ:

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

Ограничивает клиентские источники ключа или снимает ограничения. Полная модель: [ограничение API-ключей](/how-to/restrict-api-keys).

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

`origins` содержит разрешённые веб-источники с точным совпадением схемы и порта (`http://` — только для локальных хостов); допустима маска `https://*.example.com`. `android`: элементы `{ package_name, sha256?: [], sha1?: [] }`; `ios`: `{ bundle_id, team_id? }`. **Пустое тело снимает все ограничения**, и ключ работает откуда угодно. Ответ **200** возвращает обновлённый ключ.

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` отключает ключ сразу; `deprecate` помечает его к выводу из эксплуатации, сохраняя работоспособность. Оба отвечают **200**.

### `DELETE /apps/{app}/api-keys/{key}`

Требуется **`keys.delete`**, иначе **403 `TOKEN_PERMISSION_DENIED`**. Отсутствующий ключ даёт **404 `KEY_NOT_FOUND`**.

Ответ:

```json
{ "data": { "deleted": true, "id": 6 } }
```

## Ключ подписи

У приложения может быть не больше одного активного ключа подписи. API возвращает только **открытый** ключ и его отпечаток; закрытый ключ никогда не покидает сервер.

### `GET /apps/{app}/signing-key`

Без ключа: **200** и `{"data":{"configured":false}}`, а не 404. С ключом ответ содержит `configured`, `id`, `name`, `public_key`, `fingerprint`, `status`, `created_at`, `rotated_at`.

Ответ:

```json
{ "data": { "configured": false } }
```

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — создание

Передайте `name`. Ответ **201**. Если ключ уже есть, вернётся **409 `SIGNING_KEY_EXISTS`**; используйте смену.

### `POST /apps/{app}/signing-key/rotate`

Передайте новое `name`. Ответ **200** с новым открытым ключом. Если активного ключа нет, вернётся **409 `NO_ACTIVE_SIGNING_KEY`**: сначала создайте его.

## Резервная копия хранилища ключей

Загрузите ZIP-копию Android-хранилища ключей подписи, чтобы восстановить её для CI или нового участника команды. Файл хранится **приватно** и скачивается только через API; публичного URL нет.

### `GET /apps/{app}/keystore`

Без копии: `{"data":{"configured":false}}`. При наличии возвращаются только `original_name`, `size_bytes`, `sha256` и `uploaded_at`.

Ответ:

```json
{ "data": { "configured": false } }
```

### `POST /apps/{app}/keystore` — загрузка или замена

Обязательное поле `file`: ZIP размером **не более 10 МБ**. Повторная загрузка заменяет прежнюю копию. Ответ **201** содержит метаданные; другой формат даёт **422 `KEYSTORE_MUST_BE_ZIP`**.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

### `GET /apps/{app}/keystore/download`

Передаёт ZIP как `application/zip` через сервер из приватного хранилища. Без копии: **404 `KEYSTORE_NOT_FOUND`**.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

### `DELETE /apps/{app}/keystore`

Удаляет копию. Ответ: `{"data":{"deleted":true}}`.

Ответ:

```json
{ "data": { "deleted": true } }
```

## Задания

### `GET /jobs/{jobId}`

Возвращает `id`, `type`, `status`, `attempts`, `result`, `error`, `status_url`, `queued_at` и `finished_at`. Задание доступно любому токену, управляющему его приложением: смена токена не лишает доступа к уже начатой публикации.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

## Ошибки

| Статус | Код | Значение |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | Токен не передан. |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | Не токен `nu_pat_…`; ключ `nu_app_…` предназначен для устройств. |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | Токен обрезан или набран с ошибкой. |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | Неизвестный или отозванный токен. |
| 401 | `ACCESS_TOKEN_INVALID` | Срок действия истёк. |
| 403 | `ACCOUNT_SUSPENDED` | Аккаунт, которому принадлежит токен, заблокирован. |
| 403 | `TOKEN_PERMISSION_DENIED` | Не хватает отдельного права `builds.delete`, `apps.delete` или `keys.delete`; смотрите `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Объект отсутствует или недоступен токену. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Конфликт или невыполненное предварительное условие. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Запрос отклонён по смыслу. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Ограничение частоты: 120 запросов в минуту, 30 загрузок в час или предел действий с ключом; смотрите `Retry-After`. |
| 500 | `UPLOAD_FAILED` | Пакет не удалось принять к обработке. |
