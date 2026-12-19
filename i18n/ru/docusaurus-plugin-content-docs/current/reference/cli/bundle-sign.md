---
sidebar_position: 5
title: bundle sign — подпись OTA-пакета закрытым ключом
description: Команда native-update bundle sign создаёт подпись RSA-SHA256 для ZIP-пакета и локальный JSON-файл .sig. CLI передаёт значение подписи с пакетом, а устройство проверяет метаданные обновления.
keywords: [native-update bundle sign, RSA-SHA256, подпись OTA, файл .sig]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# `bundle sign` — подпись пакета закрытым ключом

**`native-update bundle sign <bundlePath> --key <private-key>` подписывает ZIP алгоритмом RSA-SHA256 и создаёт рядом JSON-файл `.sig`.** Это следующий шаг после `bundle create`: SDK отклонит пакет, подпись которого не проходит проверку открытым ключом приложения. Команда работает локально и не обращается к сети.

## Синтаксис

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]
# Псевдоним:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

`<bundlePath>` — ZIP, созданный через `bundle create`. Ключ `-k, --key <path>` обязателен и должен указывать на **закрытый** ключ PKCS#8 PEM. `-o, --output <path>` задаёт путь подписанной копии; по умолчанию расширение `.zip` заменяется на `.signed.zip`, а `.sig` создаётся рядом. `-h, --help` выводит справку.

## Примеры

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

Создаются `bundle-1.2.0-1715450096000.signed.zip` — побайтовая копия входного ZIP — и `bundle-1.2.0-1715450096000.signed.sig`.

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

Здесь результат — `./releases/bundle-v1.2.0.zip` и `./releases/bundle-v1.2.0.sig`. В CI сначала получите закрытый ключ из защищённого хранилища:

```bash
# Закрытый ключ уже помещён в ./keys/ci-private.pem на шаге расшифровки секретов
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## Файл подписи

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

`signature` — подпись исходных байтов ZIP в Base64. Контрольная сумма помогает CLI отклонить устаревшую подпись до загрузки. Устройство не читает `.sig`: оно получает подпись из ответа проверки обновления и сверяет ZIP с доверенным открытым ключом, предоставленным приложением.

## Частые ошибки

| Сообщение | Причина | Действие |
|---|---|---|
| `ENOENT` для `<bundlePath>` | ZIP отсутствует. | Сначала выполните `bundle create` и используйте выведенный путь. |
| `ENOENT` для `<keyPath>` | Закрытый ключ отсутствует. | Выполните `keys generate` или исправьте `--key`. |
| `PEM routines:get_name:no start line` | Файл не является подходящим PEM. | Используйте ключ PKCS#8 PEM из `keys generate`. |
| `asn1 encoding routines::nested asn1 error` | Ключ повреждён или обрезан. | Восстановите его из защищённой копии. |
| Другая ошибка | Права доступа, место на диске или ошибка ОС. | Исправьте указанную причину. |

Код выхода — `0` при успехе, `1` при ошибке. CLI печатает пути подписанного ZIP и `.sig`.

## Передайте подпись в метаданных сборки

Сохраните `.sig` рядом с подписанным ZIP для `native-update deploy` либо передайте путь через `--signature`. CLI считывает значение подписи и загружает его вместе с ZIP. Размещённый сервис хранит его в метаданных сборки и возвращает при проверке обновления. Собственный сервер должен возвращать подпись так же; отдельно обслуживать файл `.sig` не требуется. Если проверка подписи включена, а корректной подписи в метаданных нет, SDK отклонит пакет.

Перед загрузкой проверьте пару ключей командой [`bundle verify`](./bundle-verify.md):

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
```

Успешный код `0` у `verify` означает, что подпись проверяется соответствующим открытым ключом.

## Особенности

- В v5.x поддерживается только `RSA-SHA256` с RSA-ключами 2048 или 4096 бит; EC-ключи отклоняются CLI и проверяющими компонентами.
- Подписанный ZIP побайтово равен исходному. Новый артефакт — файл подписи.
- Повторная подпись тех же байтов тем же ключом даёт тот же результат.

## Сопровождение

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
