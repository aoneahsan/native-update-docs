---
sidebar_position: 1
title: Live Update — Introducción
description: La API Live Update distribuye paquetes JavaScript por OTA a aplicaciones Capacitor instaladas. Empieza aquí antes de consultar métodos, tipos, enumeraciones, eventos y configuración.
keywords: [native-update live update, API OTA Capacitor, NativeUpdate sync, paquetes de actualización]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Live Update — Introducción

**La API Live Update de `native-update` envía paquetes JavaScript a aplicaciones Capacitor instaladas, sustituyendo los archivos web incluidos en el binario sin recompilar ni volver a presentarlo en la tienda.** Es una de las cuatro áreas del plugin, junto con App Update, App Review y Background Update.

Esta página presenta el funcionamiento general. Consulta las referencias completas:

- [Métodos](./methods.md): firmas TypeScript, argumentos, resultados y errores.
- [Tipos](./types.md): `BundleInfo`, `SyncOptions`, `SyncResult`, `DownloadOptions` y otros.
- [Enumeraciones](./enums.md): `UpdateStrategy`, `UpdateMode`, `BundleStatus`, `SyncStatus` y `ChecksumAlgorithm`.
- [Eventos](./events.md): `downloadProgress` y `updateStateChanged`.
- [Configuración](./config.md): campos de `LiveUpdateConfig`.

## Cuándo usar Live Update

| Necesita… | ¿Sirve Live Update? | Detalle |
|---|---|---|
| Publicar una corrección de JS, CSS o archivos sin una nueva versión de tienda | ✅ Sí | Es su uso principal. |
| Aplicar una corrección urgente tras descargarla | ✅ Sí | Llama a `applyUpdate()` cuando la persona espera una recarga. |
| Probar funciones por canal | ✅ Sí | Usa `production`, `staging`, `beta` u otros canales y `setChannel()`. |
| Desplegar una versión a un porcentaje de usuarios | ✅ Sí | El backend decide a qué dispositivos ofrecerla. |
| Pedir una actualización del binario de tienda | ❌ No | Usa App Update. |
| Sustituir código nativo Kotlin o Swift | ❌ No | Requiere una nueva versión de tienda. |
| Actualizar sin conexión | ❌ No | La descarga necesita red. |

## Modelo de estados

```mermaid
stateDiagram-v2
    [*] --> Active: paquete incluido en el binario
    Active --> Downloading: downloadUpdate() tras comprobar
    Downloading --> Ready: suma y firma verificadas
    Downloading --> Failed: error de verificación o red
    Ready --> Active: applyUpdate() o siguiente inicio en frío
    Active --> Active: notifyAppReady() confirma el paquete
    Active --> [*]: reset() vuelve al original
```

Cada paquete del dispositivo tiene uno de estos estados. Los métodos consultan el estado, avanzan el ciclo o revierten al paquete anterior. Las definiciones formales están en [Enumeraciones](./enums.md#bundlestatus).

## Ciclo de vida

1. **La aplicación arranca** con el paquete del binario o el último paquete OTA activado.
2. **Llama a `checkForUpdate()`**, normalmente al iniciar o reanudar. El plugin consulta la versión del canal de ese dispositivo. En Android e iOS, `sync()` también comprueba, pero no instala.
3. Si hay una versión, **su código llama a `downloadUpdate()`**. El plugin descarga un parche delta cuando es posible o el ZIP completo, verifica SHA-256 y la firma RSA-SHA256 y guarda el paquete como `READY`.
4. **Su código llama a `applyUpdate()`** cuando se espera una recarga. Para cambiar más tarde, usa `set({ ...bundle, applyOn: 'next-start' })` después de la descarga.
5. Cuando la nueva versión se muestra bien, **llama a `notifyAppReady()`**. Tras dos inicios en frío sin esa confirmación, el plugin revierte al paquete anterior.
6. **`reset()`** devuelve el dispositivo al paquete incluido en el binario de tienda.

## Grupos de métodos

| Grupo | Métodos | Función |
|---|---|---|
| **Comprobar** | `sync`, `getLatest`, `checkForUpdate` | Consultar el servidor y decidir si hay una versión. |
| **Descargar** | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | Obtener los archivos e inspeccionar o cancelar transferencias. |
| **Aplicar y revertir** | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | Activar un paquete, confirmar que funciona o volver atrás. |
| **Inspeccionar** | `current`, `list` | Consultar los paquetes del dispositivo. |
| **Configurar** | `setChannel`, `setUpdateUrl` | Cambiar de canal. `setUpdateUrl` está obsoleto y no hace nada porque la configuración del servidor queda fija. |
| **Mantener** | `delete`, `validateUpdate` | Eliminar paquetes antiguos y volver a verificar uno guardado. |

## Requisitos de un flujo de producción

1. **Paquete firmado.** Configura `requireSignature: true` y `publicKey` en [la configuración](./config.md). Los paquetes sin firma solo corresponden a desarrollo.
2. **`notifyAppReady()` tras la primera vista útil.** Sin esa llamada, los inicios de la nueva versión pueden considerarse fallidos y provocar una reversión tras fallos repetidos.
3. **HTTPS en `serverUrl`.** El plugin rechaza HTTP sin cifrar.

## Coste

El paquete npm se puede usar sin coste bajo la [licencia de Native Update](/about). Para el servidor puede:

- Usar el [servicio alojado de Native Update](https://nativeupdate.aoneahsan.com), con un plan Free para aplicaciones pequeñas y planes de pago en su página de precios.
- Ejecutar su servidor conforme al [contrato de API](/backend/api-contract).

El SDK no envía telemetría a terceros.

## Preguntas frecuentes

### ¿Qué tamaño puede tener un paquete?

El límite predeterminado de `maxBundleSize` es 100 MB y el de `maxUncompressedBundleSize` es 500 MB. Puede cambiarlos en [la configuración](./config.md). Ten en cuenta las condiciones de red de sus usuarios al preparar una versión OTA.

### ¿Puedo enviar código nativo mediante Live Update?

No. El plugin sustituye la capa web: JavaScript, HTML, CSS, fuentes, imágenes, JSON y otros archivos del paquete web. Los cambios en código Kotlin o Swift compilado necesitan un binario nuevo en la tienda.

### ¿Cómo sabe la reversión que algo falló?

Cada inicio en frío de un paquete nuevo que termina sin `notifyAppReady()` cuenta como fallo. Después de dos, el siguiente inicio lo considera defectuoso y revierte. Para detener nuevas entregas de una versión mala, para su despliegue en el servidor. Los dispositivos que ya la instalaron necesitan una reversión local o una versión correctiva.

### ¿Admite actualizaciones delta?

Sí. La versión 5 puede descargar un parche verificado `NUDELTA/1` cuando el backend dispone de uno para el paquete actual. El cliente comprueba la suma del parche y del origen, los límites de las operaciones, el tamaño y la suma del resultado; después verifica la firma normal del paquete. Si falla el parche, descarga el ZIP completo firmado. Usa `enableDeltaUpdates: false` para forzar descargas completas.

### ¿Qué canales existen inicialmente?

El SDK no impone una lista. Se suelen usar `production`, `staging`, `beta` y `dev`. Comprueba en el panel los canales que admite su backend.

### ¿Puedo probar en emuladores o simuladores?

Configura `allowEmulator: true` en [la configuración](./config.md). Su valor predeterminado es `false`.

---

<div className="nu-author-card">
Referencia del equipo de Native Update. Fuente técnica: <code>src/definitions.ts</code> del repositorio del plugin. ¿Ve una discrepancia? <a href="https://nativeupdate.aoneahsan.com/contact">Escríbenos</a>.
</div>
