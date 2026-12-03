---
sidebar_position: 1
title: Первое OTA-обновление
description: Опубликуйте подписанный веб-пакет в тестовом канале, затем проверьте, скачайте, примените и подтвердите его на устройстве с Capacitor 9.
keywords: [руководство native-update, OTA Capacitor 9, первое обновление]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Первое OTA-обновление

В этом руководстве вы доставите одно изменение веб-слоя в тестовую сборку. Понадобятся работающее приложение Capacitor 9, тестовое устройство Android или iOS и аккаунт в [размещённом сервисе Native Update](https://nativeupdate.aoneahsan.com). Сервер обновлений должен использовать HTTPS. Первый выпуск оставьте в тестовом канале, чтобы проверить весь путь до доставки пользователям.

## 1. Подготовьте приложение и ключ подписи

Установите плагин и синхронизируйте нативный проект:

```bash
yarn add native-update
npx cap sync
```

Создайте пару RSA-ключей вне репозитория. Закрытый ключ подписывает пакеты; приложение получает только открытый:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

В панели размещённого сервиса создайте приложение и скопируйте выданный сервером UUID `app_id` и **API-ключ приложения** для проверок с устройства. Нативный идентификатор пакета в `capacitor.config.ts` отличается от UUID. Отдельно создайте **токен управления** для CLI и передайте его как `NATIVE_UPDATE_TOKEN` через оболочку или хранилище секретов. Не публикуйте токены в примерах и не помещайте закрытый ключ в Git.

## 2. Инициализируйте плагин при запуске

Передайте плоские поля `PluginInitConfig`. URL размещённого сервера заканчивается на `/api`; SDK сам добавит `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Передайте содержимое PEM-файла через `VITE_NATIVE_UPDATE_PUBLIC_KEY` при сборке. API-ключ приложения привязан к нему; ограничьте ключ разрешёнными веб-источниками или идентификаторами приложения в панели. См. [ограничение API-ключа](/how-to/restrict-api-keys).

После успешного отображения интерфейса вызовите `notifyAppReady()`. Новый пакет должен подтвердить исправный запуск; повторные холодные запуски без подтверждения могут вызвать откат.

## 3. Соберите, подпишите, проверьте и опубликуйте

Из проекта приложения выполните:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Токен управления разрешает `deploy`; API-ключ приложения разрешает проверки устройств. Локальная проверка подписи подтверждает соответствие ключей архиву, но всё равно нужна проверка на устройстве.

## 4. Проверьте сценарий на устройстве

Установите тестовый бинарный файл с каналом `test`. В подходящий для перезагрузки момент явно выполните:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

После первого успешного отображения нового пакета вызовите `NativeUpdate.notifyAppReady()`. Проверьте видимую версию в приложении и запись установки в панели. На Android смотрите `adb logcat`, на iOS — журнал устройства в Xcode. Нативный `sync()` только проверяет наличие обновления и не заменяет скачивание и применение.

Если сервер не предлагает пакет, проверьте ID приложения, канал, ограничения API-ключа, минимальную нативную версию и то, что версия пакета выше установленной. При ошибке подписи сверяйте открытый ключ бинарного файла с закрытым ключом команды `bundle sign`. До устранения расхождения держите тестовый канал отдельно от рабочего.

## Дальше

[Быстрый старт](/getting-started/quick-start) — события и момент применения; [проверка пакетов](/how-to/test-bundles-locally) — отрицательные сценарии и откат; [методы Live Update](/reference/sdk/live-update/methods) — сигнатуры.

## Сопровождение

Руководство поддерживает [команда Native Update](/about).
