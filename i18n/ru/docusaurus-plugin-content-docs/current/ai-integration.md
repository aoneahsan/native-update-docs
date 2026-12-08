---
title: Интеграция с ИИ-агентами
description: Краткий справочник для ИИ-агентов разработки, интегрирующих native-update.
sidebar_position: 9
mdx:
  format: md
---

Краткий справочник для ИИ-агентов разработки (Claude Code, Cursor, Copilot и других), подключающих native-update к приложению Capacitor.

## Установка

```bash
yarn add native-update
```

## Основные возможности

Native Update объединяет четыре направления:

1. **Live Update (OTA)** — доставка обновлений JS/HTML/CSS без проверки в магазине приложений.
2. **App Update** — управление обновлением нативного приложения через Google Play или App Store.
3. **App Review** — запрос оценки внутри приложения.
4. **Background Update** — плановые нативные проверки наличия обновлений и необязательные уведомления.

## Быстрый старт

### Начальная настройка

```typescript
import { NativeUpdate } from 'native-update';

// Вложенный UpdateConfig: отдельный раздел для каждой возможности.
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID из панели, не нативный ID пакета
    // serverUrl — базовый адрес сервера; плагин добавит /v1/updates/check.
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    // Передаётся как X-API-Key. Ключ создаётся в панели приложения.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
    autoUpdate: false, // нативный sync() только проверяет доступность
  },
});
```

### Обновления Live Update (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Подтвердите исправную работу текущего пакета после отображения приложения.
await NativeUpdate.notifyAppReady();

// Нативный sync() только проверяет. Загрузку и применение вызывайте явно.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Загрузчик использует совместимый патч NUDELTA/1 при наличии
  // и проверенный полный пакет как запасной вариант.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### Обновление через магазин

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

На Android зарегистрируйте обработчик `appUpdateReady` до начала загрузки. Когда обновление будет готово, предложите перезапустить приложение и вызовите `completeFlexibleUpdate()` только после согласия пользователя. На iOS откройте страницу приложения в App Store.

### Запрос оценки

```typescript
import { NativeUpdate } from 'native-update';

const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed не означает, что оценка действительно отправлена: решает платформа.
}
```

## Справочник API

### Методы Live Update

| Метод | Назначение | Результат |
|---|---|---|
| `sync(options?)` | Проверка обновлений на Android и iOS; загрузка и применение вызываются отдельно. | `Promise<SyncResult>` |
| `download(options)` | Загрузка заданной версии. | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | Выбор пакета: `'now'` (по умолчанию) переключает сразу, `'next-start'` (с 4.4.5) подготавливает к следующему холодному запуску. | `Promise<void>` |
| `reload()` | Перезагрузка приложения с текущим пакетом. | `Promise<void>` |
| `reset()` | Возврат к исходному пакету. | `Promise<void>` |
| `current()` | Сведения о текущем пакете. | `Promise<BundleInfo>` |
| `list()` | Список скачанных пакетов. | `Promise<BundleInfo[]>` |
| `delete(options)` | Удаление пакетов. | `Promise<void>` |
| `notifyAppReady()` | Подтверждение исправной работы пакета. | `Promise<void>` |
| `getLatest()` | Проверка новейшей версии. | `Promise<LatestVersion>` |
| `setChannel(channel)` | Смена канала. | `Promise<void>` |
| `setUpdateUrl(url)` | Устаревшая пустая операция; используйте `reset()` и повторную инициализацию. | `Promise<void>` |

### Методы App Update

| Метод | Назначение | Результат |
|---|---|---|
| `getAppUpdateInfo()` | Сведения об обновлении в магазине. | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | Немедленное обновление. | `Promise<void>` |
| `startFlexibleUpdate()` | Фоновая загрузка через Play. | `Promise<void>` |
| `completeFlexibleUpdate()` | Установка скачанного обновления. | `Promise<void>` |
| `openAppStore(options?)` | Открытие страницы магазина. | `Promise<void>` |

### Методы App Review

| Метод | Назначение | Результат |
|---|---|---|
| `requestReview()` | Запрос оценки в приложении. | `Promise<ReviewResult>` |
| `canRequestReview()` | Проверка допустимости запроса оценки. | `Promise<CanRequestReviewResult>` |

## Настройки

`configure()` принимает вложенный `UpdateConfig` с необязательным разделом для каждой возможности: `liveUpdate`, `appUpdate`, `appReview`, `backgroundUpdate`, `security`. Плоский `PluginInitConfig` передаётся в `initialize()`; полный перечень полей приведён в `src/definitions.ts` и [руководстве по конфигурации](https://nativeupdate-docs.aoneahsan.com/reference/sdk/core/config/).

| Поле `LiveUpdateConfig` | Назначение |
|---|---|
| `appId` | Обязательный идентификатор приложения. |
| `serverUrl` | Базовый URL сервера; проверка идёт на `{serverUrl}/v1/updates/check`. В производственной среде нужен HTTPS. |
| `apiKey` | API-ключ приложения в `X-API-Key`, доступен в панели. |
| `channel` | Канал; по умолчанию `production`. |
| `autoUpdate` | Совместимое поле; нативный `sync()` только проверяет. |
| `updateStrategy` | `'immediate'`, `'background'` или `'manual'`; нативное применение выбирает само приложение. |
| `publicKey`, `requireSignature` | Открытый RSA-ключ и отказ от неподписанного пакета (`requireSignature` по умолчанию `true`). |
| `allowUnsignedDevelopmentUpdates` | Явное разрешение неподписанного пакета только для отладки. |
| `enableDeltaUpdates` | Проверенные патчи `NUDELTA/1`, если доступны. |
| `maxBundleSize` | Максимальная сжатая загрузка; по умолчанию 100 МиБ. |
| `maxUncompressedBundleSize` | Нативный предел распаковки; по умолчанию 500 МиБ. |
| `checksumAlgorithm` | `'SHA-256'` или `'SHA-512'`; по умолчанию `'SHA-256'`. |
| `checkInterval` | Поле совместимости в миллисекундах; само по себе не планирует нативные проверки. |

## События

Типы данных событий смотрите в `src/definitions.ts`.

| Событие | Когда возникает |
|---|---|
| `downloadProgress` | Ход загрузки OTA-пакета: `percent`, `bytesDownloaded`, `totalBytes`, `bundleId`. |
| `updateStateChanged` | Смена состояния пакета: ожидание, загрузка, готовность, активация или сбой. |
| `backgroundUpdateProgress` | Изменение этапа фоновой проверки. |
| `backgroundUpdateNotification` | Показ или нажатие фонового уведомления. |
| `appUpdateStateChanged`, `appUpdateProgress` | Состояние и ход обновления через магазин. |
| `appUpdateAvailable`, `appUpdateReady`, `appUpdateFailed` | Этапы жизненного цикла обновления через магазин. |
| `appUpdateNotificationClicked`, `appUpdateInstallClicked` | Действия с уведомлением об обновлении. |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});
const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});
// Позже вызовите progressListener.remove() или NativeUpdate.removeAllListeners().
```

## Каналы обновлений

| Канал | Обычное применение |
|---|---|
| `development` | Внутренние сборки и тестовые пакеты. |
| `staging` | Проверка перед выпуском. |
| `production` | Действующие пользователи. |

Имя канала не задаёт автоматический интервал проверки или правило установки. Нативное приложение само решает, когда вызвать `checkForUpdate()`, `downloadUpdate()` и `applyUpdate()`.

## Требования к серверу

Самый простой путь — [хостируемый Native Update](https://nativeupdate.aoneahsan.com): зарегистрируйте приложение в бесплатной панели, загрузите пакеты и получите `serverUrl` и API-ключ. Собственный сервер должен реализовать [контракт](https://nativeupdate-docs.aoneahsan.com/backend/overview/).

### `GET {serverUrl}/v1/updates/check?channel={channel}`

Плагин передаёт `X-API-Key`, `X-Device-ID`, `X-Current-Version`, `X-Platform` и при наличии `X-App-Version`. Нативные сборки также отправляют `X-Android-Package`, `X-Android-Cert-Sha256`/`-Sha1` или `X-Ios-Bundle-Id`. При отсутствии обновления ответ — `200` с `available: false`. При наличии он содержит `available: true`, `version`, `bundleId`, абсолютный HTTPS-`downloadUrl` на ZIP, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory`, `releaseNotes` и при наличии метаданные патча `delta` формата `NUDELTA/1` (`fromVersion`, `patchUrl`, `patchSize`, `patchChecksum`, `targetChecksum`).

## Ограничение API-ключа по клиентам

Ключ `nu_app_…` предназначен для включения **в приложение**; отдельный прокси только ради его сокрытия не требуется. В панели **Apps → API Keys → Restrictions** привяжите его к допустимым клиентам:

- **Веб:** точные источники вида `https://app.example.com` или маска `https://*.example.com`. Браузер отправляет `Origin`, но небраузерный клиент может подделать этот заголовок. CORS на `/v1/*` допускает браузерные запросы; ограничение ключа сдерживает обычное использование в браузере, но не доказывает личность клиента.
- **Android:** имя пакета и SHA-256/SHA-1 сертификата подписи. Добавьте сертификат загрузки и сертификат Play App Signing.
- **iOS:** bundle ID приложения.

Ключ без ограничений работает откуда угодно. Для неподходящего клиента ограниченный ключ возвращает `403 API_KEY_RESTRICTED`, не раскрывая список разрешений. Нативная проверка добавляет идентификационные заголовки сама; при собственном HTTP-запросе получите их через `NativeUpdate.getAppIdentity()`.

Ограничения Android/iOS требуют сборки с **native-update 3.2.0 или новее**; прежние сборки не передают заголовки и будут заблокированы. Веб-ограничения работают с любой версией. Нативные заголовки предоставляются самим клиентом: они препятствуют случайному повторному использованию ключа и злоупотреблению квотой, но могут быть воспроизведены злоумышленником. В браузере `Origin` контролирует браузер; вне его заголовок можно подделать.

## Инструменты CLI

```bash
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key
npx native-update keys generate --type rsa --size 4096
```

Созданный пакет загрузите через панель, публичный API управления или команду `deploy`.

## Публичный API управления (токены доступа)

Через HTTP доступны создание и настройка приложений, API-ключи, ключ подписи, резервная копия хранилища ключей, загрузка и публикация пакета, продвижение и охват. Эти операции можно выполнять из CI или скрипта.

**Есть два несовместимых типа токенов:**

| Токен | Префикс | Где используется | Где хранить |
|---|---|---|---|
| API-ключ приложения | `nu_app_…` | Плагин внутри приложения, маршруты устройств. | В приложении с ограничениями клиентов. |
| Токен доступа | `nu_pat_…` | Разработчик, CI или агент, `/api/public/v1/*`. | Только секрет сервера или CI, никогда браузер и репозиторий. |

Токен доступа связан с пользователем и не ограничен источником. Владелец токена может управлять приложениями в его области, поэтому защищайте его как пароль. Создайте токен в панели **Access Tokens → New token**; выберите конкретные приложения или **All apps** для всех нынешних и будущих. Права удаления пакетов, приложений и ключей выдавайте только при необходимости. Секрет можно снова скопировать в панели. Через API токены доступа нельзя создать, сменить или удалить; утекший токен не может выпустить ещё один или расширить себе доступ.

### Авторизация

Передавайте `Authorization: Bearer nu_pat_…` к базовому URL `https://nativeupdatebe.aoneahsan.com/api/public/v1`. Заголовок `X-Access-Token: nu_pat_…` также поддерживается, если `Authorization` занят транспортом. Сначала вызовите `GET /token`: он покажет `all_apps` и список доступных приложений без догадок об ID.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

### Маршруты

`{app}` принимает числовой ID или строковый `app_id`. Поля и примеры приведены в [справочнике маршрутов](/public-api/endpoints), а машиночитаемая спецификация OpenAPI 3.1 — по <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json>.

| Метод | Путь | Действие |
|---|---|---|
| GET | `/token` | Сведения о токене, `all_apps`, доступные приложения. |
| GET, POST | `/apps` | Список и создание приложений. |
| GET, PATCH, DELETE | `/apps/{app}` | Просмотр, изменение, удаление с `apps.delete`. |
| GET, POST | `/apps/{app}/api-keys` | Список и создание ключей (до трёх активных). |
| GET, DELETE | `/apps/{app}/api-keys/{key}` | Просмотр и удаление с `keys.delete`. |
| POST | `/apps/{app}/api-keys/{key}/rotate`, `/reveal` | Смена или просмотр секрета. |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Ограничения веба, Android и iOS; пустое тело снимает их. |
| POST | `/apps/{app}/api-keys/{key}/revoke`, `/deprecate` | Немедленный отзыв или пометка к выводу. |
| GET, POST | `/apps/{app}/signing-key` | Открытый ключ и отпечаток либо создание. |
| POST | `/apps/{app}/signing-key/rotate` | Смена ключа подписи. |
| GET, POST, DELETE | `/apps/{app}/keystore` | Сведения, загрузка/замена ZIP до 10 МБ и удаление. |
| GET | `/apps/{app}/keystore/download` | Приватное скачивание ZIP. |
| GET, POST | `/apps/{app}/builds` | Список с фильтрами; асинхронная загрузка, ответ 202. |
| GET, PATCH, DELETE | `/apps/{app}/builds/{build}` | Просмотр, изменение, удаление с `builds.delete`. |
| POST | `/apps/{app}/builds/{build}/promote` | Продвижение в другой канал. |
| PATCH | `/apps/{app}/builds/{build}/rollout` | Процент охвата (0 останавливает новую выдачу), приостановка/возобновление. |
| GET | `/jobs/{jobId}` | Состояние задания. |

Страницы публичного API, интеграции с ИИ и истории изменений доступны также как Markdown без frontmatter по `/raw/<name>.md`; индекс: <https://nativeupdate-docs.aoneahsan.com/raw/manifest.json>.

### Загрузка: сначала 202, затем публикация

Подпись и сохранение пакета занимают время, поэтому загрузка всегда ставится в очередь. Ответ **202 означает «принято», а не «уже доступно»**. Получите `job_id` и `status_url`, затем читайте задание, пока оно не дойдёт до `completed` или `failed`. Пока статус пакета `processing`, устройства его не видят. При `failed` прочитайте `error`: выпуск не появляется, владелец получает письмо. Ответ задания содержит блок `live` — канал Supabase Realtime Broadcast: подключитесь к `realtime:<topic>` с публикуемым ключом `key`, прочитайте задание один раз после подключения и снова при каждом `signal`, у которого `kind` равно `jobs`. Сообщение — только сигнал перечитать; ответ даёт само чтение задания. `live` равно `null` для токена другого аккаунта или сервера без сигналов: тогда читайте с растущими интервалами (2 с, 4 с … 30 с). Обычно обработка занимает меньше минуты, а `npx native-update jobs status <id> --wait` делает всё это за вас.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" \
  -F "channel=production" -F "release_notes=Bug fixes" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds

curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

### Эквивалентные команды CLI

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
npx native-update token info
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show 550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys list 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create 550e8400-e29b-41d4-a716-446655440000 --name production
npx native-update apps keys show 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps signing show 550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload 550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete 550e8400-e29b-41d4-a716-446655440000
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait
```

Храните токен в `NATIVE_UPDATE_TOKEN`; параметр `--token` может попасть в журналы CI и историю команд. `deploy --wait` ждёт публикации и завершает CI с ошибкой при неуспешном выпуске.

### Ошибки

Все ошибки имеют оболочку `{"error":{"code":"APP_NOT_FOUND","message":"…","details":{}}}`.

| Статус | Код | Значение |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | Токен отсутствует, неверен, неизвестен, отозван или просрочен. |
| 403 | `TOKEN_PERMISSION_DENIED` | Не хватает отдельного права удаления (`builds.delete`, `apps.delete`, `keys.delete`); см. `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Объект отсутствует **или** недоступен токену: эти случаи намеренно неразличимы. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Конфликт или невыполненное условие. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Смысловой отказ: обновите версию, освободите место или исправьте формат. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Ограничение частоты: 120 запросов/мин, 30 загрузок/час или лимит действий с ключом; см. `Retry-After`. |

Если ожидаемый ID возвращает 404, сначала проверьте список приложений токена через `GET /token`: ответ может означать ограничение области, а не удаление объекта.

## Настройка платформ

### Android

Gradle-конфигурация плагина включает Google Play App Update и Play Review. Не добавляйте старый `com.google.android.play:core`. Для фоновых проверок сверьте итоговые разрешения и настройку worker с [руководством по Android](https://nativeupdate-docs.aoneahsan.com/platforms/android/).

### iOS

Переходы в магазин и запросы отзывов используют нативные API. Для фоновых проверок добавьте `BGTaskSchedulerPermittedIdentifiers` и возможность Background fetch в приложение; см. [руководство по iOS](https://nativeupdate-docs.aoneahsan.com/platforms/ios/).

### Веб

Веб-реализация проверяет регистрацию service worker и позволяет скачать пакет. `applyUpdate()` сохраняет проверенный пакет и перезагружает текущую страницу; он не устанавливает файлы в нативный WebView и не заменяет развёрнутые файлы сайта. API Play и App Store доступны на соответствующих нативных платформах.

## Рекомендации по безопасности

1. Используйте HTTPS для URL обновлений.
2. Оставляйте проверку подписи RSA включённой (`RSA-SHA256`, PKCS#1 v1.5).
3. Проверяйте контрольные суммы пакетов.
4. До производственного выпуска проверьте сценарий отката.
5. Вызывайте `notifyAppReady()` после успешного запуска обновления, чтобы исправный пакет не откатился.

## Типовые сценарии

### Проверка при возвращении в приложение

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### Запрос отзыва после завершения задачи

```typescript
async function handleTaskComplete() {
  // После завершения пользователем обычной задачи.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## Устранение неполадок

| Проблема | Проверка |
|---|---|
| Обновление не применяется | Вызовите `notifyAppReady()` после успешного запуска нового пакета. |
| Откат при запуске | Предыдущий пакет мог вызвать сбой; изучите журнал ошибок. |
| Загрузка не удалась | Проверьте сеть и формат ответа сервера. |
| Подпись неверна | Сверьте пару ключей и заново подпишите пакет. |

## Ссылки

- [Полная документация](https://nativeupdate-docs.aoneahsan.com/)
- [Справочник API](https://nativeupdate-docs.aoneahsan.com/reference/sdk/live-update/methods/)
- [Пример первого OTA-обновления](https://nativeupdate-docs.aoneahsan.com/tutorials/first-ota-update/)
- [Справочник CLI](https://nativeupdate-docs.aoneahsan.com/reference/cli/overview/)
- [Руководство по безопасности](https://nativeupdate-docs.aoneahsan.com/concepts/security-model/)
