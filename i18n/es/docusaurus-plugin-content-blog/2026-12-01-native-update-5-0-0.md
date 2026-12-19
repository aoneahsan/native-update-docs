---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Notas de Native Update 5.0.0: dependencias pares de Capacitor 9, AGP 9.4.1 y SDK de compilación 37 en Android, e iOS 16 como mínimo; la API pública no cambia."
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0 se publicó en npm el 1 de diciembre de 2026. Sus versiones de corrección, hasta la 5.0.4, están más abajo. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [5.0.4] - 2026-12-08

### Cambios

- `native-update jobs status --wait` y `deploy --wait` escuchan el trabajo en lugar de consultarlo con un temporizador. La respuesta del servicio alojado sobre el trabajo incluye un bloque `live` (Supabase Realtime, el canal propio de la cuenta); la CLI se une a él mediante el WebSocket integrado de Node, vuelve a leer el trabajo al unirse y con cada señal, y se detiene al llegar al límite de diez minutos, como antes. Si el servidor no envía ese bloque o el equipo no puede alcanzar el socket, la CLI hace lecturas espaciadas que empiezan en 2 s y se duplican hasta 30 s.
- Los enlaces del README y de la guía de integración con IA hacia la documentación terminan en barra, que es la dirección que sirve el sitio de documentación, así que ninguno pasa por una redirección.
- `native-update monitor` lee una sola vez el `/api/stats` de un servidor propio y termina; ya no vuelve a leerlo cada cinco segundos. Un servidor sin esa ruta recibe un mensaje que remite al panel.
- El servidor de referencia de `example-apps/node-express` escucha en `127.0.0.1` salvo que `HOST` indique otra cosa (antes escuchaba en todas las interfaces mientras su registro decía loopback), compara las claves en tiempo constante y responde 401 `MISSING_API_KEY` cuando falta la clave, 401 `API_KEY_INVALID` cuando la clave es otra y 400 `MISSING_DEVICE_ID` cuando falta `X-Device-ID`. Las ofertas de actualización incluyen `payloadType: web_bundle`. Una subida rechazada o un cuerpo mal formado recibe su propio estado y mensaje en lugar de un `Invalid upload` genérico, y un archivo de bundle que falta en el disco responde 404.

### Corregido

- `native-update backend create express` genera un servidor que arranca y responde a la consulta de actualizaciones del plugin. Hasta la versión 5.0.3, el `server.js` generado importaba archivos que el comando nunca escribía, por lo que `node server.js` se detenía con `ERR_MODULE_NOT_FOUND`, y sus rutas devolvían datos inventados. Ahora el comando escribe el servidor de referencia de `example-apps/node-express` con su `package.json`, `.env.example`, `.gitignore` y README; `yarn test` falla cuando las dos copias difieren (ISSUE-33).

### Eliminado

- `backend create firebase` y `backend create vercel`: ninguna de las dos plantillas respondía a la consulta de actualizaciones del plugin. Ahora ambas se detienen con el código de salida 1 y remiten a `backend create express` o al servicio alojado. `--with-monitoring` y `--with-admin` muestran un aviso y no cambian nada; añadían rutas que devolvían cifras inventadas.

- `dist/esm/web.js` y su archivo de tipos: una copia sin uso de la implementación web que nada importaba. La implementación web registrada no cambia.

## [5.0.3] - 2026-12-03

### Corregido

- Las aplicaciones Android pueden establecer `nativeUpdateNotificationsEnabled=false` para compilar OTA en primer plano, actualizaciones de la aplicación y reseñas sin el código de notificaciones ni sus permisos de manifiesto. Las llamadas de actualización en segundo plano indican que necesitan compatibilidad con notificaciones. El modo predeterminado conserva las notificaciones en segundo plano.

## [5.0.2] - 2026-12-03

### Corregido

- La CLI usa un escritor ZIP en streaming para crear paquetes, desplegar directorios y generar parches de Flutter; se eliminó la cadena de dependencias vulnerable de `archiver`. Los archivos conservan los directorios vacíos y los nombres Unicode, y rechazan los enlaces simbólicos.

## [5.0.1] - 2026-12-03

### Corregido

- Android lee `plugins.NativeUpdate` de la configuración de Capacitor incluida en la aplicación. Una llamada posterior a `initialize()` sustituye los campos correspondientes. Si la configuración nativa está incompleta, el plugin espera la llamada de JavaScript.
- Las actualizaciones flexibles de Play emiten `appUpdateReady` al terminar la descarga. El plugin solo instala la actualización cuando la aplicación llama a `completeFlexibleUpdate()` después de que la persona decida reiniciar. Esa llamada comprueba que Play tenga una actualización descargada e informa de los fallos.
- La referencia distingue los códigos de error emitidos de seis valores reservados por compatibilidad. También se ajustaron la licencia, el historial del paquete y los ejemplos al código publicado.

## [5.0.0] - 2026-12-01

### Cambios

- Se exige Capacitor 9 como dependencia par y se compila con sus plugins oficiales actuales. La API JavaScript pública, el formato OTA firmado, el protocolo de CLI y el contrato del servidor siguen iguales.
- Android pasa a AGP 9.4.1, Gradle 9.8.2, SDK de compilación 37 y SDK mínimo 26. AGP proporciona Kotlin; AndroidX Core usa `androidx.core:core` 1.19.1. Se mantienen las reglas R8 para consumidores.
- iOS exige versión mínima 16 y la dependencia CocoaPods de Capacitor queda limitada a la versión principal 9.
- El mismo plugin se publica como `native-update-capacitor` 5.0.0. Consulte `docs/MIGRATION.md` para actualizar la aplicación anfitriona.
