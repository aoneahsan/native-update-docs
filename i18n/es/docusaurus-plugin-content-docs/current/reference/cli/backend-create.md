---
sidebar_position: 9
title: backend create — Generar un servidor de actualizaciones Express propio
description: native-update backend create express genera un servidor Express pequeño que responde a la consulta de actualizaciones del plugin, firma cada bundle que usted sube y lo entrega a los dispositivos detrás de su proxy HTTPS.
keywords: [native-update backend create, servidor OTA propio, servidor de actualizaciones Capacitor, servidor Express native-update, consulta v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — Generar un servidor de actualizaciones Express propio

**`native-update backend create express` genera un servidor Node.js pequeño que responde a la consulta de actualizaciones del plugin (`GET /v1/updates/check`), firma con su clave privada cada bundle que usted sube y entrega el ZIP a los dispositivos.** Atiende una aplicación con una sola clave de dispositivo, guarda los bundles en disco con un índice JSON y funciona detrás de su propio proxy inverso HTTPS. Desde la versión 5.0.4 es el mismo código que `example-apps/node-express` en el repositorio del paquete; una prueba hace fallar la compilación del paquete si los dos llegan a diferir.

No incluye cuentas, panel, porcentajes de despliegue, parches delta ni almacenamiento de objetos. Todo eso lo ofrece el servicio alojado [Native Update](/backend/overview).

## Sintaxis

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## Argumentos y opciones

| Argumento u opción | Valor predeterminado | Descripción |
|---|---|---|
| `<type>` | — | `express`, la única plantilla. |
| `-o, --output <dir>` | `./native-update-backend` | Directorio que se crea. Si ya existe, el comando termina con código de salida `1` y no sobrescribe nada. |
| `-h, --help` | — | Muestra la ayuda y termina. |

## Qué genera

```
native-update-backend/
├── server.js        # el servidor completo
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # cada ajuste que lee el servidor
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # instalación y comandos de carga y consulta
```

## Rutas

| Ruta | Quién la llama | Qué hace |
|---|---|---|
| `GET /v1/updates/check?channel=production` | el plugin | Exige `X-API-Key` y `X-Device-ID`, y lee `X-Current-Version`. Ofrece el bundle activo más reciente del canal solo si es más nuevo que la versión del dispositivo. |
| `GET /v1/bundles/:id/download` | el plugin | Envía el ZIP del bundle. |
| `POST /api/bundles/upload` | usted, con `X-Admin-Key` | Recibe un ZIP de hasta 100 MB con una versión semántica, calcula su suma SHA-256 y firma los bytes exactos con RSA-SHA256. |
| `GET /api/bundles` | usted, con `X-Admin-Key` | Lista todas las cargas. |
| `GET /api/health` | su monitoreo | Responde `{ "status": "ok" }`. |

Una oferta incluye `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` y `releaseNotes`, los campos que describe el [contrato de la API](/backend/api-contract).

## Configuración

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

Complete `.env`:

| Ajuste | Valor |
|---|---|
| `PUBLIC_BASE_URL` | El origen HTTPS de su proxy, por ejemplo `https://updates.example.com`. Las URL de descarga se construyen a partir de él. |
| `API_KEY` | Un valor aleatorio largo. La aplicación lo envía como `X-API-Key`. |
| `ADMIN_KEY` | Otro valor aleatorio largo, distinto del anterior, para las cargas y la lista. |
| `SIGNING_PRIVATE_KEY_FILE` | El archivo `private-….pem` que escribió `keys generate`. |
| `PORT`, `HOST` | Dónde encuentra el proxy al proceso: `3000` y `127.0.0.1` de forma predeterminada. Use `HOST=0.0.0.0` solo cuando el proxy se ejecute en otro contenedor. |

Después ejecute `npm start`. Si falta un valor obligatorio, o si `PUBLIC_BASE_URL` no es HTTPS, el servidor se detiene de inmediato e indica qué falla. El plugin rechaza HTTP sin cifrar, incluso en localhost, así que los dispositivos siempre llegan al servidor a través del proxy.

## Subir una versión y consultarla

```bash
npx native-update bundle create ./www --version 1.1.0
# Use la ruta "File:" que imprime, por ejemplo:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

La consulta responde `available: true` con los campos anteriores. Un dispositivo que ya está en `1.1.0`, o una consulta en otro canal, recibe `available: false`.

## Conectar la aplicación

Incluya la clave pública correspondiente en la aplicación y configure el plugin una sola vez. `serverUrl` es el valor de `PUBLIC_BASE_URL`, y `apiKey` es `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## Respuestas que no son una oferta

| Estado | Cuerpo | Cuándo |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | Una consulta sin `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | Una consulta con otra clave. Las claves se comparan en tiempo constante. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | Una consulta sin `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | Una carga o una lista sin la clave de administración. |
| `400` | el motivo, por ejemplo `Only ZIP bundles are accepted` | Una carga que no es un único ZIP o que no trae una versión semántica. |
| `413` | `Bundle exceeds the 100 MB limit` | Un bundle de más de 100 MB. |
| `404` | `Bundle not found` | Un identificador de bundle desconocido. Un identificador conocido cuyo archivo ya no está en disco responde `Not Found`. |

## Antes de confiar en él

- Ejecute una sola instancia. Dos procesos que escriben `metadata.json` a la vez pueden perder una carga.
- Haga copias de seguridad de `bundles/` y `metadata.json`. El `.gitignore` los deja fuera de git, junto con `.env` y `keys/`.
- La clave privada se queda en el servidor. Quien la tenga puede firmar un bundle que su aplicación aceptará.
- Todos los dispositivos comparten la misma `API_KEY`, y una URL de descarga funciona para cualquiera que la tenga. La página [Servidor de referencia con Node y Express](/backend/node-express-minimal) enumera lo que añade un despliegue más grande.

## Antes de la versión 5.0.4

Hasta la versión 5.0.3, el comando generaba puntos de partida para Express, Firebase y Vercel que nunca respondían a la consulta de actualizaciones del plugin, y `--with-monitoring` y `--with-admin` añadían rutas que devolvían cifras inventadas. La versión 5.0.4 reemplazó la plantilla Express por el servidor funcional de esta página y retiró lo demás:

| Retirado | Qué hace ahora |
|---|---|
| `backend create firebase`, `backend create vercel` | Termina con código de salida `1` y remite a `backend create express` o al servicio alojado. |
| `--with-monitoring`, `--with-admin` | Muestra un aviso y no cambia nada. |

## Errores comunes

| Mensaje | Causa | Solución |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | El directorio de salida ya existe. | Indique otro `--output`. |
| `The firebase template was retired in 5.0.4: …` | Un tipo retirado (`firebase` o `vercel`). | Use `express` o el servicio alojado. |
| `Unknown backend type "<type>". The one template is express.` | Cualquier otro tipo. | Use `express`. |
| `Could not write the server: <message>` | Un error del sistema de archivos, como un permiso denegado o un disco lleno. | Corrija la causa y vuelva a ejecutarlo. |

El código de salida es `1` en cada uno de estos casos y `0` cuando todo sale bien.

## Lo que imprime al terminar

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
