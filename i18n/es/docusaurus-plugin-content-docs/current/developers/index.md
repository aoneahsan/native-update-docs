---
title: Native Update para desarrolladores
sidebar_label: Visión general
description: Gestiona aplicaciones, paquetes y distribuciones desde fuera del panel mediante tokens, la API, una aplicación de IA o webhooks.
topics: [desarrolladores, api, mcp, webhooks, dos pasos]
keywords: [api de native-update, mcp de native-update, webhooks, automatizar actualizaciones ota]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Native Update para desarrolladores

**Puede realizar desde un programa o una aplicación de IA las mismas operaciones de publicación que hace en el panel, y recibir un webhook cuando ocurren.** Sube un paquete desde CI, pregunta a una aplicación de IA cuánto se ha distribuido la versión 4.2.1 o envía un aviso a su equipo cuando falla una comprobación. Las tres opciones se configuran en el área **Desarrolladores** del panel: **Tokens de acceso**, **Conexiones de IA** y **Webhooks**.

Cada opción solo alcanza las aplicaciones de las que su cuenta es propietaria. Quedan fuera las aplicaciones en las que participa como miembro de un equipo; su propietario configura el acceso.

## Tres formas de conectar {#three-ways-in}

| Quiere | Utiliza | Consulta |
|---|---|---|
| Subir, publicar, promover o distribuir desde CI o un programa | Un token de acceso (`nu_pat_…`) y la API pública de gestión | [Tokens de acceso](/developers/access-tokens), [La API](/developers/api) |
| Preguntar por versiones a una aplicación de IA o pedirle que cambie una distribución | Una conexión de IA por MCP con los permisos que seleccione | [Aplicaciones de IA](/developers/assistants) |
| Recibir en su servidor los cambios de subidas, distribuciones y claves | Una dirección de webhook con un secreto de firma | [Webhooks](/developers/webhooks) |

## Protección de los tres canales {#guards}

- **Los secretos solo vuelven a mostrarse poco después de iniciar sesión.** Un token, una clave de aplicación o un secreto de firma se puede volver a ver durante diez minutos después de iniciar sesión con Google. Si activó el inicio de sesión en dos pasos, también necesita un código de la aplicación de autenticación. [Inicio de sesión en dos pasos](/developers/two-step-sign-in) explica ambos controles.
- **Eliminar requiere permiso expreso.** Un token no puede borrar nada si no le dio un permiso de eliminación. Una aplicación de IA solo puede solicitar la eliminación; usted la confirma en Native Update.
- **Cada canal tiene su propio límite en el plan.** El área Desarrolladores muestra el uso de tokens, peticiones diarias a la API (se restablecen a las 00:00 UTC), direcciones de webhook y conexiones de IA. Consulta las cifras de cada plan en la [página de precios](https://nativeupdate.aoneahsan.com/pricing/).

## Para herramientas automáticas {#machine-readable}

- Documento OpenAPI 3.1 generado por el backend: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) y su versión Markdown, [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md).
- Descubrimiento de MCP: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) y [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server).
- Cambios por fecha: [registro de cambios para desarrolladores](/developers/changelog).
