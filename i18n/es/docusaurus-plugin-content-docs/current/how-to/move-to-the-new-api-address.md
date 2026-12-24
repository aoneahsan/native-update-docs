---
sidebar_position: 9
title: "Pasar a la nueva dirección de la API"
description: "El servidor de Native Update está ahora en api.nativeupdate.com y la dirección anterior sigue respondiendo. Qué cambiar en tu app, tus scripts y tus apps de IA, y cuándo."
keywords: [dirección api native-update, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# Pasar a la nueva dirección de la API

El 24 de diciembre de 2026 nuestro servidor pasó a `https://api.nativeupdate.com`. La dirección anterior, `https://nativeupdatebe.aoneahsan.com`, sigue respondiendo a todas las peticiones, así que una app que publicaste el año pasado recibe hoy sus actualizaciones.

Algún día queremos apagar la antigua. Solo lo haremos después de un mes entero sin que nadie la use, y tu panel te avisa si algo tuyo todavía lo hace.

## Qué cambia y qué no

| Dónde se configura | Antes | Ahora |
|---|---|---|
| `serverUrl` en tu app | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, si lo usas | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` o `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| API de gestión | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| Apps de IA (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

Los ID de app, las claves de API, los tokens de acceso y las claves de firma siguen igual. Tus webhooks también: somos nosotros quienes te llamamos, y la firma se hace de la misma forma.

## Tu app

Cambia `serverUrl`. Si usas `allowedHosts`, cámbialo en la misma versión, porque los paquetes se descargan desde la dirección a la que llama tu app.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

Publícalo en tu próxima versión de la tienda o envíalo como actualización en vivo. En ese caso, haz que se aplique en el siguiente inicio y no a mitad de sesión: la configuración queda bloqueada en cuanto se ejecuta `initialize()`.

Quien no actualice seguirá en la dirección antigua, y le seguirá funcionando.

## Scripts y la CLI

Si nunca indicaste un servidor, actualiza `native-update` y listo: la CLI ya usa la dirección nueva por defecto. Si lo indicaste, cambia `NATIVE_UPDATE_SERVER` o `--server`. Mientras apunte a la antigua, la CLI escribe una línea en stderr, de modo que la salida que procesas no cambia.

## Apps de IA

Quita Native Update de Claude, ChatGPT o Cursor y vuelve a añadirlo con la dirección nueva. Los pasos de cada una están en [Conectar una app de IA](../developers/assistants.md).

## ¿Cómo sé que ha funcionado?

Cada respuesta de la dirección antigua lleva una cabecera `Deprecation` y un `Link` a la misma ruta en la nueva. La nueva no envía ninguna de las dos.
