---
sidebar_position: 8
title: Restringir una clave API a su aplicación
description: Limite una clave nu_app_ por origen web, paquete y certificado Android, o identificador iOS, antes de incluirla en el binario.
keywords: [native-update api key restrictions, restrict api key origin, android signing cert sha256 api key, ios bundle id api key, ship api key in app, capacitor ota api key security]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Restringir una clave API a su aplicación

La clave API `nu_app_…` está diseñada para incluirse **dentro** del binario Capacitor o la compilación web. No necesita crear un backend solo para ocultarla. En el panel, abra **Aplicaciones → Claves API → Restricciones** y permita únicamente los clientes que deben usar cada clave.

Sin restricciones, la clave funciona desde cualquier origen; es el valor predeterminado, también para claves existentes. Al añadir **cualquier** restricción, solo los clientes enumerados pueden usarla. Los demás reciben `403 API_KEY_RESTRICTED`.

## Web: orígenes admitidos

Añada los orígenes exactos donde se ejecuta su aplicación:

- `https://app.example.com`: un origen concreto.
- `https://*.example.com`: subdominios de `example.com`, pero **no** el dominio principal; añada `https://example.com` por separado.
- `http://localhost:5173`: desarrollo local.
- `http://192.168.1.10:5173`: servidor de desarrollo visto desde un teléfono en su red local.

Se compara el encabezado `Origin` del navegador, que JavaScript de una página no puede falsificar. Por eso, la restricción web impide que otro sitio reutilice la clave. La API `/v1/*` permite llamadas directas del navegador con CORS abierto: la protección real es la comprobación de esta clave, **no CORS**.

### El esquema y puerto forman parte del origen

`https://localhost`, `http://localhost:3843` y `https://localhost:3843` son tres orígenes distintos; añada los que realmente use. El WebView Android de Capacitor puede enviar `https://localhost`, aunque una aplicación que usa el plugin normalmente se comprueba mediante la lista Android. El WebView iOS envía `capacitor://localhost`: no es un origen HTTP(S) y debe usar la lista iOS.

### HTTPS salvo en redes locales

Los hosts públicos requieren **HTTPS**. Puede escribir `app.example.com` y el panel guardará `https://app.example.com`; `http://app.example.com` se rechaza. HTTP solo se permite para `localhost` y sus subdominios, direcciones de loopback, privadas o de enlace local: `127.0.0.1`, `10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`, `169.254.x.x`, `[::1]`, `fc00::/7` y `fe80::/10`. Una IP **pública**, como `203.0.113.5` o `[2606:4700::1111]`, también exige HTTPS.

### Extensiones de navegador {#browser-extensions}

Una extensión llama a la API desde su propio origen. Añádalo a la misma lista:

- `chrome-extension://abcdefghijklmnopabcdefghijklmnop` — una extensión de Chrome o Edge, por su id de 32 letras. Cada tienda da a su extensión un id propio, así que añada una entrada por tienda.
- `moz-extension://*` — todas las extensiones de Firefox. Firefox da a cada instalación una dirección aleatoria, así que la clave no se puede limitar solo a la suya.

No incluya la dirección de la API en `host_permissions`. Con ese permiso, Chrome no envía `Origin` en las solicitudes `GET` y una clave restringida responde `403`. Las cabeceras CORS de la API ya permiten las llamadas de extensiones.

## Android: aplicaciones admitidas

Añada el **nombre de paquete** y las **huellas del certificado de firma** de la aplicación. Obtenga las huellas con `keytool`:

```bash
keytool -list -v -keystore my-release.keystore -alias my-alias
keytool -list -printcert -file cert.pem
```

Copie SHA-256 y, si desea, SHA-1. Los dos puntos y espacios se eliminan automáticamente.

:::tip Añada ambos certificados
Si distribuye por Google Play, añada el certificado de su **clave de carga** y el certificado de **Play App Signing** (Play Console → su aplicación → Test and release → App integrity). Google vuelve a firmar la aplicación, por lo que las instalaciones reales presentan el certificado de Play.
:::

Se admite una entrada con solo el paquete, sin huellas, pero es más débil: cualquier aplicación que declare ese paquete podría coincidir. El panel lo señala.

## iOS: aplicaciones admitidas

Añada el **bundle ID** de la aplicación, como `com.example.app`. Deje vacío el ID del equipo: el plugin actualmente no envía `X-Ios-Team-Id`.

## Versión mínima del plugin

Las restricciones de Android e iOS dependen de encabezados de identidad presentes desde **native-update 3.2.0**. Un binario anterior no los envía y quedará **bloqueado** por una restricción de esas plataformas hasta que lo reconstruya con 3.2.0 o posterior. Las restricciones de origen web funcionan con cualquier versión.

El plugin adjunta los encabezados automáticamente al consultar. Si usted implementa su propia solicitud HTTP, obtenga antes la identidad:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
// id = { platform, packageName?, certSha256?, certSha1?, bundleId? }
const headers: Record<string, string> = { 'X-API-Key': apiKey };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

## Alcance de la protección

- La comprobación del origen web la impone el navegador y JavaScript de la página no puede falsificar su encabezado.
- Los encabezados de identidad de Android e iOS **los declara el cliente**; no son una atestación criptográfica. Limitan el uso casual de una clave y el abuso de cuota, pero alguien decidido puede repetirlos con `curl`. Para atestación fuerte, añada por su cuenta Play Integrity o App Attest.
- Una respuesta bloqueada no expone la lista permitida. Solo muestra `API_KEY_RESTRICTED` y el origen o paquete observado en esa solicitud.

## Verificación

Tras guardar, la tabla de claves muestra un resumen como `2 origins · 1 Android · 1 iOS` en lugar del distintivo **Sin restricciones**. También aparece un contador de **Solicitudes bloqueadas** cuando se rechaza alguna. Publique un binario con plugin 3.2.0 o posterior, compruebe que su aplicación real todavía consulta y que una llamada `curl` de un origen o aplicación no permitidos recibe `403`.
