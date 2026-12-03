---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Notas de Native Update 3.4.0: ciclo completo de aplicaciones en la API pública de gestión, tokens con alcance all_apps y nuevos comandos de la CLI."
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0 se publicó en npm el 23 de julio de 2026. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [3.4.0] - 2026-07-23

### Añadido

- **Ciclo completo de aplicaciones en la API pública de gestión.** Además de las compilaciones, `/api/public/v1` ahora crea, modifica y elimina **aplicaciones**; gestiona sus **claves API** (listar, crear, rotar, mostrar, restringir, revocar, marcar como obsoletas y eliminar; el secreto solo aparece al crear, rotar o mostrar); gestiona la **clave de firma** (mostrar clave pública y huella, crear y rotar; la clave privada nunca sale del servidor); y guarda una **copia privada del almacén de claves** (subir y bajar un `.zip` de hasta 10 MB con visibilidad privada, entregado solo por la API, nunca por una URL pública). Un sistema de integración continua o un agente puede preparar y operar una aplicación de principio a fin sin el panel. La especificación para máquinas está en <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json> (versión 1.1.0), con una copia Markdown sin metadatos iniciales en `/raw/*.md`, indexada en `/raw/manifest.json`.
- **Alcance de token `all_apps`.** Un token de acceso puede abarcar **todas sus aplicaciones** — las existentes y las que cree después — en lugar de una lista fija. Si crea una aplicación con un token limitado a aplicaciones concretas, la nueva aplicación se añade automáticamente a él. `GET /token` informa sobre `all_apps`.
- **Dos permisos de eliminación opcionales.** Además de `builds.delete`, un token puede recibir `apps.delete` y `keys.delete`, ambos desactivados de forma predeterminada. El intento de eliminar una aplicación o clave sin el permiso correspondiente devuelve `403 TOKEN_PERMISSION_DENIED`. Los propios tokens de acceso se gestionan **solo desde el panel**; la API no puede crearlos, rotarlos ni eliminarlos.
- **Controles de compilación:** una marca `mandatory` al subir o editar; una protección `BUILD_NOT_READY` que impide forzar `active` antes de terminar el trabajo de subida; y pausa o reanudación del despliegue mediante `enabled`, además del porcentaje, donde `0` lo detiene.
- **Nuevos comandos CLI** para toda la API: `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` y `apps keystore upload|info|download|delete`. Se autentican con `NATIVE_UPDATE_TOKEN`, igual que `deploy`.

### Backend

- Requiere desplegar los nuevos controladores y rutas de la API pública para crear, leer, modificar y eliminar aplicaciones; gestionar claves API, claves de firma y copias del almacén de claves; aplicar las migraciones de la copia y la marca `all_apps`; y volver a ejecutar el seeder de permisos para `apps.delete` y `keys.delete`. En ese momento pasaban 423 pruebas PHPUnit.
