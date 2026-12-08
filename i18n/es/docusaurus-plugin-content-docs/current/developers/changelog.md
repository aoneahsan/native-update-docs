---
title: Registro de cambios para desarrolladores
sidebar_label: Cambios
description: Cambios de la API pública, el servidor MCP, los webhooks y el inicio de sesión en dos pasos de Native Update, del más reciente al más antiguo.
topics: [desarrolladores, cambios]
keywords: [cambios de la API de native-update, cambios de MCP, cambios de webhooks]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Registro de cambios para desarrolladores

**Cambios en las herramientas para desarrolladores, del más reciente al más antiguo.** Las versiones del plugin y de los SDK tienen su propio [registro de cambios](../changelog.md).

## 2026-11-22 {#2026-11-22}

- Un código de recuperación ahora valida solo el inicio de sesión en el que se usó. Permite abrir el panel y **Cambiar de teléfono**; para ver un secreto, generar nuevos códigos o entrar en el área de administración hace falta un código de la aplicación de autenticación.
- Un envío de webhook que falla de forma inesperada ahora registra el motivo en la entrega y se reintenta según el calendario habitual, en vez de quedarse con cero intentos.
- Cuando se rechaza una autorización MCP, la página de consentimiento muestra el error de OAuth.

## 2026-11-21 {#2026-11-21}

- **Servidor MCP** en `https://nativeupdatebe.aoneahsan.com/mcp` para Claude, ChatGPT, Claude Code y Cursor: OAuth 2.1 con PKCE `S256`, registro dinámico de clientes, una página de consentimiento en el panel con nueve permisos propios de Native Update y eliminaciones que requieren su confirmación. [Aplicaciones de IA](./assistants.md).
- **Webhooks** firmados según Standard Webhooks, con doce eventos de compilaciones, aplicaciones y claves, reintentos, pausa, historial de entregas y comprobación de direcciones para impedir acceso a redes privadas. [Webhooks](./webhooks.md).
- **Inicio de sesión en dos pasos** para todas las cuentas: aplicación de autenticación, diez códigos de recuperación y opción de recordar el navegador siete días, tanto en el panel como en Nova. [Inicio de sesión en dos pasos](./two-step-sign-in.md).
- **Regla de los diez minutos** para cada secreto: un token, una clave de aplicación o un secreto de firma de webhooks solo vuelve a mostrarse durante diez minutos tras iniciar sesión, con un código adicional si está activo el inicio de sesión en dos pasos. [Tokens de acceso](./access-tokens.md).
- Documento **OpenAPI 3.1** generado a partir de las rutas del backend para la API pública: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json). [La API](./api.md).
- Límites del plan para tokens de acceso, peticiones diarias a la API, direcciones de webhook y conexiones de IA, visibles en el área Desarrolladores.
