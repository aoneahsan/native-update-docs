---
sidebar_position: 2
title: Core — Configuración (PluginInitConfig)
description: Referencia completa de PluginInitConfig, el objeto que recibe NativeUpdate.initialize() al iniciar la aplicación.
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update config, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — Configuración (`PluginInitConfig`)

`PluginInitConfig` es el objeto de configuración plano que se pasa a [`NativeUpdate.initialize()`](./lifecycle.md#initialize). Sus campos cubren conexión con el servidor, seguridad, actualizaciones OTA, actualizaciones de la aplicación y la alternativa para reseñas. Aunque los campos son opcionales en TypeScript, un flujo funcional con el servicio alojado necesita `appId`, `serverUrl`, `apiKey` y una clave pública `publicKey` para verificar firmas.

```typescript
import type { PluginInitConfig } from 'native-update';
```

Las configuraciones específicas de cada función (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig` y `SecurityConfig`) tienen páginas propias. `initialize()` recibe campos planos; antes de inicializar, `configure()` puede convertir una estructura `UpdateConfig` separada.

Desde la versión 5.0.1, en Android el plugin también lee `plugins.NativeUpdate` de `capacitor.config.ts`. Si el bloque nativo está completo, el plugin se inicia antes de que se ejecute JavaScript; una llamada posterior a `initialize()` puede sustituir sus valores campo por campo. El bloque se incorpora a la aplicación compilada: restrinja la clave de API de la aplicación al paquete Android y al certificado de firma. Las compilaciones web usan los valores que se pasan a `initialize()`.

## Servidor y conexión

| Campo | Tipo | Obligatorio | Predeterminado | Función |
|---|---|---|---|---|
| `appId` | `string` | Sí | Ninguno | UUID que emite el servidor de Native Update; es distinto del ID nativo en `capacitor.config.ts` y delimita los bundles disponibles para el dispositivo. |
| `serverUrl` | `string` | Sí en producción | Ninguno | Origen HTTPS del servidor de actualizaciones. Se rechaza HTTP al iniciar. |
| `baseUrl` | `string` | No | Usa `serverUrl` | Alias heredado de la URL del servidor. Use `serverUrl` en el SDK actual. |
| `apiKey` | `string` | Sí para el servicio alojado, o si su servidor exige claves | Ninguno | Clave asociada a la aplicación, emitida por el dashboard de Native Update o su servidor. Se envía en `X-API-Key` en cada solicitud al backend. |
| `allowedHosts` | `string[]` | No | `[]` | Lista de hosts permitidos para descargar bundles y parches delta. Vacía permite cualquier host HTTPS; si contiene valores, se comprueba cada URL de descarga y un desacuerdo produce `INSECURE_URL`. |

Las URL de descarga vienen de la respuesta del servidor. Tras inicializar, la configuración del servidor queda fijada y `setUpdateUrl()` es un método obsoleto sin efecto.

:::warning La clave no se conserva por separado
El plugin no guarda `apiKey` en sus propias preferencias. Proporciónela en cada inicio web o inclúyala en el bloque de configuración de Capacitor para Android. Trátela como una credencial de cliente y aplique las restricciones del dashboard.
:::

## Actualizaciones OTA

Estos campos planos configuran Live Update al llamar a `initialize()`. También puede pasar una estructura [`LiveUpdateConfig`](../live-update/config.md) a `configure({ liveUpdate: ... })` antes de inicializar.

| Campo | Tipo | Obligatorio | Predeterminado | Función y límite |
|---|---|---|---|---|
| `channel` | `string` | No | `'production'` como convención del servidor | Canal de versiones que sigue el dispositivo. |
| `autoCheck` | `boolean` | No | `false` | Campo de compatibilidad. El `sync()` nativo no programa consultas periódicas. Llame a `checkForUpdate()` al abrir o reanudar la aplicación si necesita un resultado en primer plano. |
| `autoUpdate` | `boolean` | No | `false` | Opción heredada. En Android e iOS, `sync()` solo devuelve el resultado de una consulta. Descargue y aplique con `downloadUpdate()` y `applyUpdate()`. |
| `updateStrategy` | `UpdateStrategy` | No | `'background'` | Campo de compatibilidad. El `sync()` nativo solo consulta la disponibilidad; la aplicación descarga y aplica el bundle elegido de forma explícita. |
| `requireSignature` | `boolean` | No | `true` | Exige bundles firmados. Desactivarlo también requiere `allowUnsignedDevelopmentUpdates: true`; las compilaciones nativas de producción ignoran esa excepción de desarrollo. Consulte [Live Update](../live-update/config.md#requiresignature). |
| `checksumAlgorithm` | `ChecksumAlgorithm` | No | `'SHA-256'` | Algoritmo de comprobación; consulte [la enumeración](../live-update/enums.md#checksumalgorithm). |
| `publicKey` | `string` en formato PEM | Sí si `requireSignature: true` | Ninguno | Clave pública que verifica las firmas de los bundles. |
| `checkInterval` | `number`, en **milisegundos** | No | `86400000` (24 h) en la configuración compartida | No programa consultas nativas de Live Update. |

:::warning Programación de las consultas
`PluginInitConfig.checkInterval` y `LiveUpdateConfig.checkInterval` usan milisegundos. Ninguno programa consultas nativas de Live Update. `BackgroundUpdateConfig.checkInterval` configura otro programador; consulte su referencia para el comportamiento por plataforma. Para obtener un resultado predecible, llame a `checkForUpdate()` al abrir o reanudar la aplicación.
:::

## Descarga

| Campo | Tipo | Obligatorio | Predeterminado | Función |
|---|---|---|---|---|
| `maxBundleSize` | `number`, bytes | No | `100 * 1024 * 1024` (100 MB) | Tamaño máximo del bundle. Superarlo produce `SIZE_LIMIT_EXCEEDED`, con independencia de los límites de la plataforma. |
| `maxUncompressedBundleSize` | `number`, bytes | No | `500 * 1024 * 1024` (500 MB) | Límite del contenido ZIP descomprimido para evitar una expansión excesiva. |
| `enableDeltaUpdates` | `boolean` | No | `true` | Acepta parches verificados `NUDELTA/1`, con alternativa automática al bundle completo firmado. |
| `downloadTimeout` | `number`, milisegundos | No | `30_000` (30 s) | Tiempo máximo para cada solicitud de descarga. |
| `retryAttempts` | `number` | No | `3` | Número de reintentos tras una descarga fallida. |
| `retryDelay` | `number`, milisegundos | No | `1_000` (1 s) | Espera entre reintentos. |
| `cacheExpiration` | `number`, milisegundos | No | `86_400_000` (24 h) | Tiempo durante el que se conserva un bundle descargado pero aún no aplicado antes de eliminarlo de la caché del dispositivo. |

## Seguridad y validación

| Campo | Tipo | Obligatorio | Predeterminado | Función |
|---|---|---|---|---|
| `enableSignatureValidation` | `boolean` | No | `true` | Interruptor general de la validación de firmas, conservado por compatibilidad. Es preferible usar `requireSignature`. |
| `security` | [`SecurityConfig`](../security/overview.md) | No | `{ enforceHttps: true, validateInputs: true }` | Configuración de seguridad anidada. Consulte [Security — Descripción general](../security/overview.md). |

## Inyección de sistema de archivos y preferencias

| Campo | Tipo | Obligatorio | Predeterminado | Función |
|---|---|---|---|---|
| `filesystem` | `typeof Filesystem` de `@capacitor/filesystem` | No | Importación diferida | Permite inyectar otra implementación, por ejemplo una simulada para pruebas. La mayoría de aplicaciones lo dejan sin definir. |
| `preferences` | `typeof Preferences` de `@capacitor/preferences` | No | Importación diferida | Igual que `filesystem`, pero para la persistencia del estado del plugin. |

## Actualización binaria y reseñas

| Campo | Tipo | Obligatorio | Predeterminado | Función |
|---|---|---|---|---|
| `appStoreId` | `string` | Sí para App Update o App Review en iOS | Ninguno | ID numérico de App Store. Consulte la [configuración de App Update](../app-update/config.md). |
| `packageName` | `string` | Sí para App Update o App Review en Android | Ninguno; configure el paquete Android | Nombre de paquete de Java. Consulte la [configuración de App Update](../app-update/config.md). |
| `webReviewUrl` | `string` | Recomendado para todas las plataformas | Ninguno | URL alternativa en plataformas sin API nativa de reseñas. Consulte [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl). |

## Registros

`enableLogging` es un `boolean` opcional, predeterminado en `false`. Al activarlo, el SDK envía registros estructurados de depuración al registrador configurado. Active `SecurityConfig.logSecurityEvents` si también necesita eventos de seguridad.

```typescript
enableLogging: import.meta.env.DEV
```

## Configuración recomendada para producción

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
Configuración comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-12-03</strong>. Documentación del equipo de Native Update.
</div>
