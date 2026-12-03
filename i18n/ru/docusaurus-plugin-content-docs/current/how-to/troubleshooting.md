---
sidebar_position: 7
title: "Поиск причин ошибок обновления"
description: "Диагностика частых сбоев native-update: обновление не обнаружено, скачивание не удалось, пакет отклонён, автоматический откат или несовпадение с панелью."
keywords: [ошибки native-update, ota capacitor не работает, обновление не найдено, ошибка скачивания, откат после обновления, отладка native-update]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# Как найти причину ошибки обновления

Проверяйте по порядку: чаще всего обновление не приходит из-за несовпадения канала или ID приложения.

## Обновление не обнаружено

1. **Канал должен совпадать с каналом загрузки.** Устройство проверяет один канал; сборка должна быть активна именно в нём.

   ```typescript
   await NativeUpdate.setChannel('production'); // must equal the dashboard upload channel
   const result = await NativeUpdate.sync();
   console.log(result.status); // native: 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **ID приложения и ключ API должны относиться к приложению в панели.** Чужой ключ не даст обновление или приведёт к 401.
3. **Версия нового пакета должна быть выше** версии, которую сообщает устройство. Та же или более низкая версия не предлагается.
4. **Процент охвата:** при постепенном развёртывании устройство вне выбранной группы закономерно видит `UP_TO_DATE`. Увеличьте охват в панели, чтобы включить его.
5. **Проверьте сетевой запрос:** SDK отправляет `GET {serverUrl}/v1/updates/check?channel=…` с заголовками `X-API-Key`, `X-Device-ID`, `X-Current-Version`, `X-Platform`:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   Ответ `{"available": false}` означает, что у сервера нет более нового пакета этого канала. Проверьте загрузку, а не приложение.

## Скачивание не удалось

1. **Смотрите события прогресса и состояния:**

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **Несовпадение контрольной суммы намеренно прерывает установку.** Пересоздайте и загрузите пакет, а не повторяйте скачивание того же файла.
3. **В продакшене требуется HTTPS.** URL `downloadUrl` с простым HTTP отклоняется; выдавайте пакеты через HTTPS.
4. **Нестабильная сеть:** повторяйте скачивание с задержкой, а не непрерывно проверяйте сервер:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## Установка не удалась или пакет отклонён

1. **Явно проверьте пакет** при разборе ошибок подписи или контрольной суммы:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // when signing is enforced
   });
   console.log(validation.isValid, validation.details);
   ```

2. **Подпись:** открытый ключ `liveUpdate.publicKey` должен соответствовать закрытому ключу, которым подписан пакет. При смене ключей следуйте [руководству](/how-to/rotate-signing-keys).
3. **Ограничение `minNativeVersion`:** сервер не предлагает пакет устройству с бинарным файлом старее минимально требуемого. Сначала выпустите обновление через магазин.

## Сбой после обновления и откат

1. **Вызывайте `notifyAppReady()` после каждого успешного запуска.** Иначе плагин сочтёт новый пакет неисправным и автоматически откатит:

   ```typescript
   import { NativeUpdate } from 'native-update';
   // after your app has rendered its first stable frame:
   await NativeUpdate.notifyAppReady();
   ```

2. **Ручное восстановление:** `await NativeUpdate.reset()` возвращает исходный пакет приложения; `NativeUpdate.list()` и `NativeUpdate.set(bundle)` позволяют активировать выбранный скачанный пакет.
3. Полный порядок, включая устройство и сервер: [Откат неудачного пакета](/how-to/roll-back-bundle).

## Проверки в панели управления

- **Сборка зависла в Processing:** загрузка ещё обрабатывается. Если статус не меняется, загрузите пакет снова.
- **Сборка не достигает устройства:** последовательно проверьте канал, ID приложения, активный статус и процент охвата.
- **Проблемы со входом:** панель использует Google. Очистите cookie домена панели или попробуйте приватное окно.

## Журналы отладки

При инициализации включите подробные журналы SDK в разработке:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true, // verbose logs in dev builds
});
```

Затем получите текущее состояние штатными методами:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## Примечания по платформам

- **Окно оценки iOS** ограничено правилами Apple. Проверяйте `requestReview()` на устройстве; `result.shown` или совместимое поле `displayed` подтверждает завершение запроса, но не фактический показ.
- **Обновления через Google Play на Android** (`getAppUpdateInfo()`, `performImmediateUpdate()` и др.) требуют установки через Play Store и устройства с Play Services.
- **Фоновые обновления iOS** требуют включённого Background App Refresh и разрешения фоновой работы в Xcode.

## Если проблема осталась

Соберите версию плагина, платформу и версию ОС, статус результата `sync()` и события `updateStateChanged`, затем отправьте нам через [страницу контактов](https://nativeupdate.aoneahsan.com/contact).
