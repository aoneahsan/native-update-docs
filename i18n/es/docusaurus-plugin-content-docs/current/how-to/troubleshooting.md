---
sidebar_position: 7
title: Resolver problemas de actualizaciones
description: Diagnostique actualizaciones no detectadas, descargas fallidas, instalaciones rechazadas, rollback y diferencias del panel mediante los métodos reales del SDK.
keywords: [native-update troubleshooting, capacitor ota not working, update not detected, download fails, rollback after update, native-update debug]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# Resolver problemas de actualizaciones

Siga este orden. Una actualización que no llega suele deberse a un canal o ID de aplicación distinto, no a un fallo del plugin.

## La actualización no se detecta

1. **Compare los canales.** El dispositivo consulta un solo canal; el bundle debe estar activo en ese mismo canal.

   ```typescript
   await NativeUpdate.setChannel('production');
   const result = await NativeUpdate.sync();
   console.log(result.status); // 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **Compare `appId` y la clave API con la aplicación del panel.** Una clave de otra aplicación no devuelve actualizaciones o produce 401.
3. **Compruebe la versión.** El bundle nuevo debe superar la versión que informa el dispositivo; no se ofrecen versiones iguales o anteriores.
4. **Revise el porcentaje de distribución.** Un dispositivo fuera del porcentaje actual ve `UP_TO_DATE` correctamente. Aumente el porcentaje desde el panel si desea incluirlo.
5. **Inspeccione la solicitud HTTP.** El SDK llama a `GET {serverUrl}/v1/updates/check?channel=…` y envía `X-API-Key`, `X-Device-ID`, `X-Current-Version` y `X-Platform`:

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   `{"available": false}` indica que el backend no tiene una versión posterior para ese canal. Corrija la publicación, no la aplicación.

## Falla la descarga

1. **Observe progreso y estado**, los dos eventos relacionados con la descarga:

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. Un **checksum distinto** detiene la instalación deliberadamente. Cree y suba de nuevo el bundle; no reintente el mismo archivo.
3. En producción se exige **HTTPS**. Una URL `http` de descarga se rechaza.
4. Si la red es inestable, reintente la descarga con una espera progresiva, sin consultar repetidamente al servidor:

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## Falla o se rechaza la instalación

1. **Valide el bundle** al investigar firmas o checksums:

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature,
   });
   console.log(validation.isValid, validation.details);
   ```

2. **Firma:** la clave pública configurada en `liveUpdate.publicKey` debe corresponder a la clave privada que firmó el ZIP. Si rota las claves, siga [Rotar claves de firma](/how-to/rotate-signing-keys).
3. **`minNativeVersion`:** el backend no ofrece un bundle que requiere un binario nativo posterior. Publique primero la actualización en la tienda.

## La aplicación falla tras aplicar un bundle

1. Llame a `notifyAppReady()` **en cada inicio correcto**. Si falta, el plugin considera fallido el bundle y vuelve automáticamente al anterior.

   ```typescript
   import { NativeUpdate } from 'native-update';
   // Después de mostrar el primer fotograma estable:
   await NativeUpdate.notifyAppReady();
   ```

2. Para recuperación manual, `await NativeUpdate.reset()` vuelve a los activos incluidos en el binario. `NativeUpdate.list()` y `NativeUpdate.set(bundle)` permiten reactivar uno ya descargado.
3. Consulte [Revertir un bundle defectuoso](/how-to/roll-back-bundle) para el flujo automático, del servidor y por dispositivo.

## Comprobaciones del panel

- Una versión atascada en «Procesando» todavía no terminó de prepararse. Si no pasa a «Activa», vuelva a subirla.
- Si no llega al dispositivo, revise canal, `appId`, estado activo y porcentaje, en ese orden.
- Para problemas de acceso al panel con Google, borre las cookies del dominio del panel o pruebe una ventana privada.

## Registros de diagnóstico

Durante el desarrollo, active registros detallados al inicializar:

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<your public key PEM>',
  requireSignature: true,
  enableLogging: true,
});
```

Después, consulte los métodos de inspección:

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## Notas por plataforma

- iOS limita la aparición de solicitudes de reseña. `result.shown`, o su alias `displayed`, solo confirma que terminó la llamada; no demuestra que la hoja apareció.
- Las actualizaciones de Play (`getAppUpdateInfo()`, `performImmediateUpdate()` y otras) requieren instalación desde Play en un dispositivo con sus servicios.
- Las consultas en segundo plano de iOS requieren Background App Refresh y la capacidad correspondiente en Xcode.

Si persiste el problema, reúna la versión del plugin, plataforma y sistema operativo, `result.status` de `sync()` y eventos `updateStateChanged`, y envíelos desde la [página de contacto](https://nativeupdate.aoneahsan.com/contact).
