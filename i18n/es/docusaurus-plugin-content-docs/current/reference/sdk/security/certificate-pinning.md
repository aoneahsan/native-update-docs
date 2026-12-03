---
sidebar_position: 3
title: Security — Fijación de certificados
description: Configuración de CertificatePinning y CertificatePin, con un procedimiento OpenSSL para obtener hashes SHA-256 SPKI del servidor TLS.
keywords: [certificate pinning, native-update TLS, CertificatePin, SHA-256 pin, update server pinning, MITM defence]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Security — Fijación de certificados

**La fijación de certificados vincula la aplicación a una o más claves públicas de la cadena TLS del servidor.** Configúrela en `SecurityConfig.certificatePinning` dentro de `PluginInitConfig`. El SDK nativo compara hashes SPKI `sha256/<base64>`, no la huella del certificado completo.

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

## Tipos

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

`enabled` es un `boolean` obligatorio: `false` desactiva la fijación aunque haya valores en `pins`. `pins` es un arreglo obligatorio de `CertificatePin`, con una entrada por host y posibilidad de varias claves por host.

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

`hostname` es el nombre de host exacto, sin comodines ni puerto. Se compara con el host de cada URL solicitada. `sha256` exige uno o más hashes SPKI en formato `sha256/<base64>` procedentes de un certificado de servidor o intermedio de la cadena TLS validada.

**Incluya al menos dos claves por host**: la activa y una de reserva. Si solo incluye una y cambia la clave durante una renovación, los binarios antiguos perderán acceso a las actualizaciones.

## Obtener un pin SHA-256

Use OpenSSL sobre el servidor real para extraer la clave pública, calcular SHA-256 y codificarlo en base64:

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

Añada el prefijo `sha256/` al resultado. Repita el procedimiento con una clave pública de reserva que pueda desplegar, por ejemplo, una intermedia actual o una clave de servidor alternativa. Para una cadena con varios certificados, use `openssl s_client -showcerts` e inspeccione cada uno. Fijar la clave del certificado **de servidor** restringe más; fijar una **intermedia** permite renovar el certificado de servidor sin cambiar el pin mientras se mantenga esa intermedia.

## Configuración de ejemplo

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

Si falla la comprobación, el SDK rechaza con `INVALID_CERTIFICATE`. Con `logSecurityEvents: true`, registra el host afectado, sin incluir bytes del certificado.

## Operación segura

Una configuración incorrecta puede dejar sin actualizaciones a todos los binarios antiguos hasta que se instale uno nuevo. Prepare la rotación desde el inicio:

1. Incluya dos claves públicas: la activa y una reserva, o una intermedia estable y su sustituta prevista.
2. Antes de renovar, compruebe la cadena TLS que se servirá. Si la clave pública cambia, el nuevo pin debe estar ya en la aplicación. No retire el pin anterior antes de verificar todos los binarios que aún lo necesitan.
3. Publique cualquier cambio de pins en un **binario versionado de App Store o Play** antes de retirar la clave anterior del servidor. Los binarios antiguos siguen funcionando mientras se ofrezca una cadena compatible con ellos.

La [documentación archivada de AppCenter](https://learn.microsoft.com/en-us/appcenter/distribution/codepush/) y un artículo técnico de Square sobre recuperación de pins describen el riesgo de interrupciones causadas por una rotación mal coordinada.

## Cuándo evitar esta opción

- Si no controla el certificado o su clave, por ejemplo, en un CDN de terceros que puede rotarlos sin aviso, la fijación acabará rompiéndose. Use una intermedia estable documentada por el proveedor o desactive esta opción.
- Durante el desarrollo inicial, un certificado local cambia con frecuencia. Mantenga `enabled: false` hasta tener el servidor de producción.
- Si su modelo de amenazas no incluye una CA comprometida, HTTPS más verificación de la firma del bundle puede ser suficiente. Añada pins si necesita proteger ese caso concreto.

## Preguntas frecuentes

### ¿Puedo fijar un certificado de Let's Encrypt?

Sí. Una renovación del certificado no cambia necesariamente el hash SPKI si se reutiliza la misma clave pública. **Si la clave cambia**, debe tener el nuevo pin instalado antes de la renovación. También puede fijar una intermedia de Let's Encrypt para tolerar cambios del certificado de servidor mientras se mantenga esa intermedia. Compruebe su cadena real; los nombres y claves de las intermedias también pueden cambiar.

### ¿La aplicación se cierra si falla el pin?

No. La llamada de red rechaza con `INVALID_CERTIFICATE`. Capture el error y explique que no se puede verificar el servidor en ese momento; permita seguir usando la aplicación cuando corresponda.

### ¿Admite informes HPKP?

No implementa `report-uri` de HPKP. Active `logSecurityEvents: true` y envíe los registros resultantes a su sistema de monitorización.

### ¿Protege la integridad del bundle?

La fijación protege el **transporte** y restringe las claves TLS aceptadas. El checksum y la firma verifican por separado el **contenido** del bundle. Son controles distintos.

### ¿Qué pasa en una red con portal cautivo?

El portal puede interceptar la conexión y hacer fallar la comprobación. La persona debe aceptar el portal en un navegador y reconectarse antes de la siguiente consulta. Trate este `INVALID_CERTIFICATE` como un problema de red recuperable, sin desactivar la verificación.

---

<div className="nu-author-card">
Referencia comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-11</strong>. Documentación del equipo de Native Update.
</div>
