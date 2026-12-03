---
sidebar_position: 3
title: Guía de la plataforma web
description: Cómo se comporta Native Update en el navegador y cómo recibe una aplicación web desplegada una nueva compilación.
keywords: [native-update web, capacitor web, service worker, PWA]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Guía de la plataforma web

El navegador usa la implementación web del plugin en lugar del puente de Android o iOS. Esto permite llamar al mismo código de la aplicación durante el desarrollo y el despliegue web, pero el proceso de actualización es distinto del OTA nativo.

## Comprobaciones de actualización

En la web, `getLatest()` comprueba si hay un service worker en espera en el registro actual. `checkForUpdate()` comunica ese resultado con la estructura habitual de disponibilidad. `sync()` pide al registro que busque una actualización y, si encuentra un worker en espera, le envía `SKIP_WAITING` y devuelve `UPDATE_AVAILABLE`. No descarga ni descomprime un ZIP nativo.

El despliegue web proporciona los nuevos archivos al navegador. Un worker de PWA sin caché puede asumir el control de las pestañas abiertas cuando la nueva compilación esté lista; la aplicación debe volver a consultar los datos actuales sin forzar una recarga. Registra ese worker desde el inicio de su propia aplicación web. No consulte actualizaciones con `setInterval` ni espere que `sync()` instale un paquete nativo en el navegador.

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // El service worker de la aplicación gestiona el relevo;
  // actualiza los datos cuando corresponda.
}
```

## Otros métodos en el navegador

`current()`, `list()`, `set()` y `delete()` mantienen un inventario local de paquetes para la compatibilidad del SDK. Ese inventario no sustituye los archivos web desplegados. `notifyAppReady()` marca como correcto el paquete simulado actual. `reload()` recarga la página cuando la aplicación anfitriona lo llama de forma explícita.

`getAppUpdateInfo()` indica que no hay una actualización de binario de tienda en la web. `performImmediateUpdate()`, `startFlexibleUpdate()` y `completeFlexibleUpdate()` no están disponibles allí. `requestReview()` no puede mostrar la hoja nativa de la tienda; devuelve `shown: false` y `displayed: false`. Si necesita una ruta de reseñas web, usa un enlace a la tienda propio de su aplicación.

`configure({ config })` acepta la estructura de configuración del plugin. La URL del servidor de actualizaciones, cuando se usa, debe ser HTTPS. Las claves sensibles no se guardan entre sesiones del navegador; pásalas en cada inicialización. `getSecurityInfo()` informa de ajustes de seguridad, no de la huella de una clave.

## Prueba el proceso adecuado

Para la web, compila y sirve el resultado real; después verifica el service worker y la respuesta de red de un nuevo despliegue. Para probar descarga, firma, activación y reversión por fallo de inicio en Android o iOS, usa una compilación nativa. El comando local `server start` de la CLI sirve metadatos para inspección; no es un backend de actualizaciones v5 para dispositivos.

Consulta los [métodos de Live Update](/reference/sdk/live-update/methods) y la [introducción a Background Update](/reference/sdk/background-update/overview) para ver los contratos de cada plataforma.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
