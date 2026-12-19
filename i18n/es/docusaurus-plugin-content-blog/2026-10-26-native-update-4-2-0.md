---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Notas de Native Update 4.2.0: la consulta de actualizaciones informa de una suspensión por facturación, con un mensaje que la aplicación puede mostrar."
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 se publicó en npm el 26 de octubre de 2026. Sus versiones de corrección, hasta la 4.2.4, están más abajo. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [4.2.4] - 2026-11-19

Correcciones nativas Android detectadas y comprobadas en un teléfono físico. Exigen un nuevo binario de tienda o instalación directa; un paquete OTA no puede llevarlas.

### Corregido

- Un `configure({ config })` plano sin `maxBundleSize` impedía iniciar OTA porque los campos opcionales se leían con métodos JSON que fallaban al faltar una clave. Ahora se leen de forma segura (ISSUE-14).
- Una comprobación fallida se presentaba como «sin actualización». Ahora registra el motivo y `checkForUpdate()` rechaza con `NETWORK_ERROR`, igual que en web.
- `applyUpdate()` no encontraba el paquete descargado porque Android devolvía `list()` como texto. Vuelve a ser una matriz, y evita descargarlo dos veces (ISSUE-15).
- El `configure()` del propio paquete aplicado se rechazaba por bloqueo. Una configuración repetida e idéntica se acepta; cambiarla aún exige `reset()` (ISSUE-16).
- Se perdía el paquete aplicado en cada inicio en frío. Ahora se guarda la ruta donde Capacitor la restaura y se retira un paquete de un binario nativo anterior tras actualizar desde la tienda (ISSUE-17).
- Los paquetes antiguos permanecían indefinidamente. Después de un inicio sano se conservan el activo, el destino de reversión y una descarga preparada más reciente; `delete({ keepVersions })` nunca borra el activo ni el de reversión (ISSUE-18).
- Los resultados de reseña usan `displayed` y `canRequest` en Android e iOS; `shown` y `allowed` se conservan por una versión menor (ISSUE-11).

## [4.2.3] - 2026-11-16

### Cambios

- La CLI usa `commander` 15 sin cambiar comandos ni opciones. Los paquetes se recompilaron con Rollup 4.68 y Node 26.13.1 LTS; dependencias actualizadas. El paquete y CLI siguen necesitando Node 24.16 o posterior.

## [4.2.2] - 2026-11-04

### Corregido

- Se evitó el error `Capacitor plugin "App" already registered`: los paquetes incorporaban copias internas de `@capacitor/app` y `@capacitor/device`. Ahora todos los `@capacitor/*` son externos y esos dos son dependencias pares opcionales. No cambia la API.

### Cambios

- CLI con `ora` 10, cuyo mínimo Node 22 ya queda por debajo del paquete. Dependencias estables actualizadas.

## [4.2.1] - 2026-10-30

### Corregido

- Las versiones Android con R8 incluyen reglas para consumidores mediante `consumerProguardFiles`. Con `minifyEnabled true`, la aplicación no necesita reglas propias. Antes, una aplicación sin Google Play Services fallaba por `com.google.android.gms.common.annotation.NoNullnessRewrite`, usado por la biblioteca de reseñas Play Core. Elimine cualquier `-dontwarn` añadido para ello. No cambia la API.

## [4.2.0] - 2026-10-26

### Añadido

- Bloqueo de entrega por plan: `checkForUpdate()` y `getLatest()` devuelven `held: true`, la versión retenida y `heldMessage` si el servicio alojado tiene una versión nueva, pero la cuenta del desarrollador lleva más tiempo del período de gracia por encima del límite de su plan. `available` sigue en `false`; no se descarga nada. Se admite en web, Android e iOS. Los servidores que omiten el campo siguen funcionando.
