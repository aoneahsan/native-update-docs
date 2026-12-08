---
sidebar_position: 8
title: monitor — Leer las estadísticas una vez
description: "native-update monitor lee la ruta /api/stats de un backend que usted opera, muestra una vez la versión, el canal, las descargas, las instalaciones activas y la actividad reciente, y termina."
keywords: [native-update monitor, estadísticas de despliegue ota, estadísticas de actualizaciones capacitor, backend propio native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — Leer las estadísticas de su propio backend

**`native-update monitor` lee la ruta `/api/stats` de un backend que usted opera, muestra la versión y el canal actuales, las descargas totales y del día, las instalaciones activas y la actividad reciente, y termina.** Vuelva a ejecutarlo para obtener cifras nuevas.

Esa ruta la sirve usted, con el formato que se indica más abajo. El servicio alojado, `native-update server start` y las plantillas de `backend create` no tienen una ruta `/api/stats`; en el servicio alojado, el panel muestra estas cifras y se actualiza solo a medida que avanzan los paquetes y los trabajos.

El comando solo lee: una solicitud HTTP `GET`, la salida en su terminal, código de salida `0` si todo sale bien y `1` ante cualquier fallo.

## Sintaxis

```bash
npx native-update monitor --server <url> [options]
```

## Opciones

| Opción | Obligatoria | Predeterminado | Descripción |
|---|---|---|---|
| `-s, --server <url>` | **Sí** | — | URL base del backend. El comando añade `/api/stats`. |
| `-k, --key <key>` | No | — | Clave de API, enviada como `Authorization: Bearer <key>`. Necesaria si su backend protege `/api/stats`. |
| `-h, --help` | — | — | Muestra la ayuda y termina. |

## Ejemplos

### Un backend en su máquina

```bash
npx native-update monitor --server http://localhost:3000
```

### Un backend de producción protegido

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

El encabezado `Authorization: Bearer …` solo se envía cuando se pasa `--key`.

## Qué muestra

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

Las cifras, el canal y la actividad son los que devuelve su backend. El bloque de actividad reciente solo aparece cuando la lista tiene entradas.

## Formato de la respuesta de `/api/stats`

Todos los campos son opcionales: una versión ausente aparece como `N/A`, un canal ausente como `production` y un contador ausente como `0`.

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

## Por qué lee una sola vez

Hasta la versión 5.0.3, `monitor` volvía a consultar cada cinco segundos. Un temporizador llega tarde hasta en todo su intervalo y le cuesta a cada terminal abierta durante todo el día; por eso, desde la versión 5.0.4, el comando lee una sola vez. Si quiere cifras que cambien a medida que ocurren las publicaciones, el panel alojado vuelve a leer en el momento en que el servicio anuncia un cambio.

## Errores frecuentes

| Error | Causa | Solución |
|---|---|---|
| `Error: --server URL is required` | Falta `--server`. | Páselo: `--server https://your-backend.example.com`. |
| `<url> has no /api/stats route.` | El backend respondió 404. El servicio alojado, `server start` y las plantillas de `backend create` no tienen esa ruta. | Sirva la ruta desde su backend o use el panel alojado. |
| `Could not read the statistics: fetch failed` | Error de red, fallo de DNS, servidor inalcanzable o fallo de TLS. | Revise la URL; pruébela con `curl` desde la misma máquina. |
| `Could not read the statistics: the server answered 401` | El backend exige una clave y `--key` falta o es incorrecta. | Pase `--key <api-key>`. |
| `Could not read the statistics: the server answered 500` | Error del backend. | Revise los registros del backend. |

## Notas y límites

- **Una sola ruta.** El CLI solo lee `/api/stats`; ninguna opción cambia la ruta.
- **Sin filtros.** Para cifras por canal, su backend debe aceptar un filtro como `/api/stats?channel=staging`; el CLI no tiene opción `--channel`.
- **Color.** Defina `NO_COLOR=1` para una salida sin colores.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
