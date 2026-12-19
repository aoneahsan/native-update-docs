---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Notas de Native Update 5.1.0: la versión mínima, la más antigua que cada plataforma de su aplicación todavía acepta, con avisos, un informe de dispositivo atascado y modo de bloqueo."
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0 se publicó en npm el 14 de diciembre de 2026. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [5.1.0] - 2026-12-14

### Añadido

- La versión mínima (capa 3 del flujo de actualización): la versión más antigua que cada plataforma de una aplicación todavía acepta, definida en el servidor por aplicación y plataforma (Android, iOS, escritorio, extensión). `checkUpdateFloor({ trigger })` la lee después del primer pintado en cada arranque en frío y al volver a la aplicación, solo con conexión y nunca con un temporizador. Por debajo de la versión mínima, el plugin ejecuta la actualización inmediata de Play dentro de la aplicación (Android) y una consulta y aplicación OTA por la vía verificada habitual, espera hasta 10 minutos en la primera ejecución y después informa un `notice` con los inicios restantes. Cuando la actualización pasa a ser obligatoria, el modo `observe` mantiene el aviso y el modo `block` informa `block`, que la aplicación muestra a pantalla completa con una única acción, «Actualizar ahora». Una aplicación web siempre recibe `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` y el evento `updateFloorChanged`. `updateFloorNow()` abre la página de la aplicación en la tienda (la app de Play o App Store cuando el enlace es de ellas).
- Cuando la actualización pasa a ser obligatoria, el dispositivo envía un informe de dispositivo atascado: sus últimos 50 intentos de actualizarse con códigos de resultado y tiempos, el plugin, el sistema operativo y el modelo, el tipo de red, las versiones instalada y mínima, y un id de instalación aleatorio. Después de actualizarse envía una señal de recuperación. Ninguno de los dos lleva datos personales.
- `native-update/update-floor`: el mismo cliente sin Capacitor, para una ventana de Tauri o una extensión de navegador, con `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` y `tauriUpdateStep` (las extensiones cuentan días, 7 de forma predeterminada, en lugar de inicios). La función pura `decideFloor()` se exporta para otros entornos.
- `native-update floor get <app>` y `native-update floor set <app> --platform <platform>` leen y cambian la versión mínima de una aplicación mediante la API de administración. Los ajustes que se omiten conservan su valor; una versión mínima nueva recibe su código de versión sugerido.
- La versión mínima necesita la versión del backend que sirve `/v1/update-floor`. Con un servidor anterior, cada consulta responde `allow`, así que nada cambia para una aplicación hasta que se define una versión mínima.

### Obsoleto

- native-update 4.x (Capacitor 8) recibe correcciones de seguridad solo hasta el 14 de febrero de 2027. Después no habrá más versiones; use native-update 5 con Capacitor 9.
