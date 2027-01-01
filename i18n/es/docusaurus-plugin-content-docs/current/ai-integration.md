---
title: Guía de integración para asistentes de desarrollo
description: Referencia rápida para integrar native-update en una aplicación Capacitor.
sidebar_position: 9
mdx:
  format: md
---

Referencia para asistentes de desarrollo que integran `native-update` en proyectos Capacitor.

## Instalación

```bash
yarn add native-update
```

## Conceptos principales

Native Update ofrece cinco áreas: **Live Update (OTA)** para JS, HTML y CSS sin una nueva aprobación de la tienda; **App Update** para versiones del binario en Google Play o App Store; **App Review** para solicitudes de reseña; **Background Update** para comprobaciones nativas programadas y avisos opcionales; y **Update Floor**, la versión más antigua que cada plataforma todavía acepta: por debajo, la aplicación se actualiza sola, después muestra un aviso y, en modo de bloqueo, una pantalla completa de bloqueo.

## Inicio rápido

### Configuración básica

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID del panel, distinto del paquete nativo
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

`serverUrl` es la base del backend y el plugin añade `/v1/updates/check`. En el servicio alojado use `https://api.nativeupdate.com/api`. La clave `nu_app_…` se envía como `X-API-Key`, y la clave pública corresponde a la privada que firma el ZIP. `autoUpdate` es un campo de compatibilidad: en Android e iOS, `sync()` solo comprueba; descargue y aplique explícitamente.

### Live Update (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Llame a `notifyAppReady()` después de un renderizado correcto. La descarga utiliza un parche `NUDELTA/1` compatible cuando existe y verifica el ZIP reconstruido; si falla, recurre al paquete completo verificado. `applyOn: 'next-start'` prepara el siguiente inicio en frío.

### Actualizaciones de la tienda

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

En Android, Play decide si permite la actualización inmediata o flexible. Registre el listener antes de iniciar la descarga. Cuando llegue `appUpdateReady`, ofrezca reiniciar y llame a `completeFlexibleUpdate()` solo si la persona lo elige. En iOS, abra la ficha de App Store.

### Reseñas

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

La plataforma decide si muestra el diálogo; `result.displayed` no garantiza que se haya enviado una reseña.

### Versión mínima (capa 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

La versión mínima se define en el servidor por aplicación y plataforma (`npx native-update floor set <app> --platform android --min-version 1.16.0`). La web siempre recibe `allow`. Por debajo de ella, el plugin ejecuta por sí mismo la actualización inmediata de Play y una consulta OTA, espera hasta `firstRunWaitMinutes` (10) en la primera ejecución y después informa `notice` con `startsLeft`; a los `graceStarts` (3) inicios contados, `mode: 'block'` informa `block`. Para una ventana de Tauri o una extensión de navegador, importe `createUpdateFloor` desde `native-update/update-floor` (sin importar Capacitor) con `tauriUpdateStep` / `extensionUpdateStep`; las extensiones cuentan `extensionGraceDays` (7) en lugar de inicios. Formato de la comunicación: `docs/protocol/CLIENT-PROTOCOL.md`, sección 6.

**Qué mostrar.** `opensLeft` indica cuántas veces más se abre la aplicación antes de bloquearse. Es `null` en el modo observe, que nunca bloquea: diga que hay una actualización pendiente y no mencione ningún límite. `startsLeft` también cuenta en el modo observe, y su último inicio es el que bloquea. En una extensión, indique `daysLeft` solo cuando `mode` sea `block`.

**Extensiones y ventanas de Tauri.** Instale [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` o `/extension`): consulta en los momentos adecuados y le indica qué mostrar. Para controlarlo usted desde este paquete, pase su propia página como tercer argumento: `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` o `tauriUpdateNow(updater, openUrl, downloadUrl)`. Se abre cuando el servidor no tiene un enlace a la tienda; sin ninguno de los dos, Update Now no tiene nada que abrir.

## Referencia de API

### Métodos Live Update

| Método | Función | Resultado |
|---|---|---|
| `sync(options?)` | Comprueba en Android e iOS; la descarga y aplicación son llamadas separadas. | `Promise<SyncResult>` |
| `download(options)` | Descarga una versión concreta. | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | `'now'` cambia inmediatamente; `'next-start'` (desde 4.4.5) prepara el siguiente inicio. | `Promise<void>` |
| `reload()` | Recarga con el paquete actual. | `Promise<void>` |
| `reset()` | Vuelve al paquete original. | `Promise<void>` |
| `current()` | Consulta el paquete activo. | `Promise<BundleInfo>` |
| `list()` | Lista los paquetes descargados. | `Promise<BundleInfo[]>` |
| `delete(options)` | Elimina paquetes. | `Promise<void>` |
| `notifyAppReady()` | Confirma que la aplicación arrancó con el paquete. | `Promise<void>` |
| `getLatest()` | Consulta la versión más reciente. | `Promise<LatestVersion>` |
| `setChannel(channel)` | Cambia el canal. | `Promise<void>` |
| `setUpdateUrl(url)` | Método obsoleto sin efecto; use `reset()` y reinicialice. | `Promise<void>` |

### Métodos App Update

| Método | Función | Resultado |
|---|---|---|
| `getAppUpdateInfo()` | Consulta actualizaciones de la tienda. | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | Inicia la actualización inmediata. | `Promise<void>` |
| `startFlexibleUpdate()` | Inicia la descarga flexible. | `Promise<void>` |
| `completeFlexibleUpdate()` | Instala la versión ya descargada. | `Promise<void>` |
| `openAppStore(options?)` | Abre la ficha en la tienda. | `Promise<void>` |

### Métodos App Review

| Método | Función | Resultado |
|---|---|---|
| `requestReview()` | Solicita una reseña en la aplicación. | `Promise<ReviewResult>` |
| `canRequestReview()` | Comprueba si se puede solicitar. | `Promise<CanRequestReviewResult>` |

### Métodos de la versión mínima

| Método | Función | Resultado |
|---|---|---|
| `checkUpdateFloor({ trigger })` | Lee la versión mínima y decide; `trigger` es `cold-start` o `resume`. | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | La última decisión, sin hacer ninguna petición. | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | Oculta el aviso hasta el siguiente inicio (nunca el bloqueo). | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | Abre la página de la tienda para actualizar. | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | Olvida el estado guardado de la versión mínima (para pruebas). | `Promise<void>` |

## Opciones de configuración

`configure()` acepta un `UpdateConfig` con una sección opcional por función:

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

`checkInterval` se conserva por compatibilidad, en milisegundos; **no programa comprobaciones nativas**. Consulte la definición completa en `src/definitions.ts` o la [guía de configuración](https://docs.nativeupdate.com/reference/sdk/core/config/).

## Eventos

| Evento | Cuándo se emite |
|---|---|
| `downloadProgress` | Avanza la descarga OTA: `percent`, `bytesDownloaded`, `totalBytes`, `bundleId`. |
| `updateStateChanged` | Cambia el estado del paquete: pendiente, descargando, listo, activo o fallido. |
| `backgroundUpdateProgress` | Avanza una fase de actualización en segundo plano. |
| `backgroundUpdateNotification` | Se muestra o toca un aviso de actualización. |
| `appUpdateStateChanged` / `appUpdateProgress` | Cambia el estado o progreso de una actualización de tienda. |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | Ciclo de actualización de tienda. |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | La persona interactúa con el aviso de actualización. |
| `updateFloorChanged` | La versión mínima se evaluó de nuevo (`UpdateFloorStatus`: `verdict`, `opensLeft`, `startsLeft`, `daysLeft`, `noticeDismissed`, …). |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## Canales

| Canal | Uso habitual |
|---|---|
| `development` | Compilaciones internas y paquetes de prueba. |
| `staging` | Validación antes de publicar. |
| `production` | Personas que usan la aplicación publicada. |

El nombre del canal no programa comprobaciones ni instala paquetes. La aplicación nativa decide cuándo llamar a `checkForUpdate()`, `downloadUpdate()` y `applyUpdate()`.

## Requisitos del backend

La opción más sencilla es el [servicio alojado](https://nativeupdate.com): registre una aplicación, suba paquetes y obtenga `serverUrl` y una clave API. Un servidor propio debe implementar el [contrato de dispositivo](https://docs.nativeupdate.com/backend/overview/).

### `GET {serverUrl}/v1/updates/check?channel={channel}`

El plugin envía `X-API-Key`, `X-Device-ID`, `X-Current-Version`, `X-Platform` y, si la conoce, `X-App-Version`. Los binarios nativos también envían identidad del cliente mediante `X-Android-Package`, `X-Android-Cert-Sha256` o `-Sha1`, y `X-Ios-Bundle-Id`.

Sin actualización, devuelva `200` con `available: false`. Si existe una:

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` debe ser una URL HTTPS que devuelva el ZIP del paquete.

La versión mínima añade tres rutas para dispositivos con la misma clave: `GET /v1/update-floor?platform=`, que responde `{"floor": {...}}` o `{"floor": null}`, y `POST /v1/update-floor/reports` y `/v1/update-floor/recovered`. Un servidor sin ellas deja todas las aplicaciones en `allow`. Formatos: `docs/protocol/CLIENT-PROTOCOL.md`, sección 6.

## Restrinja la clave API a sus clientes

La clave `nu_app_…` está diseñada para incluirse en la aplicación; no necesita un backend propio solo para ocultarla. En **Apps → API Keys → Restrictions** puede limitar dónde se acepta:

- **Web:** orígenes exactos como `https://app.example.com` o comodín `https://*.example.com`. El navegador envía `Origin`, pero un cliente fuera del navegador puede falsificar esa cabecera. La API `/v1/*` permite CORS; la restricción por clave limita el uso normal desde navegadores, sin demostrar la identidad del cliente.
- **Android:** nombre del paquete y huellas SHA-256/SHA-1 del certificado de firma. Incluya la clave de subida y el certificado de Play App Signing; puede consultarlos con `keytool -list -printcert`.
- **iOS:** identificador de paquete.

Una clave sin restricciones funciona desde cualquier lugar. Un cliente que no cumple una restricción recibe `403` con código `API_KEY_RESTRICTED`. El plugin envía automáticamente las cabeceras de identidad en sus comprobaciones nativas. Si implementa una petición propia, obténgalas primero:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

Las restricciones Android/iOS requieren binarios compilados con **native-update 3.2.0 o superior**; los anteriores no envían identidad y quedan bloqueados por esas restricciones. Las restricciones web funcionan con cualquier versión. Las cabeceras nativas son declaraciones del cliente: reducen la reutilización casual y el abuso de cuota, pero un atacante decidido puede reproducirlas. El navegador controla `Origin` en sus peticiones; fuera del navegador se puede falsificar.

## Herramientas de CLI

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

Suba el paquete desde el dashboard, la API pública de gestión o `deploy`.

## API pública de gestión y tokens

Las acciones del dashboard también están disponibles por HTTP: aplicaciones, claves, firma, keystore, paquetes, promoción y distribución. La API permite gestionar el ciclo de publicación desde CI o un cliente autorizado.

| Credencial | Prefijo | Uso | Ubicación |
|---|---|---|---|
| Clave API de aplicación | `nu_app_…` | Plugin en el dispositivo, `/api/v1/updates/check`. | Incluida en la aplicación, con restricciones de cliente. |
| Token de acceso | `nu_pat_…` | Usted, CI o un agente en `/api/public/v1/*`. | Solo secretos de servidor o CI; nunca navegador ni repositorio. |

El token de acceso es un secreto del usuario sin restricciones de origen; quien lo posea puede administrar las aplicaciones de su alcance. Créelo en **Access Tokens → New token** del dashboard. Seleccione aplicaciones concretas o **All apps**, incluidas las que cree después. Conceda permisos de eliminación solo si son necesarios. Puede copiar el token desde esa página. Los tokens solo se crean, rotan y eliminan desde el dashboard; no hay endpoints para ampliar sus permisos. `GET /token` informa su alcance.

### Autenticación

```
Authorization: Bearer nu_pat_…
```

URL base: `https://api.nativeupdate.com/api/public/v1`. También se admite `X-Access-Token: nu_pat_…` si su transporte controla `Authorization`. Empiece por `GET /token` para conocer el alcance, sin adivinar identificadores.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### Endpoints

`{app}` acepta el ID numérico o el `app_id` UUID generado por Native Update. El identificador de paquete, como `com.example.app`, se denomina `bundle_id`.

| Método | Ruta | Función |
|---|---|---|
| GET | `/token` | Alcance, permisos y aplicaciones del token. |
| GET · POST | `/apps` | Listar y crear aplicaciones. |
| GET · PATCH · DELETE | `/apps/{app}` | Consultar, editar o eliminar; borrar exige `apps.delete`. |
| GET · POST | `/apps/{app}/api-keys` | Listar y crear claves; máximo tres activas. |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | Consultar o borrar; borrar exige `keys.delete`. |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | Rotar o recuperar el secreto. |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Restringir orígenes y aplicaciones; cuerpo vacío elimina límites. |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | Revocar de inmediato o marcar para retirada. |
| GET · POST | `/apps/{app}/signing-key` | Ver clave pública y huella, o crearla. |
| POST | `/apps/{app}/signing-key/rotate` | Rotar la clave. |
| GET · POST · DELETE | `/apps/{app}/keystore` | Metadatos, copia ZIP privada o eliminación. |
| GET | `/apps/{app}/keystore/download` | Descargar ZIP privado. |
| GET · POST | `/apps/{app}/builds` | Listar o subir una versión; subida en cola, `202`. |
| GET · PATCH · DELETE | `/apps/{app}/builds/{build}` | Consultar, editar estado/notas/`mandatory` o borrar. |
| POST | `/apps/{app}/builds/{build}/promote` | Copiar a otro canal. |
| PATCH | `/apps/{app}/builds/{build}/rollout` | Ajustar porcentaje o pausar/reanudar. |
| GET · PUT | `/apps/{app}/update-floor` | La versión mínima de cada plataforma con sus dispositivos atascados · definir una plataforma (`platform` y cualquiera de `min_version`, `min_version_code`, `mode`, `first_run_wait_minutes`, `grace_starts`, `extension_grace_days`, `store_url`; lo que se omite se conserva y `null` borra). |
| GET | `/jobs/{jobId}` | Consultar el trabajo en cola. |

La especificación [OpenAPI 3.1](https://docs.nativeupdate.com/openapi/public-api.json) describe las rutas. Las páginas [raw de Markdown](https://docs.nativeupdate.com/raw/manifest.json) permiten leer la API, esta guía y el historial sin extraer HTML.

### Subida: `202` ahora, publicación al completar

Firmar y almacenar lleva tiempo, por eso la subida siempre entra en cola. Recibe un ID de trabajo; lea el trabajo hasta que llegue a `completed` o `failed`. Su respuesta incluye un bloque `live` que indica dónde anuncia el servicio cada cambio, de modo que un cliente escucha en lugar de leer a intervalos fijos.

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

`202` significa **aceptado**, no publicado. Mientras el trabajo esté `processing`, los dispositivos no ven el paquete. Si falla, lea `error`; no se publica y se avisa por correo a la persona propietaria. `live` es un canal de Supabase Realtime Broadcast: únase a `realtime:<topic>` con la clave publicable `key`, lea el trabajo una vez después de unirse y otra vez con cada `signal` cuyo `kind` sea `jobs`. El mensaje es solo un aviso; la respuesta es la lectura del trabajo. `live` es `null` para un token de otra cuenta o un servidor sin señales: en ese caso, lea a intervalos crecientes (2 s, 4 s… 30 s). Normalmente termina en menos de un minuto, y `npx native-update jobs status <id> --wait` hace todo esto por usted.

### Equivalentes de CLI

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

Configure `NATIVE_UPDATE_TOKEN` como secreto de entorno en CI; pasar `--token` puede filtrarlo a los registros. Use el `app_id` UUID de la aplicación cuando el comando pide `{app}`.

### Errores

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| Estado | Códigos | Significado |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | Token ausente, mal formado, desconocido, revocado o caducado. |
| 403 | `TOKEN_PERMISSION_DENIED` | Falta un permiso de eliminación; consulte `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | No existe **o** queda fuera del alcance del token. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Conflicto o condición previa incumplida. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Operación semánticamente rechazada. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Límite de 120 peticiones/min, 30 subidas/h u otras acciones por clave; respete `Retry-After`. |

Un `404` no siempre significa que el recurso se haya borrado. El servicio oculta deliberadamente los recursos fuera del alcance del token. Consulte `GET /token` antes de concluir que falta una aplicación.

## Configuración por plataforma

### Android

El Gradle del plugin incluye Play App Update y Play Review. No añada el artefacto antiguo `com.google.android.play:core`. Para comprobaciones en segundo plano, revise los permisos combinados y la configuración del worker en la [guía de Android](https://docs.nativeupdate.com/platforms/android/).

### iOS

Los enlaces a la tienda y las reseñas usan API nativas. Las comprobaciones en segundo plano requieren `BGTaskSchedulerPermittedIdentifiers` y la capacidad Background fetch en la app; consulte la [guía de iOS](https://docs.nativeupdate.com/platforms/ios/).

### Web

La implementación web puede comprobar el registro del service worker y descargar paquetes. `applyUpdate()` registra un paquete verificado y recarga la página actual; no instala archivos en un WebView nativo ni reemplaza los archivos desplegados del sitio. Las API de Play y App Store corresponden a sus plataformas nativas.

## Seguridad

1. Use HTTPS para todas las URL de actualización.
2. Mantenga la verificación RSA-SHA256 (PKCS#1 v1.5) activa.
3. Verifique la integridad con sumas de comprobación.
4. Pruebe la reversión antes de publicar.
5. Llame a `notifyAppReady()` tras un inicio correcto para evitar reversiones de paquetes estables.

## Patrones habituales

### Comprobar al iniciar o reanudar

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### Pedir una reseña tras completar una tarea

```typescript
async function handleTaskComplete() {
  // Después de que la persona complete una tarea habitual.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## Solución de problemas

| Problema | Acción |
|---|---|
| La actualización no se aplica | Llame a `notifyAppReady()` tras un inicio correcto. |
| Se revierte al reiniciar | El paquete anterior falló; revise registros de error. |
| Falla la descarga | Compruebe la red y el formato de la respuesta del servidor. |
| Firma inválida | Genere claves nuevas si corresponde y vuelva a firmar el paquete. |

## Enlaces

- [Documentación completa](https://docs.nativeupdate.com/).
- [Referencia de API](https://docs.nativeupdate.com/reference/sdk/live-update/methods/).
- [Ejemplo de primera actualización](https://docs.nativeupdate.com/tutorials/first-ota-update/).
- [Referencia de CLI](https://docs.nativeupdate.com/reference/cli/overview/).
- [Guía de seguridad](https://docs.nativeupdate.com/concepts/security-model/).
