---
sidebar_position: 6
title: Live Update — Configuración
description: Referencia de todos los campos de LiveUpdateConfig, con tipos, valores predeterminados y configuración de producción.
keywords: [LiveUpdateConfig, native-update config, native-update options, native-update channel, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — Configuración

`LiveUpdateConfig` es la sección `liveUpdate` de `UpdateConfig` que acepta `NativeUpdate.configure({ liveUpdate: ... })` **antes** de inicializar. `NativeUpdate.initialize()` recibe campos planos de `PluginInitConfig`. Para consultar el servicio alojado en producción hacen falta ID de aplicación, URL HTTPS, clave API de aplicación y clave pública de firma.

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

## Tipo completo

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

## Identidad y servidor

### `appId`

`string` obligatorio, sin valor predeterminado. Es el UUID emitido por el servidor de Native Update, distinto del ID nativo de `capacitor.config.ts`. El servidor lo usa para limitar qué bundles puede recibir el dispositivo.

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

### `serverUrl`

`string` obligatorio si usa Live Update. Es el origen HTTPS del servidor; **HTTP se rechaza** al iniciar, incluso en desarrollo. La barra final es opcional. El plugin añade `/v1/updates/check` por su cuenta. Para el backend alojado:

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

### `apiKey`

`string` obligatorio para el servicio alojado. Desde v3.1.3 se admite en `LiveUpdateConfig`; antes solo en `initialize({ apiKey })`. Se envía en `X-API-Key` en cada consulta web o nativa. Sin ella, el backend omite o rechaza la consulta. Puede crear, copiar, rotar o borrar claves en **Aplicaciones → su aplicación → Claves API**. Se admiten como máximo tres activas por aplicación y las operaciones de gestión tienen límite de frecuencia.

```typescript
apiKey: 'nu_app_…'
```

### `channel`

`string` opcional; la convención del servidor es `'production'`, aunque el SDK no impone una lista. Valores habituales: `production`, `staging`, `beta` y `dev`. Puede cambiar la preferencia durante la ejecución con [`setChannel()`](./methods.md#setchannel).

## Descarga y aplicación

### `autoUpdate`

`boolean` opcional, predeterminado en `false`. Permanece por compatibilidad. En Android e iOS, `sync()` **solo consulta**, sea cual sea este valor. Para instalar, llame explícitamente a [`checkForUpdate()`](./methods.md#checkforupdate), [`downloadUpdate()`](./methods.md#downloadupdateoptions) y [`applyUpdate()`](./methods.md#applyupdatebundleid). Déjelo en `false` y decida desde su aplicación cuándo descargar.

### `updateStrategy`

[`UpdateStrategy`](./enums.md#updatestrategy) opcional, predeterminado en `'background'`. Es un campo de compatibilidad; el `sync()` nativo consulta disponibilidad y no aplica según esa estrategia. Descargue y llame a `applyUpdate()` en su flujo en primer plano.

### `checkInterval`

`number` opcional en **milisegundos**, con valor `86400000` (24 h) en la configuración compartida. Es un campo de compatibilidad: **no programa** descargas ni consultas nativas de Live Update ni consultas de un service worker. Use un evento de inicio o reanudación para llamar a `checkForUpdate()`. [Background Update](/reference/sdk/background-update/overview) tiene otro programador y otra configuración.

### `allowEmulator`

`boolean` opcional, predeterminado en `false`. Con `false`, `sync()` en emuladores o simuladores falla con `PLATFORM_NOT_SUPPORTED`. Use `true` en flujos de pruebas o CI sobre emulador; mantenga `false` en binarios de producción.

### `mandatoryInstallMode`

[`InstallMode`](./enums.md#updatemode) opcional, predeterminado en `'immediate'`. Se conserva por compatibilidad. El `sync()` nativo no obliga a recargar ni aplica una actualización obligatoria. Su aplicación debe controlar ese flujo y aplicar explícitamente el bundle descargado.

### `optionalInstallMode`

[`InstallMode`](./enums.md#updatemode) opcional, predeterminado en `'on_next_restart'`. También se conserva por compatibilidad. El `sync()` nativo no prepara ni aplica una actualización opcional; la aplicación elige cuándo hacerlo.

### `maxBundleSize`

`number` opcional en bytes, predeterminado en 100 MB. Es el límite del ZIP descargado; se rechaza antes de instalar si lo supera.

### `maxUncompressedBundleSize`

`number` opcional en bytes, predeterminado en 500 MB. Limita el tamaño total extraído del ZIP, independientemente de `maxBundleSize`, para proteger frente a archivos que se expanden en exceso.

### `enableDeltaUpdates`

`boolean` opcional, predeterminado en `true`. Acepta parches `NUDELTA/1` verificados si el servidor anuncia uno para el bundle actual. Ante un desacuerdo o fallo del parche, usa automáticamente el ZIP completo firmado.

## Firmas y hosts

### `publicKey`

`string` PEM obligatorio cuando `requireSignature: true`. Genere un par RSA de 2048 o 4096 bits con `npx native-update keys generate`. Incluya la mitad **pública** en la configuración de la aplicación; conserve la **privada** en CI o en el servidor de firma, nunca en el binario.

### `requireSignature` {#requiresignature}

`boolean` opcional, predeterminado en `true`. Cada bundle debe llevar una firma RSA-SHA256 que se verifique con `publicKey`. Para desactivarlo en desarrollo también debe activar `allowUnsignedDevelopmentUpdates: true`. Las compilaciones nativas de producción ignoran esa excepción y siguen exigiendo firmas.

### `checksumAlgorithm` {#checksumalgorithm}

[`ChecksumAlgorithm`](./enums.md#checksumalgorithm) opcional, predeterminado en `'SHA-256'`. Define el hash de integridad del bundle; debe coincidir con el algoritmo indicado en sus metadatos. La firma RSA-SHA256 de los bytes del ZIP es una comprobación distinta.

### `allowUnsignedDevelopmentUpdates`

`boolean` opcional, predeterminado en `false`, obligatorio si establece `requireSignature: false`. Es una excepción **solo de desarrollo** que las compilaciones nativas de producción ignoran. No la active en producción.

### `allowedHosts`

`string[]` opcional, predeterminado en `[]`, que acepta cualquier host HTTPS. Si incluye hosts, cada URL de descarga de bundle o parche debe coincidir o se rechaza con `INSECURE_URL`. `setUpdateUrl()` está obsoleto y no tiene efecto; para cambiar ajustes bloqueados use `reset()` e inicialice otra vez.

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

## Configuración recomendada para producción

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## Configuración de desarrollo

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning Solo en desarrollo
El modo sin firma es exclusivo de pruebas y se ignora en binarios nativos de producción. Incluso en desarrollo, Live Update exige HTTPS; use un extremo TLS local confiable o un túnel.
:::

---

<div className="nu-author-card">
Configuración comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-08-05</strong>. Documentación del equipo de Native Update.
</div>
