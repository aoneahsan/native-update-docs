---
sidebar_position: 8
title: monitor — Consultar estadísticas desde la terminal
description: native-update monitor consulta /api/stats cada cinco segundos y muestra la versión, el canal, las descargas y la actividad reciente.
keywords: [native-update monitor, ota deployment dashboard, capacitor update stats cli, native-update terminal dashboard]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — Consultar estadísticas desde la terminal

**`native-update monitor` consulta `/api/stats` de su backend cada cinco segundos.** Muestra versión y canal actuales, descargas totales y del día, instalaciones activas y actividad reciente. Solo hace solicitudes HTTP `GET` y escribe en la terminal; se detiene con `Ctrl+C`.

## Sintaxis y opciones

```bash
npx native-update monitor --server <url> [options]
```

| Opción | Obligatoria | Predeterminado | Función |
|---|---|---|---|
| `-s, --server <url>` | Sí | Ninguno | URL base; el CLI añade `/api/stats` y consulta cada cinco segundos. |
| `-k, --key <key>` | No | Ninguno | Envía `Authorization: Bearer <key>` si el servidor protege la ruta. |
| `-h, --help` | No | — | Muestra la ayuda. |

## Ejemplos

```bash
npx native-update monitor --server http://localhost:3000

npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

El servidor incluido en `native-update server start` **no implementa** `/api/stats`; `monitor` está pensado para otro backend que sí la exponga. Solo envía el encabezado de autorización cuando pasa `--key`.

## Datos mostrados

En cada respuesta correcta, el CLI limpia la terminal y presenta un panel con la hora, última versión, canal, descargas totales y del día, instalaciones activas y actividades recientes. Los valores proceden directamente de su backend. Una respuesta de ejemplo:

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

Todos los campos son opcionales; los ausentes aparecen como `N/A` o `0`. Un backend de producción que quiera ofrecer esta función debe implementar la ruta además del contrato de actualización.

## Frecuencia y fallos

La primera consulta ocurre inmediatamente y, en un servidor sano, el panel aparece en torno a un segundo después. La frecuencia posterior es fija: cinco segundos, sin opción para cambiarla. Los fallos muestran `Failed to fetch stats (N/5): <reason>`; una respuesta correcta reinicia el contador. Tras **cinco fallos consecutivos**, imprime `Giving up after 5 consecutive failures.` y termina con código `1`. `SIGINT` y `SIGTERM` detienen el indicador y el intervalo antes de terminar con `0`.

| Error | Motivo | Acción |
|---|---|---|
| `--server URL is required` | Falta la URL. | Pase `--server https://your-backend.example.com`. |
| `fetch failed` | Red, DNS, servidor o TLS. | Compruebe la URL con `curl` desde la misma máquina. |
| `Server returned 401` | Falta `--key` o la clave es incorrecta. | Proporcione la clave aceptada por ese backend. |
| `Server returned 404` | El backend no expone `/api/stats`. | Implemente la ruta o no use `monitor`. |
| `Server returned 500` | Fallo del backend. | Revise sus registros. |
| Cinco fallos seguidos | No hubo recuperación. | Corrija el motivo y vuelva a ejecutar el comando. |

## Límites

El CLI consulta cada cinco segundos; no usa webhooks ni SSE, de modo que las cifras pueden tener hasta cinco segundos de retraso. Solo consulta `/api/stats`; no puede cambiar la ruta ni filtrar por canal desde el CLI. Para estadísticas de un canal concreto, el backend debe ofrecer el filtro. `NO_COLOR=1` quita los colores; no existe modo sin interfaz interactiva porque se usa `console.clear()` entre consultas. Para registrar cifras, consulte la ruta directamente con `curl` desde su propio sistema de operaciones.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
