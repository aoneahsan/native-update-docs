---
sidebar_position: 10
title: CLI — deploy и удалённые команды
description: Публикация OTA-пакета через терминал или CI с токеном доступа; команды deploy, apps, builds, jobs и token.
keywords: [native-update deploy, публикация OTA из CI, токен CLI, повышение сборки, поэтапная доставка]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `deploy` и удалённые команды

Эти команды обращаются к [публичному API управления](/public-api/overview) по токену доступа. В отличие от локальных `bundle create` и `bundle sign`, они требуют связи с сервером.

## Авторизация

Создайте токен в панели → **Токены доступа**, затем передайте его через переменную окружения:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

Не указывайте токен через `--token` без необходимости: аргументы могут попасть в историю оболочки, список процессов или журнал CI.

| Настройка | Переменная | Параметр | По умолчанию |
|---|---|---|---|
| Токен | `NATIVE_UPDATE_TOKEN` | `-t, --token` | Обязателен |
| Сервер | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

Меняйте `NATIVE_UPDATE_SERVER` только для собственного сервера.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

Каталог CLI упакует сам; готовый `.zip` отправит как есть.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Исправления ошибок"
```

| Параметр | По умолчанию | Назначение |
|---|---|---|
| `-a, --app <app>` | Обязателен | Числовой ID или `app_id`, например `550e8400-e29b-41d4-a716-446655440000`. |
| `-v, --version <v>` | Версия из `package.json` | Строгий SemVer; выше текущей версии канала. |
| `-c, --channel <c>` | `production` | `production`, `staging` или `development`. |
| `-n, --notes <text>` | — | Примечания к выпуску. |
| `-r, --rollout <n>` | 100 | Начальный процент доставки. |
| `--min-native <v>` | —; при `--ota-tag` версия из `android/app/build.gradle` | Минимальная версия нативного приложения. |
| `--payload-type <type>` | `web_bundle` | `web_bundle` для Capacitor/React Native; `assets` для ресурсов Android/Flutter; `dart_aot` для [патча Flutter](./bundle-flutter-patch). |
| `--runtime-keys <keys>` | Соседний `.runtime-keys` | Для `dart_aot`: хеши движков через запятую. |
| `--signature <file>` | Соседний `.sig` | Отдельная подпись от [`bundle sign`](./bundle-sign); без неё сервер подпишет сохранённым ключом приложения. |
| `-w, --wait` | Выключен | Дождаться публикации. |
| `--ota-tag <prefix>` | — | Добавить счётчик к версии; см. ниже. |
| `--native-version <v>` | `versionName` из `android/app/build.gradle` | Версия бинарного файла при `--ota-tag`. |
| `--dry-run` | Выключен | Вывести рассчитанные версию, канал и минимальную нативную версию без загрузки. |

### Метки OTA-версий

`--ota-tag nu` публикует версию из `package.json` со счётчиком: `1.16.1-nu1`, затем `1.16.1-nu2`, а при следующей версии — `1.16.2-nu1`. По `NativeUpdate.current()` можно увидеть, что пользователь запустил OTA-сборку.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000
```

Метка сортируется **ниже** своей базовой версии: `1.16.1-nu3` < `1.16.1`. Поэтому магазинный выпуск `1.16.1` заменит все его OTA-сборки. Версия OTA должна быть выше `versionName` на устройстве: для `1.16.0` пакет `1.16.0-nu1` не предлагается. Если `--version` не задан и версия `package.json` слишком мала, CLI переходит к следующему патчу (`1.3.0` → `1.3.1-nu1`); явно заданную недопустимую версию отклоняет. Минимальная нативная версия по умолчанию равна `versionName`. Для меток требуется серверный маркер `2026.11.20.3` или новее. При самостоятельной подписи используйте `ota-tag`, чтобы версии в `bundle create` и `deploy` совпали.

### В CI используйте `--wait`

Загрузка ставится в очередь. Без `--wait` команда завершается после принятия файла, даже если обработка позже завершится ошибкой. С `--wait` она ждёт задачу и возвращает `1` при сбое.

```yaml
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

Показывает сервер, права, срок действия токена и доступные приложения. Начните с этой команды при неожиданном 404.

```bash
npx native-update token info
```

## `apps list`

```bash
npx native-update apps list
```

Показывает только приложения, доступные этому токену.

## `builds`

```bash
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

Команды соответственно перечисляют сборки, переводят сборку в другой канал без копирования, меняют процент доставки, приостанавливают или возобновляют выпуск и удаляют сборку. Удаление необратимо и требует права `builds.delete` и подтверждения `--yes`.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

Проверяет состояние задачи загрузки. `--wait` ждёт завершения и возвращает `1` при ошибке — полезно, если `deploy` запускался без него.

## Коды выхода

| Код | Значение |
|---|---|
| `0` | Успех. |
| `1` | API вернул ошибку, задача не выполнена или ввод отклонён. |

CLI печатает серверные `code` и `message`. Например, `TOKEN_PERMISSION_DENIED` означает, что токену не хватает права `builds.delete`. `404 APP_NOT_FOUND` часто означает, что токен не привязан к приложению, а не то, что приложения нет. Проверьте `token info`.
