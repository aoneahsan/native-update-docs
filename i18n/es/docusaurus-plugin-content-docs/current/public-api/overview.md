---
sidebar_position: 1
title: API pública — Descripción general
description: Administra aplicaciones, paquetes y publicaciones por HTTP con un token de acceso personal. Publica desde CI, un script o un agente de IA con las mismas funciones del panel.
keywords: [api pública de native update, token de acceso, api de publicación ota, ci para capacitor, api rest de native update]
last_update:
  date: 2026-12-08
  author: Equipo de Native Update
---

# API pública de administración

Todo lo que hace desde el panel —crear y configurar aplicaciones, emitir y renovar claves de API, administrar una clave de firma, subir y publicar paquetes, promoverlos entre canales, ajustar una distribución gradual y guardar copias de un almacén de claves— también está disponible mediante una API HTTP. Así puede gestionar todo el ciclo de vida de una aplicación desde CI, un script o un agente de IA.

**URL base:** `https://nativeupdatebe.aoneahsan.com/api/public/v1`

## Tokens de acceso y claves de API de aplicación

La plataforma tiene dos tipos de credenciales. Autentican operaciones distintas y no son intercambiables.

| | Clave de API de aplicación | Token de acceso |
|---|---|---|
| Prefijo | `nu_app_…` | `nu_pat_…` |
| Pertenece a | Una aplicación | Su cuenta |
| Lo usa | El plugin dentro de la aplicación | Usted, CI, scripts y agentes |
| Rutas | `/api/v1/updates/check` | `/api/public/v1/*` |
| Puede limitarse a un cliente | Sí: [restricciones de origen, paquete o identificador](/backend/api-contract) | No |
| Puede incluirse en una aplicación o un navegador | Sí, una vez restringida | **Nunca** |

Un token de acceso no tiene restricciones de origen. Quien lo posea puede administrar las aplicaciones a las que tenga acceso. Guárdalo como secreto de CI o variable de entorno en el servidor. Nunca lo incluya en un repositorio ni lo envíe desde un navegador.

:::warning La API pública no envía cabeceras CORS
Los navegadores no pueden llamar a `/api/public/v1` desde otro origen. Es intencional: si un token llega al navegador, ya se ha expuesto. Llama a esta API desde un servidor, una CLI o CI.
:::

## Crear un token

1. Abre el panel → **Tokens de acceso** (en el área para desarrolladores) → **Nuevo token**.
2. Dale un nombre que indique dónde se usará (`GitHub Actions — aplicación móvil`).
3. **Elige su alcance.** Marca las aplicaciones que puede administrar o activa **Todas las aplicaciones** para incluir todas las que posee, tanto las actuales como las que cree después. Un token limitado no puede acceder a ninguna otra.
4. Deja desactivados los permisos de **eliminación** (paquetes, aplicaciones y claves) salvo que los necesite. Las demás operaciones —lectura, carga, publicación, promoción, distribución gradual, emisión de claves, renovación de la clave de firma y copia del almacén de claves— están siempre permitidas.

Puede volver a mostrar el token desde esa página durante los 10 minutos posteriores a un inicio de sesión. Si tiene activada la verificación en dos pasos, también necesitarás un código de su aplicación de autenticación. Consulta la [regla de los 10 minutos](/developers/access-tokens#ten-minute-rule). La opción **Renovar** genera un secreto nuevo e invalida el anterior de inmediato. Si el token se emitió antes de que existiera el almacenamiento recuperable, no hay una copia que mostrar: renuévalo y guarda el nuevo secreto.

:::note Los tokens de acceso se administran solo en el panel
La creación, renovación y eliminación de tokens no tienen endpoint en esta API. Un token filtrado no puede crear otro token ni ampliar su propio alcance.
:::

## Alcance

Un token solo puede acceder a las aplicaciones marcadas o, si se creó con **Todas las aplicaciones**, a todas las que posee, incluidas las que cree después. `GET /token` indica esta configuración con `all_apps: true | false`.

Cualquier recurso fuera de su alcance —una aplicación de otra persona, una aplicación tuya no marcada o un identificador inexistente— devuelve **404**, nunca 403. Así la respuesta no revela si existe un recurso al que no tiene acceso. Si recibe un 404 para un identificador que sabe válido, comprueba primero el alcance del token:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Cuando crea una aplicación con un token de alcance limitado, la aplicación se **añade automáticamente** a ese token. Puede administrarla enseguida sin cambiar permisos en el panel.

## Permisos

Todo token válido puede **administrar** las aplicaciones a su alcance: consultar aplicaciones, paquetes, claves y la clave de firma; crear y editar aplicaciones; emitir, renovar y restringir claves de API; crear y renovar claves de firma; subir, publicar, promover y distribuir paquetes gradualmente; y subir o descargar una copia del almacén de claves. Estos permisos están implícitos.

Los tres permisos de **eliminación** son independientes y están desactivados por defecto. Así, un token de CI filtrado puede publicar una versión, pero no borrar el historial ni una aplicación:

| Permiso | Protege |
|---|---|
| `builds.delete` | `DELETE …/builds/{build}` |
| `apps.delete` | `DELETE …/apps/{app}` (también elimina sus paquetes y claves) |
| `keys.delete` | `DELETE …/api-keys/{key}` |

Sin el permiso correspondiente, estas operaciones responden `403 TOKEN_PERMISSION_DENIED`. El campo `details.required_permission` indica cuál falta.

## Formato de respuesta

Las respuestas correctas contienen un objeto `data`. Las listas añaden `meta` y `links` de Laravel:

```json
{ "data": [ { "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 } }
```

Las listas devuelven 20 elementos por página. `?per_page=` permite hasta 50.

Los errores siguen siempre este formato:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

En los scripts, consulta `code`. Muestra `message` a las personas: explica cómo resolver el error.

## Límites de solicitudes

| Alcance | Límite |
|---|---|
| Cada endpoint | 120 solicitudes por minuto |
| Cargas | 30 por hora |

Al superar cualquiera de los límites, la API responde **429** con una cabecera `Retry-After`.

## Siguientes pasos

- [Endpoints](/public-api/endpoints): todas las rutas, con ejemplos de curl.
- [Trabajos en cola](/public-api/async-jobs): por qué las cargas responden 202 y cómo saber cuándo termina el trabajo.
- [Especificación OpenAPI](https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json): versión legible por máquina. El backend también sirve el documento que genera a partir de sus propias rutas en [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json).
- [Área para desarrolladores](/developers): tokens de acceso, aplicaciones de IA mediante MCP, webhooks y verificación en dos pasos.
- [Guía de integración de IA](/ai-integration): referencia resumida para agentes de programación.
