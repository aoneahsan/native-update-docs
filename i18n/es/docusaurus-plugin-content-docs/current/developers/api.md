---
title: API pública de gestión
sidebar_label: La API
description: Dirección de la API pública de Native Update, autenticación, límites y documento OpenAPI 3.1 generado por el backend.
topics: [desarrolladores, api, openapi]
keywords: [api de native-update, openapi, api/public/v1, api para actualizaciones ota]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# API pública de gestión

**La API de `https://nativeupdatebe.aoneahsan.com/api/public/v1` permite operar sus propias aplicaciones igual que el panel:** crear y editar aplicaciones, subir paquetes, publicar y promover versiones, distribuirlas gradualmente, crear y restringir claves de aplicación, gestionar la clave de firma y guardar una copia del almacén de claves. Cada petición lleva un [token de acceso](./access-tokens.md):

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

La guía detallada está en la sección de API pública:

- [Visión general](../public-api/overview.md): permisos, formato de respuestas y errores, límites de peticiones.
- [Endpoints](../public-api/endpoints.md): cada ruta con un ejemplo de `curl`.
- [Trabajos en cola](../public-api/async-jobs.md): por qué una subida responde `202` y cómo seguir el trabajo.

## Documento OpenAPI {#openapi}

El backend genera un documento OpenAPI 3.1 a partir de su lista de rutas. Una prueba de contrato detecta si alguna ruta y el documento dejan de coincidir. Los archivos son públicos y no requieren token:

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json): para un generador de clientes, Postman o un asistente de programación.
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md): las mismas operaciones en Markdown, para leerlas o incluirlas en una consulta.

Cada operación de eliminación indica el permiso opcional que necesita. Así, un programa puede saber antes de llamar si recibirá `403 TOKEN_PERMISSION_DENIED`.

## Límites {#limits}

- **Por minuto:** 120 peticiones por endpoint y 30 subidas por hora. Si supera un límite, recibe `429` con `Retry-After`.
- **Por día:** el número de peticiones diarias de su plan, contado por cuenta y restablecido a las 00:00 UTC. El área Desarrolladores muestra el consumo de hoy; cuando llega al límite recibe `429` hasta el restablecimiento.

## Errores {#errors}

Todas las operaciones devuelven los errores con la misma estructura. En código, lee `code`; a una persona puede mostrarle `message`, que explica qué hacer.

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

La API pública no envía encabezados CORS deliberadamente. No debe llamarse desde el navegador: si un token llega al navegador, ya quedó expuesto.
