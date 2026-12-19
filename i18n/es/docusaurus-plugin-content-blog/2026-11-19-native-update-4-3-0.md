---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Notas de Native Update 4.3.0: cada consulta de actualizaciones indica su SDK y su versión, y el servidor solo ofrece paquetes que ese SDK puede ejecutar."
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 se publicó en npm el 19 de noviembre de 2026. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [4.3.0] - 2026-11-19

El protocolo identifica qué SDK consulta, como base para SDK nativos Android, Flutter y React Native que comparten licencia y backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Añadido

- Cada comprobación envía `X-Client-Sdk: capacitor` y `X-Sdk-Version` en web, Android e iOS. El servidor solo ofrece paquetes que pueda ejecutar ese cliente.
- `payloadType` se añade a la respuesta; Capacitor solo recibe `web_bundle`.
- `deploy --payload-type <web_bundle|assets>` usa `web_bundle` por defecto. La API de gestión añade `payload_type` (OpenAPI 1.2.0).

### Servidor

- Las versiones llevan `payload_type`. Capacitor o React Native no reciben `assets`; Android nativo, Flutter o iOS nativo no reciben `web_bundle` (`PAYLOAD_NOT_SUPPORTED`). Un cliente antiguo sin la cabecera se trata como Capacitor y continúa recibiendo sus paquetes web. El registro del dispositivo conserva el SDK y su versión.
