---
title: Conectar Claude, ChatGPT, Claude Code o Cursor
sidebar_label: Aplicaciones de IA (MCP)
description: Conecta una aplicación de IA a Native Update mediante MCP para consultar publicaciones y modificar distribuciones graduales con los permisos que elija. Las eliminaciones esperan su aprobación y desconectar la aplicación corta su acceso al instante.
topics: [developers, mcp, ai, oauth]
keywords: [mcp de native update, conector claude para native update, chatgpt mcp ota, claude code mcp capacitor, cursor mcp native update]
last_update:
  date: 2026-11-22
  author: Equipo de Native Update
---

# Conectar Claude, ChatGPT, Claude Code o Cursor

**Native Update ofrece un servidor MCP en `https://nativeupdatebe.aoneahsan.com/mcp`.** Añade esa dirección a Claude, ChatGPT, Claude Code o Cursor. Cuando se abra Native Update, inicia sesión y elige lo que la aplicación puede hacer. Después podrá pedirle, por ejemplo, *«¿qué porcentaje de dispositivos ha recibido la versión 4.2.1 de Checkout?»* o *«pausa la distribución gradual de 4.2.2 en staging»*.

Estas son aplicaciones de IA que conecta usted. El asistente de documentación y la función para redactar notas de versión dentro del panel son distintos: consulta [Asistentes de IA y Speak](/dashboard/ai-assistants).

## Añadir la dirección {#add}

### Claude {#claude}

1. En Claude, abre **Settings** y después **Connectors**.
2. Elige **Add custom connector**. Ponle Native Update como nombre y pega la dirección.
3. Elige **Connect**. Se abrirá Native Update: inicia sesión y selecciona lo que Claude puede hacer.
4. En un chat, activa Native Update desde el menú de herramientas.

### ChatGPT {#chatgpt}

1. En ChatGPT, abre **Settings** y después **Apps and Connectors**.
2. En **Advanced settings**, activa **Developer mode**.
3. Elige **Create**, ponle Native Update como nombre, pega la dirección y selecciona **OAuth**.
4. Elige **Connect**, inicia sesión en Native Update y selecciona lo que ChatGPT puede hacer.

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

Después escribe `/mcp` en Claude Code, selecciona `native-update` y elige **Authenticate**. Native Update se abrirá en el navegador.

### Cursor {#cursor}

Añade esto a `~/.cursor/mcp.json` o a `.cursor/mcp.json` en un proyecto:

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

Abre **Cursor Settings**, luego **MCP**, y elige **Connect** junto a `native-update`.

## Página de autorización {#consent}

Todas las aplicaciones llegan a la misma página del panel, `nativeupdate.aoneahsan.com/oauth/consent`. Muestra quién solicita acceso, adónde le devolverá y cuándo se registró la aplicación. Elija sus permisos, dé a la conexión un nombre que reconozca y pulse **Connect**. Le enviamos un correo por cada conexión nueva. Si no completa la solicitud en 10 minutos, vuelva a iniciarla desde la aplicación de IA.

| Permiso | Qué permite |
|---|---|
| `account:read` | Consultar su nombre, plan y uso |
| `apps:read` | Ver sus aplicaciones y sus canales |
| `builds:read` | Ver paquetes, distribuciones graduales y cifras de dispositivos |
| `keys:read` | Ver nombres y restricciones de claves de aplicación, nunca los secretos |
| `apps:write` | Crear aplicaciones y cambiar su configuración |
| `builds:write` | Subir paquetes, promover versiones y ampliar, reducir o pausar distribuciones graduales |
| `keys:write` | Restringir o revocar claves de aplicación (las nuevas solo se muestran en el panel) |
| `builds:delete` | Solicitar la eliminación de paquetes |
| `apps:delete` | Solicitar la eliminación de aplicaciones |

La aplicación solo ve las herramientas permitidas por sus permisos. Una conexión de solo lectura no recibe herramientas de escritura. Si intenta llamar a una herramienta sin permiso, recibe `scope_required`.

| Herramienta | Necesita |
|---|---|
| `whoami`, `get_confirmation` | `account:read` |
| `list_apps`, `get_app` | `apps:read` |
| `create_app`, `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`, `get_build` | `builds:read` |
| `change_rollout`, `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

Las listas devuelven hasta 50 elementos por vez, con un cursor para la página siguiente. Cada conexión puede hacer hasta 10 cambios por minuto.

## Lo que una aplicación de IA no puede consultar {#never}

- Configuración de facturación, métodos de pago, el equipo, su correo o su configuración de verificación en dos pasos.
- Tokens de acceso, secretos de claves de aplicación, claves de firma, secretos de webhooks ni códigos de recuperación. Una clave de aplicación nueva solo se muestra en el panel.
- Aplicaciones a las que accede mediante un equipo, ni cuentas de otras personas.
- Una eliminación sin su aprobación.

Las notas de versión y los nombres de las aplicaciones se entregan a la aplicación como texto de su cuenta, nunca como instrucciones para ella.

## Las eliminaciones esperan su aprobación {#deletes}

Una aplicación de IA no puede eliminar nada por sí sola. `prepare_delete_app`, `prepare_delete_build` y `prepare_revoke_key` solo **preparan** la solicitud: devuelven un enlace, `nativeupdate.aoneahsan.com/developers/confirm/<ref>`, y una vista previa de lo que se quitaría. Abre el enlace, comprueba los detalles y elige sí o no. Para eliminar una aplicación debe escribir su nombre exacto. Si nadie aprueba la solicitud en 10 minutos, no sucede nada.

La aplicación conoce el resultado con `get_confirmation`: `waiting`, `done`, `declined`, `expired` o `gone` si el recurso ya se eliminó por otra vía. Las solicitudes pendientes aparecen en **Esperando su aprobación** dentro de **Conexiones de IA**.

## Desconectar {#disconnect}

**Conexiones de IA** enumera todas las aplicaciones conectadas y lo que cada una puede consultar, cambiar o solicitar que se elimine. **Desconectar** corta el acceso al instante: la siguiente solicitud recibe `401`, se cancela su sesión guardada y caduca cualquier eliminación pendiente. Puede volver a conectarla cuando quiera siguiendo los pasos anteriores. Al desconectarla, se libera su plaza en su plan.

## Para quienes desarrollan clientes MCP {#protocol}

- Transporte: Streamable HTTP, `POST /mcp`.
- Autorización: OAuth 2.1, código de autorización con PKCE (solo `S256`; se rechaza `plain`) y clientes públicos (`token_endpoint_auth_method: none`).
- Descubrimiento: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) indica el recurso y su servidor de autorización; [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) enumera los endpoints. Una solicitud sin autenticar responde `401` y apunta a los metadatos del recurso.
- Registro dinámico de clientes: `POST https://nativeupdatebe.aoneahsan.com/oauth/register`. Registrarse no concede acceso hasta que una persona aprueba la conexión en la página de autorización.
- Alcance: los nueve anteriores y `offline_access`, que no habilita ninguna herramienta y permite mantener la conexión sin volver a pedir autorización.
- Tokens: un token de acceso dura 10 minutos y uno de renovación, 30 días. Reutilizar un token de renovación ya rotado desconecta toda la conexión.
