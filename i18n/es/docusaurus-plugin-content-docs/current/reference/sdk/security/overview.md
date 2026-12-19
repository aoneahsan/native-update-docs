---
sidebar_position: 1
title: Seguridad — Descripción general
description: HTTPS, firma de paquetes, getSecurityInfo, SecurityConfig, fijación de certificados y códigos de error de native-update.
keywords: [seguridad de native-update, getSecurityInfo, SecurityConfig, fijación de certificados, seguridad OTA]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Seguridad — Descripción general

La API de seguridad de `native-update` permite consultar las protecciones activas con `getSecurityInfo()`, reforzar el transporte mediante fijación de certificados y reaccionar a fallos concretos mediante `UpdateErrorCode`. La firma y las sumas de comprobación se configuran en [`LiveUpdateConfig`](../live-update/config.md), porque pertenecen al ciclo de vida del paquete.

- [Códigos de error](./error-codes.md): catálogo completo de `UpdateErrorCode` y cómo responder.
- [Fijación de certificados](./certificate-pinning.md): tipos `CertificatePinning` y `CertificatePin`, con instrucciones para extraer los pines.

## Tres capas de seguridad

| Capa | Protege frente a | Configuración |
|---|---|---|
| **Transporte**: HTTPS y fijación de certificados | Intermediarios de red, secuestro de DNS y Wi-Fi malicioso | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Integridad**: sumas de comprobación | Diferencias entre los bytes descargados y la suma indicada en los metadatos de la actualización | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Autenticidad**: firmas | Verificación con la clave de firma en la que confía la aplicación | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) y `publicKey` |

Una suma de comprobación detecta diferencias con los metadatos recibidos del servidor; no demuestra por sí sola quién eligió esos bytes. Con la verificación de firma activada, una firma válida vincula el paquete con la clave privada que corresponde a la clave pública en la que confía la aplicación. Si el servidor gestiona la clave de firma, también forma parte de ese límite de confianza.

## `getSecurityInfo()`

```typescript
getSecurityInfo(): Promise<SecurityInfo>

interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

Consulta la configuración de seguridad que informa el plugin. Para evaluar una integración, revise también los valores reales de inicialización y el resultado de una verificación en un dispositivo; esta respuesta no demuestra por sí sola que se haya verificado cada descarga.

| Campo | Tipo | Descripción |
|---|---|---|
| `enforceHttps` | `boolean` | `true` si se rechazan las URL HTTP. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Configuración de pines; `enabled: false` si está desactivada. |
| `validateInputs` | `boolean` | Informa del ajuste de validación de entradas; el valor predeterminado actual es `true`. No garantiza que se haya comprobado cada valor recibido. |
| `secureStorage` | `boolean` | Informa de la capacidad nativa de almacenamiento seguro. En Android, la utilidad cifra los valores con una clave AES-GCM de AndroidKeyStore antes de guardarlos en preferencias privadas; iOS dispone de una utilidad de Keychain. No significa que todos los valores de estado del SDK la usen. |

```typescript
const security = await NativeUpdate.getSecurityInfo();
if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

## `SecurityConfig`

Páselo en la propiedad `security` de `PluginInitConfig`:

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // obsoleto: siempre true desde v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

Es `boolean` y su valor predeterminado es `true`. Todas las URL de servidor, paquete y parche deben usar HTTPS. Se rechaza `false`; durante el desarrollo, use un endpoint TLS local de confianza o un túnel.

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

Su valor predeterminado es `{ enabled: false, pins: [] }`. Cuando se activa, el SDK nativo compara los resúmenes `sha256/<base64>` de las claves públicas SPKI de la cadena TLS validada con `pins`. Consulte [Fijación de certificados](./certificate-pinning.md) para extraer y rotar pines.

### `validateInputs`

Es `boolean` y su valor predeterminado es `true`. El gestor de seguridad nativo valida URL y rutas, y el tratamiento de paquetes comprueba las entradas del archivo y los límites de tamaño. `getSecurityInfo()` devuelve actualmente `true` en este campo; valide el recorrido de datos concreto del que depende en lugar de tomar ese valor como prueba de que se comprueba cada argumento del puente.

### `secureStorage` (obsoleto)

Siempre vale `true`; está obsoleto desde v2 y se ignora `false`. El ajuste no puede desactivar la utilidad nativa de almacenamiento seguro:

- **Android:** los valores escritos con la utilidad se cifran con AES-GCM y una clave de AndroidKeyStore, y se guardan en `SharedPreferences` privadas.
- **iOS:** los valores escritos con la utilidad usan Keychain; el plugin también guarda en `UserDefaults` el estado no secreto de los paquetes.
- **Web:** revise aparte la configuración y el almacenamiento de la aplicación; este indicador nativo no describe lo que se guarda en el navegador.

### `logSecurityEvents`

Es `boolean` y su valor predeterminado es `false`. Cuando está activado, los gestores de seguridad nativos pueden emitir diagnósticos locales para los fallos de validación admitidos. No envía telemetría a su servicio de supervisión ni garantiza un evento por cada fallo de seguridad. No incluya claves de API ni secretos de los paquetes en los registros.

## Configuración recomendada para producción

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

Y en `LiveUpdateConfig`:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## Amenazas y controles

| Amenaza | Control |
|---|---|
| Intermediario en la descarga | HTTPS; fijación de certificados opcional si puede gestionar la rotación de pines con seguridad. |
| Certificado fraudulento emitido por una autoridad comprometida | La fijación de certificados bien configurada reduce las claves TLS aceptadas. |
| Servidor comprometido que distribuye un paquete malicioso en un canal | La verificación de un paquete firmado por usted puede rechazarlo si la clave de firma no está en ese servidor; la firma gestionada por el servidor no ofrece esa separación. |
| Descarga parcial o corrupta | Verificación de suma de comprobación, siempre activa. |
| Ruta maliciosa en una entrada ZIP | Saneamiento del archivo; error `PATH_TRAVERSAL`. |
| Paquete demasiado grande | `maxBundleSize`; error `SIZE_LIMIT_EXCEEDED`. |
| URL HTTP | Rechazo `INSECURE_URL`. |
| Clave de firma comprometida | Genere otra clave, firme de nuevo y publique un binario con la nueva `publicKey`. |
| Reproducción de un paquete antiguo | El servidor impide la rebaja; el gestor de actualizaciones web compara la versión activa y la mayor versión aplicada en el canal. No existe una opción `LiveUpdateConfig.allowDowngrade`. |

## Preguntas frecuentes

### ¿Puedo desactivar temporalmente la verificación de firma para una corrección urgente?

No es recomendable. La protección depende de que la verificación se aplique siempre. Si falla la firma en CI, corrija ese proceso.

### ¿Cómo roto la clave de firma sin afectar a versiones antiguas?

La configuración actual admite una clave pública de firma OTA. Publique un binario nuevo con la clave nueva y siga firmando las versiones destinadas a binarios antiguos con su clave existente hasta que migren. Consulte [Rotar claves de firma](/how-to/rotate-signing-keys).

### ¿Una renovación del certificado rompe la fijación?

Solo si ningún pin SPKI configurado coincide con la cadena validada. Un certificado hoja renovado puede conservar la misma clave pública; un pin de una autoridad intermedia también puede sobrevivir a la renovación de la hoja. Incluya un pin de respaldo en el binario y planifique la rotación antes de retirar la clave antigua.

### ¿Qué ocurre si el reloj del dispositivo tiene una fecha muy incorrecta?

La verificación de firma y suma de comprobación no depende de la hora, pero la validación del certificado TLS sí. Si el reloj se desvía años, HTTPS puede rechazar la conexión. La persona debe corregirlo.

### ¿Se cifran los paquetes almacenados en el dispositivo?

Los archivos se guardan en el directorio de datos aislado de la aplicación: almacenamiento interno de Android o contenedor de iOS. Las versiones modernas de ambos sistemas cifran estos datos por defecto. El SDK no añade otra capa de cifrado; quien pueda leer ese directorio ya habrá comprometido el aislamiento del sistema operativo.

### ¿Adónde se envía la telemetría de `logSecurityEvents`?

Al registrador configurado con `enableLogging`. El SDK no envía telemetría por su cuenta a terceros; conecte el registro con su sistema de supervisión.

<div className="nu-author-card">
Referencia del equipo de Native Update basada en <code>src/definitions.ts</code> del repositorio del plugin. ¿Encontró una discrepancia? <a href="https://nativeupdate.aoneahsan.com/contact">Avísenos</a>.
</div>
