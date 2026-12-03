---
sidebar_position: 6
title: bundle verify — проверка подписи пакета открытым ключом
description: native-update bundle verify сверяет подпись OTA-пакета RSA-SHA256 с открытым ключом. Используйте перед загрузкой в CI; при неверной подписи команда завершится с кодом 1.
keywords: [native-update bundle verify, проверка подписи ota, целостность пакета capacitor, проверка в ci native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — проверка подписи пакета открытым ключом

**`native-update bundle verify <bundlePath> --key <public-key>` повторно проверяет подпись RSA-SHA256 пакета тем же способом, что SDK на устройстве.** Используйте команду как контроль перед загрузкой из CI: пакет с неверной подписью будет отвергнут устройством, поэтому лучше обнаружить ошибку на машине сборки.

Команда работает только с локальными файлами и **не обращается к сети**.

## Синтаксис

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## Аргументы

| Аргумент | Обязательно | Описание |
|---|---|---|
| `<bundlePath>` | да | Путь к ZIP-пакету. Файл подписи `.sig` читается автоматически по тому же пути и с тем же именем. |

## Флаги

| Флаг | Обязательно | По умолчанию | Описание |
|---|---|---|---|
| `-k, --key <path>` | **да** | — | Путь к **открытому** ключу PEM в формате SPKI, который создаёт `keys generate`. |
| `-h, --help` | — | — | Показать справку и завершить работу. |

## Где ищется подпись

Команда заменяет расширение `.zip` в `<bundlePath>` на `.sig`:

| Путь пакета | Ожидаемый путь подписи |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

Если отдельного файла нет, команда завершается с кодом `1` и сообщением `No signature file found at <path>`. Переопределить поиск флагом нельзя; назовите файл подписи в соответствии с пакетом.

## Примеры

### Проверить недавно подписанный пакет

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

При верной подписи выводится:

```
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

При неверной подписи:

```
🔍 Verifying bundle signature...
❌ Bundle signature is INVALID

WARNING: This bundle may have been tampered with!
Do not deploy this bundle.
```

Код завершения — `1`.

### Добавить в контрольный этап CI

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign  ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Safety net — fail the build if the signature does not verify
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Upload step here…
```

Так вы обнаружите до доставки устройству три возможные ошибки:

1. Закрытый ключ подписи не соответствует открытому ключу приложения.
2. Содержимое пакета изменилось между подписанием и загрузкой, например при передаче файла.
3. Отдельный файл подписи отсутствует или относится к другому пакету.

## Частые ошибки

| Ошибка | Причина | Решение |
|---|---|---|
| `No signature file found at <path>` | Нет файла `.sig` рядом с пакетом. | Создайте его через `bundle sign` или исправьте имя. |
| `Failed to verify bundle: ENOENT, no such file or directory '<bundle>'` | Неверный путь к пакету. | Используйте точный путь из вывода `bundle create` или `bundle sign`. |
| `Failed to verify bundle: error:0909006C:PEM routines:get_name:no start line` | Файл `--key` не в PEM-формате или это закрытый, а не открытый ключ. | Передайте соответствующий `public-*.pem` из `keys generate`. |
| `Failed to verify bundle: <other>` | Ошибка файловой системы или OpenSSL. | Прочтите сообщение: чаще всего дело в пути или правах. |
| `Bundle signature is INVALID` (код 1) | Подпись не соответствует содержимому пакета при данном открытом ключе. | Подпишите пакет **соответствующим** закрытым ключом или проверьте, не изменился ли ZIP после подписи. |

## Как выполняется проверка

1. Прочитать `<bundlePath>` в память как байты.
2. Прочитать `<bundlePath>.sig`, разобрать JSON и извлечь подпись RSA-SHA256 в base64.
3. Прочитать открытый PEM-ключ из `--key`.
4. Выполнить `crypto.createVerify('RSA-SHA256')` для байтов пакета и вызвать `.verify(publicKey, signature, 'base64')`.
5. Вывести результат и завершиться с кодом `0` при успехе или `1` при неудаче.

SDK на устройстве делает те же проверки с пакетом в файловой системе устройства и открытым ключом, встроенным в приложение. Если `bundle verify` завершился с кодом `0` и тот же открытый ключ поставлен в приложение, SDK примет пакет.

## Примечания и ограничения

- **Открытый ключ должен соответствовать закрытому ключу подписи.** Несовпадение пары — самая частая причина `INVALID`. Сравните временные метки имён `private-X.pem` и `public-X.pem`.
- **Нет потоковой проверки частями.** Весь пакет считывается в память. Для пакета свыше 100 МБ это обычно допустимо на машине сборки.
- **Нет отдельных подписей фрагментов.** Подпись покрывает весь ZIP. Если нужна проверка больших пакетов по частям, создайте запрос на эту функцию.

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
