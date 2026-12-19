---
sidebar_position: 1
title: Безопасность — обзор
description: Средства безопасности native-update — getSecurityInfo, SecurityConfig, закрепление TLS-ключей, подпись пакетов и коды UpdateErrorCode.
keywords: [безопасность native-update, getSecurityInfo, SecurityConfig, закрепление сертификата, OTA]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Безопасность — обзор

**API безопасности `native-update` показывает активные настройки через `getSecurityInfo()`, позволяет закрепить ключи TLS-сервера через `CertificatePinning` и предоставляет типизированные коды `UpdateErrorCode`.** Подпись и контрольная сумма пакетов задаются в [`LiveUpdateConfig`](../live-update/config.md): они относятся к жизненному циклу пакета.

Подробнее: [коды ошибок](./error-codes.md) и [закрепление сертификата](./certificate-pinning.md).

## Три уровня защиты

| Уровень | От чего защищает | Настройка |
|---|---|---|
| **Передача** — HTTPS и закрепление TLS-ключей | Перехват трафика, подмена DNS, враждебная сеть Wi-Fi | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Целостность пакета** — хеш | Расхождение скачанных байтов с контрольной суммой из метаданных обновления | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Подлинность пакета** — подпись | Проверка по ключу подписи, которому доверяет приложение | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) и `publicKey` |

Контрольная сумма выявляет расхождение с метаданными, полученными от сервера; сама по себе она не доказывает, кто выбрал эти байты. Если проверка подписи включена, действительная подпись связывает пакет с закрытым ключом, который соответствует доверенному открытому ключу приложения. Если ключом подписи управляет сервер, он тоже входит в эту границу доверия.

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

Вызов показывает настройки безопасности, о которых сообщает плагин. Оценивая интеграцию, проверьте также фактические параметры инициализации и результат проверки на устройстве: сам по себе этот ответ не доказывает, что каждая загрузка была проверена.

| Поле | Тип | Значение |
|---|---|---|
| `enforceHttps` | `boolean` | `true`, если HTTP-адреса отклоняются. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Настройки закрепления; `enabled: false`, если выключено. |
| `validateInputs` | `boolean` | Сообщает о настройке проверки входных данных; сейчас по умолчанию `true`. Не гарантирует, что проверено каждое переданное значение. |
| `secureStorage` | `boolean` | Сообщает о нативной возможности защищённого хранения. На Android вспомогательный класс шифрует значения ключом AES-GCM из AndroidKeyStore и сохраняет их в закрытых настройках приложения; на iOS используется Keychain. Это не значит, что через него проходит каждое значение состояния SDK. |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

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

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

Тип [`CertificatePinning`](./certificate-pinning.md), по умолчанию `{ enabled: false, pins: [] }`. При `enabled: true` нативный SDK сравнивает SPKI-хеши открытых ключей проверенной TLS-цепочки в формате `sha256/<base64>` с `pins`. Получение и смена ключей описаны [отдельно](./certificate-pinning.md).

### `validateInputs`

Тип `boolean`, по умолчанию `true`. Нативный менеджер безопасности проверяет URL и пути, а при обработке пакета проверяются записи архива и пределы размера. Сейчас `getSecurityInfo()` возвращает для этого поля `true`; проверьте именно тот путь данных, на который полагаетесь, а не считайте этот флаг доказательством проверки каждого аргумента моста.

### `secureStorage` *(устарело)*

Тип `boolean`, всегда `true`; поле устарело с v2, значение `false` игнорируется. Отключить нативное защищённое хранение этой настройкой нельзя:

- **Android:** значения, записанные через вспомогательный класс, шифруются AES-GCM с ключом AndroidKeyStore и хранятся в закрытых `SharedPreferences`.
- **iOS:** значения, записанные через вспомогательный класс, хранятся в Keychain; несекретное состояние пакетов плагин также хранит в `UserDefaults`.
- **Веб:** настройки и хранилище самого приложения проверяйте отдельно; этот нативный флаг не описывает хранение в браузере.

### `logSecurityEvents`

Тип `boolean`, по умолчанию `false`. При включении нативные менеджеры безопасности могут выводить локальную диагностику для поддерживаемых ошибок проверки. Флаг не отправляет данные в вашу систему мониторинга и не гарантирует событие для каждого сбоя безопасности. Не допускайте попадания API-ключей и секретов пакетов в журналы.

## Рекомендуемая рабочая настройка

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

А в `LiveUpdateConfig`:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## Угрозы и защиты

| Угроза | Защита |
|---|---|
| Перехват загрузки | HTTPS; закрепление TLS-ключей — по желанию, если вы можете безопасно управлять их сменой. |
| Поддельный сертификат от скомпрометированного центра | Правильно настроенное закрепление сужает набор принимаемых TLS-ключей. |
| Скомпрометированный сервер отправляет вредоносный пакет в один из каналов | Проверка пакета, подписанного вами, может его отклонить, если ключ подписи хранится вне этого сервера; подпись, которой управляет сервер, такого разделения не даёт. |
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
