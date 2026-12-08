---
sidebar_position: 4
title: Live Update — Enumeraciones
description: Valores de UpdateStrategy, UpdateMode, ChecksumAlgorithm, SyncStatus, BundleStatus y los códigos de error de Live Update.
keywords: [native-update enums, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Enumeraciones

Estas son las enumeraciones usadas por Live Update y el valor transmitido o almacenado para cada miembro. Se exportan también como valores disponibles durante la ejecución:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

## `UpdateStrategy`

El tipo de configuración conserva estas estrategias, pero `sync()` en Android e iOS **solo consulta** actualizaciones. Ninguna descarga o aplica automáticamente un bundle nativo. Tras una descarga explícita, elija cuándo instalarlo con `applyUpdate()` o `set({ ...bundle, applyOn: 'next-start' })`.

| Miembro | Valor | Efecto actual |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Se acepta en la configuración; no hace que `sync()` instale. |
| `BACKGROUND` | `'background'` | Se acepta; no aplica un bundle al reanudar por sí solo. |
| `MANUAL` | `'manual'` | Se acepta; sigue necesitando llamadas explícitas de descarga y aplicación. |

## `UpdateMode`

[`SyncOptions.updateMode`](./types.md#syncoptions) lo conserva por compatibilidad. El `sync()` nativo no aplica bundles con ninguno de estos valores.

| Miembro | Valor | Efecto actual |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Llame a `applyUpdate()` tras descargar. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | `sync()` no lo prepara; use `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | No programa la aplicación; implemente un listener de reanudación en su aplicación. |

## `ChecksumAlgorithm`

Algoritmo usado para comprobar la integridad. Configúrelo en [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) y asegúrese de que los metadatos del bundle indiquen el mismo algoritmo. La firma RSA-SHA256 es independiente y cubre los bytes sin procesar del ZIP.

| Miembro | Valor | Nota |
|---|---|---|
| `SHA256` | `'SHA-256'` | Predeterminado. Hash de unos 32 bytes; rápido en los dispositivos. |
| `SHA512` | `'SHA-512'` | Hash de unos 64 bytes; verificación algo más lenta en dispositivos antiguos. |

## `SyncStatus`

Se devuelve en [`SyncResult.status`](./types.md#syncresult).

| Miembro | Valor | Significado |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | El servidor no ofrece un bundle posterior en el canal. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | Hay un bundle nuevo; `sync()` en Android e iOS lo informa sin descargarlo. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | Un flujo de plataforma compatible lo descargó y aplicó; el `sync()` nativo no devuelve este estado. |
| `ERROR` | `'ERROR'` | Falló la consulta; `result.error` contiene `UpdateError`. |

## `BundleStatus`

Estado del bundle en el dispositivo. Aparece en [`BundleInfo.status`](./types.md#bundleinfo) y en el evento [`updateStateChanged`](./events.md#updatestatechanged).

| Miembro | Valor | Significado |
|---|---|---|
| `PENDING` | `'PENDING'` | El servidor informó de un bundle, pero no empezó la descarga. |
| `DOWNLOADING` | `'DOWNLOADING'` | Se están recibiendo bytes. |
| `READY` | `'READY'` | Descargado y verificado; la aplicación decide cuándo aplicarlo. |
| `ACTIVE` | `'ACTIVE'` | El WebView ejecuta este bundle; solo hay uno activo a la vez. |
| `FAILED` | `'FAILED'` | Falló la verificación, se canceló la descarga o hubo rollback. |

## `UpdateErrorCode` para Live Update {#updateerrorcode}

La enumeración se comparte con todo el plugin. Consulte la [referencia completa](../security/error-codes.md).

| Grupo | Código | Valor | Caso |
|---|---|---|---|
| Red | `NETWORK_ERROR` | `'NETWORK_ERROR'` | DNS, falta de internet o portal cautivo. |
| Red | `SERVER_ERROR` | `'SERVER_ERROR'` | Respuesta 5xx. |
| Red | `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Se agotó el tiempo; ajuste `DownloadOptions.timeout`. |
| Descarga | `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Fallo genérico de TLS o cierre prematuro. |
| Descarga | `STORAGE_ERROR` | `'STORAGE_ERROR'` | No se puede escribir en el espacio de la aplicación. |
| Descarga | `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Bundle mayor que `maxBundleSize` o el límite nativo. |
| Seguridad | `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Fallo general de verificación. |
| Seguridad | `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | Hash calculado distinto al esperado. |
| Seguridad | `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | La clave pública no verifica la firma sobre los bytes del ZIP. |
| Seguridad | `INSECURE_URL` | `'INSECURE_URL'` | Se proporcionó HTTP en lugar de HTTPS. |
| Seguridad | `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Falló la cadena TLS o la fijación del certificado. |
| Seguridad | `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | Una entrada ZIP sale del directorio de instalación, como `../../etc/passwd`. |
| Instalación | `INSTALL_ERROR` | `'INSTALL_ERROR'` | No se pudo colocar el bundle en su destino. |
| Instalación | `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Falló el retorno al anterior; puede exigir reinstalar. |
| Instalación | `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | La versión del bundle no coincide con la respuesta del servidor. |
| Configuración | `INVALID_CONFIG` | `'INVALID_CONFIG'` | Falta un campo obligatorio de [`LiveUpdateConfig`](./config.md). |
| Configuración | `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Se llamó a un método antes de terminar `initialize()`. |

---

<div className="nu-author-card">
Valores comprobados con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
