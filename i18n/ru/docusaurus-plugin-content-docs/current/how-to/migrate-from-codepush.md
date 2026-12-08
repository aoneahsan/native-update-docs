---
sidebar_position: 4
title: "Переход с CodePush"
description: "Практическое руководство по переходу с Microsoft CodePush (App Center) на native-update: соответствие понятий, параллельная работа при переносе и частые ошибки."
keywords: [переход с codepush, native-update и codepush, замена app center, альтернатива codepush capacitor, миграция react-native-code-push]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Как перейти с CodePush

Microsoft закрыла App Center 31 марта 2025 года. Если вы использовали CodePush в рабочем приложении, его уже пришлось заменить. Здесь описан переход на `native-update`: в основном это замена вызовов API и подключение другого сервера, но перед началом важно понять отличие в подписи пакетов.

## Когда подходит руководство

У вас приложение Capacitor или Cordova с `cordova-plugin-code-push` либо обёрткой Capacitor, и вы хотите сохранить OTA-обновления с минимальным перерывом. Для `react-native-code-push` нужна другая миграция из-за отличия формата пакетов, хотя сопоставление понятий ниже тоже полезно.

Если CodePush использовался прежде всего для аналитики или отдельных развёртываний staging, сначала подробнее изучите разделы про сервер и каналы: в `native-update` есть соответствующие функции, но перенос затрагивает больше настроек.

## Соответствие понятий

| CodePush | `native-update` |
|---|---|
| Deployment (`Staging` / `Production`) | Канал (`staging` / `production`). |
| Ключ развёртывания | Ключ API: по умолчанию один на приложение для всех каналов. |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`, затем `downloadUpdate()` и `set({ ...bundle, applyOn: 'next-start' })` или `applyUpdate()`. Нативный `sync()` только проверяет. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `codePush.allowRestart()` / `disallowRestart()` | Прямого аналога пока нет; см. [Жизненный цикл SDK](/reference/sdk/core/lifecycle). |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| Обязательные обновления | Поле пакета `mandatory` в панели или API загрузки. |
| Процент охвата | Поле `Rollout %` каждой сборки. |
| Остановка неудачного релиза | Установить `Rollout %` в `0` или выключить `Is Active`, чтобы прекратить новые скачивания; см. [Откат неудачного пакета](./roll-back-bundle.md). |
| Разностные пакеты | Патчи: передаются изменённые данные, а при невозможности применения скачивается полный пакет. |
| Подпись (в CodePush необязательна) | В `native-update` обязательна; см. шаг 3. |

## Шаг 1. Подготовьте сервер

Выберите вариант из [обзора серверов](/backend/overview):

- Облачная служба [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) ближе всего к CodePush как службе: собственный сервер не нужен, доступны бесплатный и платные тарифы.
- Собственный сервер по [контракту API](/backend/api-contract), если важен полный контроль над данными.
- Пример Express в `example-apps/node-express/`, если нужен минимальный контракт для тестовой среды.

Зарегистрируйтесь или разверните сервер, создайте приложение в панели и скопируйте выданный сервером UUID `app_id` и показанный при создании ключ API. UUID отличается от нативного идентификатора пакета в `capacitor.config.ts`.

## Шаг 2. Установите `native-update` рядом с CodePush

```bash
yarn add native-update
npx cap sync
```

Пока оставьте `cordova-plugin-code-push` или прежнюю обёртку. Удалите её на шаге 6. При тестировании обе системы могут быть установлены одновременно: они не делят состояние.

## Шаг 3. Создайте ключи подписи

В CodePush подпись была необязательной. `native-update` требует подпись: с пакетом поставляется `.sig`, а SDK отвергает неподписанный или неправильно подписанный пакет. Создайте пару:

```bash
npx native-update keys generate --type rsa --size 4096
```

Храните `keys/private-*.pem` в менеджере секретов CI. Содержимое `keys/public-*.pem` поместите в `native-update.config.js`. Добавьте `keys/private-*.pem` в `.gitignore`.

Для команды, которой требуется подписание кода по нормативным или корпоративным правилам, обязательная подпись полезна, но добавляет шаг в сборочный процесс.

## Шаг 4. Замените вызовы

Два метода, встречающиеся в обычной интеграции CodePush:

```ts
// BEFORE — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// AFTER — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Жизненный цикл изменился: нативная проверка не скачивает и не устанавливает пакет в том же вызове. Проверьте каждое старое место вызова CodePush и выберите момент скачивания и применения. Форматы возвращаемых объектов тоже различаются; см. [Типы Live Update](/reference/sdk/live-update/types).

### Соответствие параметров `sync`

| Параметр CodePush | Действие в `native-update` |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | После скачивания вызвать `applyUpdate(bundle.bundleId)`; приложение перезагрузится. |
| `installMode: InstallMode.ON_NEXT_RESTART` | После скачивания вызвать `set({ ...bundle, applyOn: 'next-start' })`. |
| `installMode: InstallMode.ON_NEXT_RESUME` | Автоматического аналога в нативном `sync()` нет; обработайте возврат приложения и примените пакет тогда. |
| `mandatoryInstallMode` | Поле `mandatory: true` у пакета при загрузке. |
| `updateDialog` | Встроенного диалога нет; создайте свой интерфейс React, Vue и т. п. с `checkForUpdate()` и скачиванием после подтверждения. |

## Шаг 5. Соберите, подпишите и загрузите первый пакет

В CodePush одна команда `code-push release ...` собирала и загружала пакет. В `native-update` шаги разделены ради подписи:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
# Upload via dashboard, or POST to /api/v1/bundles/upload — see API Contract.
```

Для CI см. [Интеграция с CI/CD](./ci-cd-github-actions.md): пример автоматизирует сборку, подпись и загрузку.

## Шаг 6. Проверьте совместную работу, затем удалите CodePush

Безопасный порядок перехода:

1. Выпустите бинарный файл с обоими плагинами. CodePush пока остаётся активным OTA-путём, а `native-update` не проверяет и не скачивает обновления.
2. Внутреннюю группу разработки или staging переведите на `native-update`; CodePush для неё приостановите.
3. Примерно неделю сравнивайте сбои запуска, успешные установки и откаты с прежними показателями CodePush.
4. Если всё работает, выпустите приложение с `checkForUpdate()`, `downloadUpdate()` и явным `set({ ...bundle, applyOn: 'next-start' })` или `applyUpdate()`. Уберите вызовы CodePush; старый плагин пока установлен, но неактивен.
5. Примерно через две недели, когда обновятся более медленные пользователи, выпустите версию без плагина CodePush.

Параллельная установка сама по себе не создаёт конфликта: плагины хранят пакеты в разных местах файловой системы. На время перехода они занимают дополнительное место; после удаления старого плагина его файлы можно освободить.

## Частые сложности

**Ключи развёртывания App Center не переносятся напрямую.** CodePush выдавал отдельный ключ для `Staging` и `Production`. В `native-update` по умолчанию один ключ на приложение для всех каналов. Если нужны ключи по каналам, сообщите об этом: схема позволяет, но интерфейс панели пока не готов.

**Два метода `sync()` выполняют разную работу.** CodePush мог скачать и применить пакет одним вызовом. На Android и iOS `native-update.sync()` только проверяет. Используйте `checkForUpdate()`, затем `downloadUpdate()` и `set({ ...bundle, applyOn: 'next-start' })` либо `applyUpdate()` для немедленной перезагрузки. Проверьте все старые вызовы при переходе.

**У разностной доставки есть запасной полный пакет.** Если сервер хранит текущую версию устройства и предлагает подходящий патч `NUDELTA/1`, Native Update скачивает и проверяет патч, затем проверяет восстановленный пакет. Иначе скачивается полный ZIP. Экономия зависит от разницы между версиями.

**Обязательное обновление требует сценария приложения.** CodePush мог принудительно установить пакет через `sync({mandatoryInstallMode: IMMEDIATE})`. Native Update возвращает флаг `mandatory` в результате проверки. Приложение решает, когда скачать и применить пакет и как объяснить перезапуск. Нативного однократного аналога `sync()` нет.

**У CodePush нет веб-SDK, а у `native-update` есть веб-реализация.** Если PWA-ветка приложения Capacitor не использовала CodePush, веб-цель `native-update` предоставляет API для уведомления об обновлении service worker; см. [Руководство по веб-платформе](/platforms/web).

## Проверка

После четвёртого шага параллельного этапа:

```bash
adb logcat | grep -E "native-update|CodePush"
# You should see native-update logs and (during phase 1) CodePush logs.
# By phase 4, only native-update logs.
```

На странице сборки в панели должны расти показатели скачиваний и установок тестовой группы. Если CodePush тоже предлагает ей обновление, пакеты конкурируют, но применяет пакет только активный кодовый путь приложения.

## См. также

- [Первое OTA-обновление](/tutorials/first-ota-update) — полный процесс для приложения.
- [Методы Live Update](/reference/sdk/live-update/methods) — список для сопоставления остальных вызовов CodePush.

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
