---
sidebar_position: 2
title: Security — Códigos de error
description: Catálogo de UpdateErrorCode para native-update, incluidos los códigos que emite el SDK y los valores reservados por compatibilidad en 5.x.
keywords: [UpdateErrorCode, native-update error codes, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, capacitor update errors]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Security — Códigos de error

`UpdateErrorCode` enumera las categorías de error con nombre del SDK. Seis valores se conservan por compatibilidad, pero el SDK 5.x no los emite; se indican abajo. Algunos métodos devuelven un objeto `UpdateError` dentro del resultado; otros rechazan la promesa. Un rechazo del puente nativo y un error web no siempre tienen la misma estructura JavaScript. Compruebe el valor recibido antes de leer `code`.

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

## Red

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Fallo DNS, sin internet, portal cautivo o fallo del enlace TLS. | Reintente con espera exponencial. Deje usar la aplicación sin bloquearla por no poder consultar. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | El servidor respondió 5xx. | Reintente y avise a la monitorización si persiste. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Se agotó el tiempo de una solicitud o descarga. | Revise servidor y red; ajuste `downloadTimeout` si el tamaño del bundle lo requiere. |

## Descarga

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Descarga fallida: TLS interrumpido, cierre prematuro o tamaño distinto al declarado. | Reintente; si persiste, examine los registros del servidor y la conexión. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | No se puede escribir en el almacenamiento de la aplicación: disco lleno o permiso revocado. | Libere bundles antiguos mediante `delete()` y explique a la persona que necesita espacio. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | El bundle supera el límite configurado o nativo. | Reduzca el bundle; aumente `maxBundleSize` solo tras revisar su tamaño y los límites del dispositivo. |

## Seguridad

Estos códigos merecen atención: pueden indicar una configuración incorrecta o un intento de manipulación.

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Falló la verificación sin poder identificar la etapa. | Revise `error.details`. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | El checksum calculado no coincide. | El bundle cambió después de firmarlo. Firme y suba de nuevo; investigue cachés y proxies intermedios. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | La clave pública no verifica la firma de los bytes firmados del bundle. | Compruebe que la clave pública de la inicialización corresponde a la clave privada de `bundle sign`. |
| `INSECURE_URL` | `'INSECURE_URL'` | Se proporcionó una URL HTTP en lugar de HTTPS. | Use HTTPS; ATS de iOS también rechaza HTTP. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Falló la fijación del certificado o la validación de su cadena. | Renueve y actualice los pines; consulte [Fijación de certificados](./certificate-pinning.md). |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | Una entrada del ZIP sale del directorio de instalación, como `../../etc/passwd`. | Trátelo como intento hostil y avise a la monitorización. El bundle se rechaza antes de escribir sus bytes. |

## Instalación

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | No se pudo instalar el bundle tras descargarlo, por una carrera de archivos o un fallo de cambio de nombre atómico. | Reintente; si persiste, informe del problema con `error.details`. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Falló el retorno al bundle anterior. | Puede requerir reinstalar el binario desde la tienda; explique claramente esa acción. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | La versión declarada del bundle difiere de la versión que devolvió el servidor. | Compruebe el flujo de firma de CI y la respuesta del servidor. |

## Permisos

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | Reservado; el SDK 5.x no lo emite. | Examine directamente el error de la plataforma. |

## Actualizaciones de App Store y Play Store

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | Se llama a `completeFlexibleUpdate()` antes de que Play informe de una descarga completa, o se solicita un bundle cuando no hay ninguno disponible. | Espere `appUpdateReady` o compruebe primero si hay un bundle OTA más reciente. |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | Reservado; el SDK 5.x no lo emite. | Examine `info.installStatus` en su lugar. |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | Reservado; el SDK 5.x no lo emite. | Gestione directamente el resultado de cancelación de Play. |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | Se llama a una función exclusiva de Android en iOS o web, o falta GMS. | Distinga plataformas con `Capacitor.getPlatform()` y compruebe las capacidades de `getAppUpdateInfo()`. |

## Reseñas

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | Reservado; el SDK 5.x no lo emite. | Consulte `canRequestReview()` y el motivo que devuelve. |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | Reservado; el SDK 5.x no lo emite. | Consulte el resultado de la reseña; Play no expone un contador de cuota. |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | Reservado; el SDK 5.x no lo emite. | Consulte `canRequestReview()` y el motivo que devuelve. |

## Configuración

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Falta un campo obligatorio o un valor está fuera de rango. | Lea `error.message`, que identifica el campo. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Se llamó a un método antes de terminar `initialize()`. | Espere la inicialización; use `isInitialized()` si necesita una comprobación defensiva. |

## Error no clasificado

| Código | Valor transmitido | Cuándo aparece | Acción |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | El SDK no pudo clasificar el fallo. | Registre `error.details` e informe del problema. |

## Clases de error

El paquete también exporta clases concretas para `instanceof` en la capa web:

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

Un rechazo del puente nativo puede llegar como otro objeto JavaScript. Compruebe su estructura y registre el error original antes de decidir según `code`.

---

<div className="nu-author-card">
Catálogo comprobado con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-12-03</strong>. Documentación del equipo de Native Update.
</div>
