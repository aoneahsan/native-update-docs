---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Заметки о релизе Native Update 4.3.0: каждая проверка обновлений называет свой SDK и его версию, и сервер предлагает только те сборки, которые этот SDK может запустить."
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 опубликован в npm 19 ноября 2026 года. Полная история релизов находится в [журнале изменений](/changelog).

<!-- truncate -->

## [4.3.0] — 2026-11-19

Протокол обновления теперь определяет SDK клиента. Это основа для нативных Android-, Flutter- и React Native-SDK с общей лицензией и сервером (`docs/protocol/CLIENT-PROTOCOL.md`).

### Добавлено

- Каждый запрос проверки (веб, Android, iOS) передаёт `X-Client-Sdk: capacitor` и `X-Sdk-Version`. Сервер предлагает лишь совместимые с этим плагином пакеты.
- В ответ проверки добавлено `payloadType`; Capacitor получает только `web_bundle`.
- В CLI `deploy` добавлен `--payload-type <web_bundle|assets>` (по умолчанию `web_bundle`), а в загрузку API управления — соответствующее поле `payload_type` (OpenAPI 1.2.0).

### Сервер

- Пакеты имеют `payload_type`. Тип `assets` не предлагается Capacitor или React Native, а веб-пакет — нативным SDK Android, Flutter и iOS (`PAYLOAD_NOT_SUPPORTED`). Клиент без нового заголовка считается Capacitor, поэтому существующие приложения продолжают получать веб-пакеты.
- В записи устройства сохраняются имя SDK и версия.
