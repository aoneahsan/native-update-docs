---
title: Tokens de acceso y claves de aplicación
sidebar_label: Tokens de acceso
description: Las claves nu_app_ incluidas en la aplicación consultan actualizaciones. Los tokens nu_pat_ administran sus aplicaciones desde CI o un servidor y deben permanecer privados.
topics: [desarrolladores, api, tokens de acceso, claves de aplicación, seguridad]
keywords: [token nu_pat_, clave nu_app_, token de acceso native update, clave api native update, token ci para ota capacitor]
last_update:
  date: 2026-11-22
  author: Equipo de Native Update
---

# Tokens de acceso y claves de aplicación

**Native Update usa dos credenciales con funciones distintas.** Una clave de aplicación (`nu_app_…`) pertenece a una aplicación y se incluye en ella para que el plugin consulte actualizaciones. Un token de acceso (`nu_pat_…`) le pertenece a usted y administra sus aplicaciones mediante la [API pública de gestión](/developers/api) desde CI, un script o un servidor.

| | Clave de aplicación | Token de acceso |
|---|---|---|
| Prefijo | `nu_app_…` | `nu_pat_…` |
| Pertenece a | Una aplicación | Su cuenta |
| Lo usa | El plugin dentro de la aplicación | CI, scripts o su servidor |
| Llama a | `/api/v1/updates/check` y otras rutas del dispositivo | `/api/public/v1/*` |
| Admite restricciones por cliente | Sí: [orígenes web, paquete y certificado de Android, identificador de iOS](/how-to/restrict-api-keys) | No |
| Puede incluirse en una aplicación o navegador | Sí, después de restringirla | Nunca |

## Crear un token de acceso {#make}

1. En el panel, abre **Tokens de acceso** en el área de desarrolladores y elige **Nuevo token**.
2. Ponle un nombre que identifique dónde lo usará, por ejemplo `CI — aplicación de pedidos`.
3. Selecciona las aplicaciones que podrá administrar, o activa **Todas las aplicaciones** para incluir las actuales y futuras de su cuenta.
4. Deja desactivados los permisos de eliminación salvo que el trabajo necesite borrar elementos. Consulta [Permisos de eliminación](#delete-permissions).
5. Copie el token en los secretos de CI. Le enviaremos un correo que confirma su creación.

Como el token aparece en pantalla al crearlo, necesita haber iniciado sesión en los últimos diez minutos. Si tiene [el segundo paso](/developers/two-step-sign-in) activado, también necesita un código de su autenticador.

## Alcance de un token {#reach}

El token llega a las aplicaciones **de su propiedad**. Las aplicaciones en las que colabora mediante un equipo quedan fuera: su propietario debe crear el token. Una aplicación fuera de su alcance responde `404`, nunca `403`, para que nadie pueda averiguar si existe. `GET /token` indica a un script el alcance exacto:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Un token puede leer, crear y editar aplicaciones; subir, publicar, promover y desplegar gradualmente compilaciones; crear, rotar y restringir claves de aplicación; administrar claves de firma y guardar copias de un almacén de claves. Los tokens se crean, rotan y eliminan desde el panel. Ningún token puede crear otro.

## Permisos de eliminación {#delete-permissions}

Tres permisos están desactivados hasta que los marque. Así, un token de CI filtrado puede publicar una versión, pero no borrarla:

| Permiso | Permite |
|---|---|
| `builds.delete` | `DELETE /apps/{app}/builds/{build}` |
| `apps.delete` | `DELETE /apps/{app}`, junto con sus compilaciones y claves |
| `keys.delete` | `DELETE /apps/{app}/api-keys/{key}` |

Sin el permiso correspondiente, la eliminación responde `403` con el código `TOKEN_PERMISSION_DENIED`; `details.required_permission` indica cuál falta.

## Volver a mostrar un secreto: diez minutos {#ten-minute-rule}

Puede volver a mostrar un token o una clave de aplicación desde el panel, sin tener que rotarlos. Native Update solo lo permite cuando:

- inició sesión con Google **en los últimos diez minutos**; y
- si el segundo paso está activado, introdujo un **código del autenticador** durante ese inicio de sesión.

Un navegador recordado no sustituye al código. Un código de recuperación permite entrar al panel, pero tampoco basta para mostrar un secreto. Si han pasado diez minutos, el panel le pide iniciar sesión otra vez y le devuelve a la misma página.

La regla también se aplica al crear o rotar un token y al añadir la dirección de un webhook, porque esas acciones muestran un secreto nuevo. Los tokens anteriores a la función de recuperación no tienen una copia que mostrar; rótalos y guarda el token nuevo.

## Rotar, revocar o eliminar {#rotate}

- **Rotar** genera un secreto nuevo. El anterior deja de funcionar de inmediato.
- **Revocar** desactiva el token de inmediato, pero conserva su registro para que puedas consultarlo.
- **Eliminar** borra el token. Un token revocado o eliminado libera su lugar en el plan.

Al rotar una clave de aplicación desde el panel o con `POST /apps/{app}/api-keys/{key}/rotate`, la respuesta incluye la clave nueva y la anterior deja de funcionar. Una clave revocada también deja de funcionar: las consultas de actualización que la usan reciben `401`. Para cambiar la clave de una aplicación publicada sin interrumpirla, crea una segunda clave, inclúyela en una publicación de la tienda y después revoca la primera.
