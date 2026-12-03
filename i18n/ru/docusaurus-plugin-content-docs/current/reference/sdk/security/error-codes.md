---
sidebar_position: 2
title: Безопасность — коды ошибок
description: Полный каталог UpdateErrorCode в native-update для Live Update, App Update, App Review, фоновых обновлений и безопасности с рекомендациями по устранению.
keywords: [UpdateErrorCode, коды ошибок native-update, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, ошибки обновления capacitor]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Безопасность — коды ошибок

`UpdateErrorCode` перечисляет именованные категории ошибок SDK. Одни методы возвращают объект `UpdateError` в результате, другие отклоняют промис. Ошибки нативного моста и веба не всегда имеют одинаковую структуру JavaScript: перед чтением `code` проверьте неизвестное значение.

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

Перехватывайте их как любое отклонение промиса:

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## Сетевые ошибки

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Сбой DNS, отсутствие сети, портал авторизации, ошибка TLS | Повторить с увеличением задержки. Не блокировать пользователя из-за отсутствия обновления. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Сервер обновлений ответил 5xx | Повторить; при постоянных 5xx уведомить систему наблюдения. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Превышено время ожидания | Увеличить `downloadTimeout` в `PluginInitConfig` или использовать стратегию `BACKGROUND`, чтобы долгая загрузка не блокировала интерфейс. |

---

## Ошибки скачивания

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Общий сбой скачивания: обрыв TLS, преждевременное закрытие, неверная длина | Повторить; при постоянном сбое проверить журналы соединений сервера. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Невозможно записать в область приложения: заполнен диск или нет прав | Удалить старые пакеты через `delete()` и сообщить пользователю о нехватке места. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Пакет превышает заданный или нативный предел размера | Уменьшить пакет; повышать `maxBundleSize` только после проверки его фактического размера и ограничений устройства. |

---

## Ошибки безопасности

Эти коды заслуживают внимания: они могут указывать на неверную конфигурацию или попытку подмены.

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Общая ошибка проверки без точного этапа | Изучить `error.details`. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | Вычисленная контрольная сумма не совпала с ожидаемой | Пакет изменился после подписи. Подписать и загрузить снова; проверить промежуточные кеши и прокси. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Открытый ключ не подтвердил подпись байтов подписанного пакета | Сверить открытый ключ, переданный при инициализации, с закрытым ключом команды `bundle sign`. |
| `INSECURE_URL` | `'INSECURE_URL'` | В метод скачивания передан HTTP вместо HTTPS | Использовать HTTPS; iOS App Transport Security тоже блокирует простой HTTP. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Сертификат TLS не прошёл проверку цепочки или закрепления | Обновить сертификат и отпечатки; см. [Закрепление сертификата](./certificate-pinning). |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | ZIP содержит путь за пределы установки, например `../../etc/passwd` | Считать попыткой атаки и уведомить систему наблюдения. Пакет отвергается до записи. |

---

## Ошибки установки

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Не удалось разместить скачанный пакет: гонка файловой системы или ошибка атомарного переименования | Повторить; при постоянном сбое сообщить об ошибке с `error.details`. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Не удалось вернуться к предыдущему пакету | Редко; обычно требуется переустановка через App Store или Play Store. Предложить её пользователю. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | Версия пакета не совпала с полем версии ответа сервера | Проверить сервер и процесс подписи в CI. |

---

## Ошибки разрешений

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | ОС отказала в операции, требующей разрешения | Изучить ответ метода и платформы перед повторным запросом. Для периодических проверок WorkManager разрешение на точный будильник не требуется. |

---

## Ошибки обновления через магазин

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | Вызвано завершение или немедленное обновление без доступной загрузки | Сначала проверить `getAppUpdateInfo()` и дождаться `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | Запущен второй сценарий до завершения первого | Проверить `info.installStatus` и дождаться `INSTALLED` или `FAILED`. |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | Пользователь отклонил запрос Play | Показать ненавязчивое сообщение и уважать решение до конца сеанса. |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | Метод Android вызван на iOS или вебе либо на устройстве без GMS | Проверить `Capacitor.getPlatform()` и флаги `getAppUpdateInfo()`. |

---

## Ошибки запроса оценки

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | Нет Play Services, StoreKit или `webReviewUrl` на вебе | Открыть `webReviewUrl` в браузере. |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | Платформа сообщила об исчерпании своей квоты | Не показывать ошибку; позже квота восстановится. |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | Запрос заблокирован ограничениями плагина, например `minimumDaysSinceInstall` | Не показывать ошибку; соблюдайте ограничение. |

---

## Ошибки конфигурации

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Нет обязательного поля конфигурации или значение вне диапазона | Прочитать `error.message` с названием поля. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Метод вызван до завершения `initialize()` | Дождаться `initialize()`; для защитного кода использовать `isInitialized()`. |

---

## Прочие ошибки

| Код | Значение | Когда возникает | Что делать |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | SDK не смог отнести сбой к известной категории | Считать ошибкой реализации: сохранить `error.details` и сообщить о ней. |

---

## Классы ошибок

Плагин также экспортирует классы для проверки через `instanceof`:

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

Экспортируемые классы удобны на вебе. Нативный мост может отклонить промис другим объектом JavaScript; проверяйте его структуру и сохраняйте исходную ошибку до ветвления по коду.

---

<div className="nu-author-card">
Коды ошибок сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-11</strong>. Документация команды Native Update.
</div>
