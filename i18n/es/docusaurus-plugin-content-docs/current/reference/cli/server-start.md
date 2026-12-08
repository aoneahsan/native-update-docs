---
sidebar_position: 7
title: server start — Servidor local de inspección
description: native-update server start permite inspeccionar bundles y metadatos con Express; no implementa el contrato de consulta para dispositivos v5.
keywords: [native-update server start, local ota dev server, capacitor update test server, native-update express dev]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — Servidor local de inspección

**`native-update server start` ejecuta un servidor Express pequeño para inspeccionar bundles y sus metadatos.** Las rutas `/api/latest` y `/bundles/<filename>` son para inspección mediante el CLI. El SDK v5 consulta `/v1/updates/check`, exige una clave API de aplicación y HTTPS para descargar en dispositivos nativos. Por eso este servidor **no sirve como `serverUrl` de un flujo de actualización en un dispositivo**.

Es una herramienta de desarrollo sin autenticación, límite de solicitudes, persistencia ni distribución gradual. Para servir dispositivos, use Native Update alojado o un servidor de producción que implemente el contrato.

## Sintaxis

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## Opciones

| Opción | Predeterminado | Función |
|---|---|---|
| `-p, --port <port>` | `3000` | Puerto de escucha; compruebe que esté libre. |
| `-d, --dir <dir>` | `./update-bundles` | Directorio de ZIP y metadatos JSON; coincide con la salida predeterminada de `bundle create`. |
| `--cors` | `true` | Permite CORS con `Access-Control-Allow-Origin: *`. Para desactivarlo, use `--no-cors`. |
| `-h, --help` | — | Muestra la ayuda. |

## Ejemplos

```bash
# Puerto 3000 y directorio ./update-bundles
npx native-update server start

# Otro puerto y directorio
npx native-update server start --port 8765 --dir ./releases
```

La salida predeterminada enumera `/api/latest?channel=production`, `/api/bundles`, `/bundles/<filename>` y `/health`, y advierte que el dispositivo v5 necesita un backend HTTPS con `/v1/updates/check`. Detenga el proceso con `Ctrl+C`.

Para inspeccionar un bundle local:

```bash
# Terminal 1: compilar, crear el bundle y servirlo
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: consultar los metadatos
curl 'http://localhost:3000/api/latest?channel=production'
```

## Rutas

| Método | Ruta | Resultado |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | Metadatos del bundle más reciente del canal, que por defecto es `production`. Añade `downloadUrl` hacia `/bundles/<filename>`; devuelve 404 si no hay bundle. |
| `GET` | `/api/bundles` | Lista de archivos `.zip` como `{ "bundles": ["bundle-…zip"] }`. |
| `GET` | `/bundles/<filename>` | ZIP sin procesar mediante `express.static`, sin firma ni autenticación. |
| `GET` | `/health` | `{ "status": "ok", "server": "native-update-dev" }`. |

### Respuesta de `/api/latest`

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

La estructura coincide con los archivos JSON de `bundle create`; el servidor añade `downloadUrl` al responder.

## Pruebas en dispositivos

Use el servicio alojado o un backend propio con HTTPS, metadatos firmados y el [contrato de API v5](/backend/api-contract). Este servidor local no cumple ese contrato. Además, un dispositivo móvil no llega a su computadora mediante la dirección `localhost` del propio dispositivo.

## Errores comunes

| Error | Motivo | Solución |
|---|---|---|
| `EADDRINUSE` en el puerto 3000 | Otro proceso usa el puerto. | Pase `--port <free port>` o detenga el proceso que lo ocupa. |
| `ENOENT` para `<dir>` en la primera solicitud | No existe el directorio. | Ejecute primero `bundle create` o indique la salida correcta. |
| `404 {"error":"No bundles found"}` | No hay metadatos JSON del canal solicitado. | Cree el bundle con el mismo `--channel`. |

## Límites del servidor

- No verifica firmas ni entrega la respuesta v5 de consulta firmada.
- No autentica: cualquiera que acceda a `http://<your-ip>:3000` puede solicitar archivos. Manténgalo en una red local confiable.
- No limita solicitudes, por lo que puede saturarse.
- No distribuye gradualmente: ofrece siempre el bundle más reciente del canal.
- No recopila estadísticas de descarga; use [`monitor`](./monitor.md) con un backend real.
- No ofrece HTTPS; un proxy TLS por sí solo tampoco añade `/v1/updates/check`.
- Solo conserva los archivos del disco: reiniciar no los borra, pero eliminar el directorio sí.

`Ctrl+C` detiene el servidor. El CLI no instala ningún manejador de señales para este comando, así que el comportamiento predeterminado de Node termina el proceso y libera el puerto.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
