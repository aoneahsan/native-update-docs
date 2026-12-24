---
sidebar_position: 2
title: Inicio rápido
description: Publica su primera actualización OTA con native-update. Instala y configura el plugin, descarga un paquete y sigue el progreso.
keywords: [inicio rápido de native-update, OTA con Capacitor, primera actualización OTA, guía de actualizaciones en vivo]
last_update:
  date: 2026-12-01
  author: Equipo de Native Update
---

# Inicio rápido

Esta guía conecta el SDK con el servicio alojado o con otro servidor HTTPS que implemente el contrato actual de actualizaciones. Al terminar, su aplicación Capacitor comprobará si hay una actualización, descargará el paquete, verificará su firma y lo aplicará.

:::info Antes de empezar
Complete la [instalación](./installation.md). Necesita un proyecto Capacitor 9 que funcione al menos en un dispositivo o simulador.
:::

## Qué vamos a construir

```mermaid
sequenceDiagram
    participant App as Tu aplicación Capacitor
    participant SDK as SDK de native-update
    participant Server as Servidor de actualizaciones
    Note over App,SDK: Inicio de la aplicación
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <URL del paquete>
    Server-->>SDK: bundle.zip
    SDK->>SDK: verificar suma de comprobación y firma
    SDK->>App: emitir 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() al iniciar el nuevo paquete
```

## Paso 1: configure el plugin (unos 30 segundos)

Añada esto al archivo de entrada de su aplicación (`src/main.ts`, `src/main.tsx`, `App.vue` o donde inicie la aplicación):

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id emitido por el backend
    serverUrl: 'https://updates.yourdomain.com', // origen de tu servidor
    apiKey: '<tu clave de API de la aplicación>', // desde el panel
    channel: 'production',                       // también 'beta' o 'staging'
    autoUpdate: false,                           // decidimos cuándo aplicar
    publicKey: '<tu clave pública RSA en formato PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

Llame a `initialize()` una sola vez al iniciar la aplicación. Después, la configuración queda bloqueada. Si necesita otros valores, llame a `reset()` antes de inicializar de nuevo.

:::tip ¿Aún no tiene servidor?
Para el [servicio alojado de Native Update](https://nativeupdate.aoneahsan.com), establece `serverUrl` en `https://nativeupdatebe.aoneahsan.com/api`. El SDK añade `/v1/updates/check`. Para un backend propio, usa su URL HTTPS de API. `setUpdateUrl()` está obsoleto y no hace nada: elige el servidor durante la inicialización.
:::

## Paso 2: confirme que la aplicación arrancó (unos 30 segundos)

Después del primer render útil —cuando se resuelve la ruta y desaparece la pantalla inicial—, avisa al SDK de que el paquete actual funciona. Si omite esta llamada, varios arranques fallidos pueden provocar una reversión automática.

```typescript title="src/App.tsx (o tu componente raíz)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Paso 3: compruebe, descargue y observe (aproximadamente un minuto)

```typescript title="src/main.ts (continuación)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // En Android, sync() solo comprueba. Descarga y aplica explícitamente.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Escucha el progreso de descarga para mostrarlo en tu interfaz.
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Escucha cuándo cambia el estado del paquete.
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] estado', status, version);
  },
);

void installAvailableUpdate();

// Retira los listeners cuando se cierre la aplicación.
// progressHandle.remove();
// stateHandle.remove();
```

## Paso 4: elige cuándo aplicar el paquete (unos 30 segundos)

Puede aplicar el paquete verificado ahora o dejarlo preparado para el siguiente inicio:

| Estrategia | Cuándo entra en vigor el paquete | Útil cuando |
|---|---|---|
| **Aplicar ahora** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | La aplicación cambia al paquete verificado en ese momento. | El usuario no tiene trabajo sin guardar. |
| **Preparar para el siguiente inicio** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | El paquete se carga en el siguiente inicio completo. | Hay una tarea en curso que no debe interrumpirse. |

El ejemplo del paso 3 lo aplica ahora. Si prefiere prepararlo, sustituya la llamada a `applyUpdate()` por `set({ ...bundle, applyOn: 'next-start' })`. Llame a `notifyAppReady()` cuando arranque el nuevo paquete.

## Paso 5: cree y publique un paquete (unos tres minutos)

Este paso presupone que ya compiló su aplicación web (`dist/`, `build/`, `www/`, etc.). Antes de ejecutar `deploy` con el servicio alojado, cree un token de gestión en el panel y proporciónelo como `NATIVE_UPDATE_TOKEN` en su entorno o gestor de secretos de CI. Es distinto de la clave API que usa la aplicación en los dispositivos.

```bash
# 1. Genera las claves una vez y guarda la clave privada fuera de Git.
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Crea y firma el paquete desde la compilación web.
npx native-update bundle create ./dist --version 1.0.1 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verifica la copia firmada antes de publicarla.
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publícala en el servicio alojado.
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

La lista completa de comandos está en la [referencia de la CLI](../reference/cli/overview.md).

## Compruebe el resultado

1. Cambia la `version` del paquete en el paso 5, por ejemplo de `1.0.0` a `1.0.1`.
2. Abre de nuevo la aplicación.
3. Ejecuta `installAvailableUpdate()` y observa el progreso de descarga del paso 3.
4. Cuando `notifyAppReady()` se ejecute en el paquete nuevo, la versión quedará confirmada.

Si algo falla, consulta los [errores frecuentes](#errores-frecuentes) antes de abrir una incidencia.

---

## Errores frecuentes

| Código | Qué significa | Qué hacer |
|---|---|---|
| `NETWORK_ERROR` | No se pudo conectar con `serverUrl`. | Comprueba que el dispositivo o simulador alcance esa dirección. App Transport Security en iOS bloquea HTTP sin cifrar. |
| `VERIFICATION_ERROR` | No coincide la suma de comprobación. | El paquete cambió después de firmarlo. Fírmalo y súbelo de nuevo. |
| `SIGNATURE_ERROR` | La clave pública no verificó la firma. | Comprueba que la clave pública de `initialize()` corresponde a la clave privada utilizada por `bundle sign`. |
| `QUOTA_EXCEEDED` | El almacenamiento local está lleno. | Llama a `NativeUpdate.delete()` para quitar paquetes antiguos. |
| `PERMISSION_DENIED` | No se pudo escribir en el sistema de archivos de la aplicación. | El plugin `@capacitor/filesystem` es necesario durante la ejecución y se incluye como dependencia principal de Capacitor. |

Todos los códigos y sus clases de excepción están en la [referencia de errores](../reference/sdk/security/error-codes.md).

---

## Lo que ya funciona

Tras seguir estos pasos, su aplicación:

- Comprueba si hay una actualización al ejecutar `installAvailableUpdate()`.
- Descarga el paquete sin bloquear la interfaz.
- Verifica el paquete antes de aplicarlo.
- Puede revertirlo si el nuevo paquete falla antes de confirmar el inicio con `notifyAppReady()`.
- Emite eventos con los que puede ofrecer un botón para reiniciar y aplicar la actualización.

En esta guía no tratamos:

- **Gestión de canales:** `production`, `staging`, `beta` y canales propios ([guía](../how-to/manage-channels.md)).
- **Comprobaciones en segundo plano:** el sistema operativo comprueba la disponibilidad mientras la aplicación está cerrada; los trabajadores actuales no descargan ni instalan paquetes ([referencia](../reference/sdk/background-update/overview.md)).
- **Avisos de actualización de tienda:** solicitudes para App Store o Play Store ([referencia](../reference/sdk/app-update/overview.md)).
- **Solicitudes de reseña:** el formulario nativo de valoración ([referencia](../reference/sdk/app-review/overview.md)).
- **Servidor de producción:** el servicio alojado o uno propio ([visión general](../backend/overview.md)).

Para verlo todo en marcha, ejecute los [proyectos de ejemplo](https://github.com/aoneahsan/native-update-examples): una aplicación Capacitor y el servidor Express que le entrega las actualizaciones.

---

<div className="nu-author-card">
Creado y mantenido por el equipo de Native Update. ¿Tiene alguna pregunta? <a href="https://nativeupdate.aoneahsan.com/contact">Escríbenos</a>.
</div>
