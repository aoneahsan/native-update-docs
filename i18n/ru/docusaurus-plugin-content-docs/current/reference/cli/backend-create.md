---
sidebar_position: 9
title: backend create — собственный сервер обновлений на Express
description: native-update backend create express создаёт небольшой сервер на Express, который отвечает на проверку обновлений из плагина, подписывает каждый загруженный пакет и отдаёт его устройствам через ваш HTTPS-прокси.
keywords: [native-update backend create, собственный OTA-сервер, сервер обновлений Capacitor, сервер Express native-update, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — собственный сервер обновлений на Express

**`native-update backend create express` создаёт небольшой сервер на Node.js, который отвечает на проверку обновлений из плагина (`GET /v1/updates/check`), подписывает вашим закрытым ключом каждый загруженный пакет и отдаёт ZIP устройствам.** Он обслуживает одно приложение с одним ключом устройства, хранит пакеты на диске с JSON-индексом и работает за вашим собственным обратным HTTPS-прокси. Начиная с версии 5.0.4 это тот же код, что и `example-apps/node-express` в репозитории native-update; тест останавливает сборку пакета npm, если они разойдутся.

Аккаунтов, панели управления, процентной раскатки, дельта-патчей и объектного хранилища в нём нет. Всё это есть в облачном сервисе [Native Update](/backend/overview).

## Синтаксис

```bash
npx native-update backend create express [--output <dir>]

# Псевдоним:
npx native-update backend create-backend express [--output <dir>]
```

## Аргументы и параметры

| Аргумент или параметр | По умолчанию | Описание |
|---|---|---|
| `<type>` | — | `express` — единственный шаблон. |
| `-o, --output <dir>` | `./native-update-backend` | Каталог для записи. Если он уже существует, команда завершается с кодом `1` и ничего не перезаписывает. |
| `-h, --help` | — | Показать справку и выйти. |

## Что создаётся

```
native-update-backend/
├── server.js        # весь сервер
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # все настройки, которые читает сервер
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # установка, команды загрузки и проверки
```

## Маршруты

| Маршрут | Кто вызывает | Что делает |
|---|---|---|
| `GET /v1/updates/check?channel=production` | плагин | Требует `X-API-Key` и `X-Device-ID`, читает `X-Current-Version`. Предлагает самый новый активный пакет канала, только если он новее версии на устройстве. |
| `GET /v1/bundles/:id/download` | плагин | Отдаёт ZIP пакета. |
| `POST /api/bundles/upload` | вы, с `X-Admin-Key` | Принимает один ZIP размером до 100 МБ с семантической версией, вычисляет контрольную сумму SHA-256 и подписывает точные байты алгоритмом RSA-SHA256. |
| `GET /api/bundles` | вы, с `X-Admin-Key` | Показывает все загрузки. |
| `GET /api/health` | ваш мониторинг | Отвечает `{ "status": "ok" }`. |

Предложение обновления содержит `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` и `releaseNotes` — поля, описанные в [контракте API](/backend/api-contract).

## Настройка

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

Заполните `.env`:

| Настройка | Значение |
|---|---|
| `PUBLIC_BASE_URL` | HTTPS-адрес вашего прокси, например `https://updates.example.com`. Из него строятся URL загрузки. |
| `API_KEY` | Длинное случайное значение. Приложение отправляет его в `X-API-Key`. |
| `ADMIN_KEY` | Другое длинное случайное значение — для загрузок и списка. |
| `SIGNING_PRIVATE_KEY_FILE` | Файл `private-….pem`, созданный `keys generate`. |
| `PORT`, `HOST` | Где прокси находит процесс: по умолчанию `3000` и `127.0.0.1`. Ставьте `HOST=0.0.0.0`, только если прокси работает в другом контейнере. |

Затем выполните `npm start`. Если нет обязательного значения или `PUBLIC_BASE_URL` — не HTTPS-адрес, сервер сразу останавливается и называет проблему. Плагин не принимает незашифрованный HTTP, даже на localhost, поэтому устройства всегда обращаются к серверу через прокси.

## Загрузка релиза и проверка

```bash
npx native-update bundle create ./www --version 1.1.0
# Возьмите путь из строки «File:», которую выводит команда, например:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

Проверка отвечает `available: true` с полями выше. Устройство, на котором уже стоит `1.1.0`, или проверка в другом канале получают `available: false`.

## Подключение приложения

Положите в приложение соответствующий открытый ключ и один раз настройте плагин. `serverUrl` — это значение `PUBLIC_BASE_URL`, а `apiKey` — `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## Ответы без предложения обновления

| Статус | Тело | Когда |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | Проверка без `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | Проверка с другим ключом. Ключи сравниваются за постоянное время. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | Проверка без `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | Загрузка или список без ключа администратора. |
| `400` | причина, например `Only ZIP bundles are accepted` | Загрузка без единственного ZIP или без семантической версии. |
| `413` | `Bundle exceeds the 100 MB limit` | Пакет больше 100 МБ. |
| `404` | `Bundle not found` | Неизвестный ID пакета. Известный ID, файл которого пропал с диска, получает `Not Found`. |

## Прежде чем полагаться на него

- Запускайте один экземпляр. Два процесса, одновременно пишущие `metadata.json`, могут потерять загрузку.
- Делайте резервные копии `bundles/` и `metadata.json`. `.gitignore` не пускает их в git, как и `.env` с `keys/`.
- Закрытый ключ остаётся на сервере. Любой, у кого он есть, может подписать пакет, который примет ваше приложение.
- Все устройства используют один `API_KEY`, а URL загрузки работает для любого, кто его знает. На странице [Пример сервера на Node и Express](/backend/node-express-minimal) перечислено, что добавить для более крупного развёртывания.

## До версии 5.0.4

До версии 5.0.3 включительно команда создавала заготовки для Express, Firebase и Vercel, которые так и не отвечали на проверку обновлений из плагина, а `--with-monitoring` и `--with-admin` добавляли маршруты с выдуманными числами. В 5.0.4 шаблон Express заменён рабочим сервером с этой страницы, остальное удалено:

| Удалено | Что происходит теперь |
|---|---|
| `backend create firebase`, `backend create vercel` | Команда завершается с кодом `1` и предлагает `backend create express` или облачный сервис. |
| `--with-monitoring`, `--with-admin` | Выводится предупреждение, больше ничего не меняется. |

## Частые ошибки

| Сообщение | Причина | Решение |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | Каталог вывода уже существует. | Укажите другой `--output`. |
| `The firebase template was retired in 5.0.4: …` | Удалённый тип (`firebase` или `vercel`). | Используйте `express` или облачный сервис. |
| `Unknown backend type "<type>". The one template is express.` | Любой другой тип. | Используйте `express`. |
| `Could not write the server: <message>` | Ошибка файловой системы, например нет прав или закончилось место на диске. | Устраните причину и запустите команду снова. |

Код выхода — `1` в каждом из этих случаев и `0` при успехе.

## Вывод при успехе

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## Сопровождение

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
