---
sidebar_position: 1
title: Безопасность — обзор
description: Средства безопасности native-update — getSecurityInfo, SecurityConfig, закрепление TLS-ключей, подпись пакетов и коды UpdateErrorCode.
keywords: [безопасность native-update, getSecurityInfo, SecurityConfig, закрепление сертификата, OTA]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Безопасность — обзор

**API безопасности `native-update` показывает активные настройки через `getSecurityInfo()`, позволяет закрепить ключи TLS-сервера через `CertificatePinning` и предоставляет типизированные коды `UpdateErrorCode`.** Подпись и контрольная сумма пакетов задаются в [`LiveUpdateConfig`](../live-update/config.md): они относятся к жизненному циклу пакета.

Подробнее: [коды ошибок](./error-codes.md) и [закрепление сертификата](./certificate-pinning.md).

## Три уровня защиты

| Уровень | От чего защищает | Настройка |
|---|---|---|
| **Передача** — HTTPS и закрепление TLS-ключей | Перехват трафика, подмена DNS, враждебная сеть Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Целостность пакета** — хеш | Повреждение, неполная загрузка, изменение файла | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Подлинность пакета** — подпись | Пакет, подписанный не вашим ключом | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) и `publicKey` |

Контрольная сумма подтверждает, что скачанные байты соответствуют заявленным сервером. Подпись подтверждает владение закрытым ключом; она не доказывает безопасность самого кода.

## Результат `getSecurityInfo()`

```typescript
getSecurityInfo(): Promise<SecurityInfo>

interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

Недорогой вызов возвращает активные настройки — для диагностики, наблюдения или проверки в тесте.

| Поле | Тип | Значение |
|---|---|---|
| `enforceHttps` | `boolean` | `true`, если HTTP-адреса отклоняются. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Настройки закрепления; `enabled: false`, если выключено. |
| `validateInputs` | `boolean` | Проверка данных с JavaScript-стороны; всегда `true` начиная с v2. |
| `secureStorage` | `boolean` | Защищённое хранение конфигурации средствами ОС; всегда `true` начиная с v2, только для чтения. |

## `SecurityConfig`

Передаётся через верхнеуровневое поле `security` в `PluginInitConfig`.

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean; // устарело: с v2 всегда true
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

Тип `boolean`, по умолчанию `true`. URL сервера, пакета и патча должны использовать HTTPS. Значение `false` отклоняется; для разработки используйте доверенный локальный TLS-сервер или туннель.

### `certificatePinning`

Тип [`CertificatePinning`](./certificate-pinning.md), по умолчанию `{ enabled: false, pins: [] }`. При `enabled: true` нативный SDK сравнивает SPKI-хеши открытых ключей проверенной TLS-цепочки в формате `sha256/<base64>` с `pins`. Получение и смена ключей описаны [отдельно](./certificate-pinning.md).

### `validateInputs`

Тип `boolean`, по умолчанию `true`. Начиная с v2 всегда включено; `false` игнорируется. На границе JavaScript и нативного кода проверяются URL, пределы размера, обход путей внутри архива и формат JSON.

### `secureStorage` *(устарело)*

Тип `boolean`, всегда `true` с v2; `false` игнорируется. На Android используется `EncryptedSharedPreferences` с Android Keystore, на iOS — Keychain, а на вебе чувствительные поля хранятся только во время работы и не записываются в localStorage.

### `logSecurityEvents`

Тип `boolean`, по умолчанию `false`. При включении SDK структурированно записывает отклонённые URL, ошибки подписи, закрепления ключа и проверки входных данных. Подключите существующий журнал через `enableLogging` в `PluginInitConfig`.

## Рекомендуемая рабочая настройка

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: {
    enabled: true,
    pins: [
      { hostname: 'updates.yourdomain.com', sha256: [import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT, import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP] },
    ],
  },
  validateInputs: true,
  logSecurityEvents: true,
};
```

В `LiveUpdateConfig` также задайте `requireSignature: true`, `checksumAlgorithm: ChecksumAlgorithm.SHA256`, `publicKey` и разрешённые `allowedHosts`.

## Угрозы и защиты

| Угроза | Защита |
|---|---|
| Перехват загрузки | `enforceHttps` и закрепление TLS-ключей. |
| Поддельный сертификат от скомпрометированного центра | Закрепление ключа. |
| Злоумышленный пакет с сервера | Проверка подписи при `requireSignature: true`. |
| Повреждение или неполная загрузка | Проверка хеша. |
| Обход пути в ZIP | Очистка путей архива; ошибка `PATH_TRAVERSAL`. |
| Превышен допустимый размер | `maxBundleSize`; ошибка `SIZE_LIMIT_EXCEEDED`. |
| HTTP-адрес в конфигурации | `INSECURE_URL`. |
| Скомпрометирован ключ подписи | Новый ключ и новая версия бинарного приложения. |
| Повторная доставка уязвимого старого пакета | Сервер запрещает понижение версии; веб-менеджер сравнивает активную и наибольшую ранее применённую версию канала. Параметра `LiveUpdateConfig.allowDowngrade` нет. |

## Частые вопросы

### Можно временно отключить подпись ради срочного исправления?

Нет. Исправьте процесс подписи в CI. Отключение проверки на устройствах лишает её смысла именно в момент, когда она может понадобиться.

### Как сменить ключ без нарушения обновлений старых приложений?

Текущая конфигурация принимает один открытый ключ OTA-подписи. Выпустите новый бинарный файл с новым ключом; для старых бинарных версий продолжайте подписывать пакеты прежним ключом до их перехода. Подробности — в [руководстве по смене ключей](/how-to/rotate-signing-keys).

### Сломает ли обновление сертификата закрепление?

Только если в проверенной цепочке не останется ключа, совпадающего с закреплённым SPKI-хешем. Новый конечный сертификат может сохранить тот же ключ; закреплённый промежуточный ключ может пережить его обновление. Храните запасной хеш в бинарном файле и планируйте смену заранее.

### Что при сильно неправильных часах устройства?

Проверка хеша и подписи не зависит от времени, но проверка срока TLS-сертификата зависит. Пользователю потребуется исправить часы.

### Шифруются ли пакеты на устройстве?

Архивы лежат в изолированном каталоге приложения, который современные iOS и Android обычно шифруют на уровне ОС. SDK не добавляет отдельное шифрование поверх этого.

### Куда отправляются события `logSecurityEvents`?

В настроенный журнал при `enableLogging`. SDK сам не отправляет их сторонней службе; подключение к вашему мониторингу остаётся за вами.

---

<div className="nu-author-card">
Справочник команды Native Update. Источник типов — <code>src/definitions.ts</code> репозитория плагина. Нашли расхождение? <a href="https://nativeupdate.aoneahsan.com/contact">Сообщите нам</a>.
</div>
