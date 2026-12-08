---
sidebar_position: 1
title: CLI — Descripción general
description: Comandos de native-update para configurar proyectos, crear y firmar bundles, publicar versiones, inspeccionar archivos y generar un servidor de actualizaciones propio.
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — Descripción general

**El CLI de `native-update` viene con el paquete npm.** Prepara la configuración, genera claves de firma, comprime la salida web, firma y verifica bundles, publica versiones en el backend alojado, sirve bundles en local para inspeccionarlos, consulta las estadísticas de un backend y genera un servidor de actualizaciones propio. El SDK se ejecuta en el dispositivo; el CLI, en su computadora o CI.

No necesita una instalación global. Si `native-update` figura en `package.json`, `npx native-update <command>` ejecuta su entrada `bin`.

## Comandos

| Necesidad | Comando | Nota |
|---|---|---|
| Crear `native-update.config.js` mediante preguntas | [`init`](./init.md) | Solicita ID de aplicación, URL, clave API de aplicación y canal. |
| Generar un par RSA | [`keys generate`](./keys-generate.md) | Escribe `private-*.pem` y `public-*.pem` con marca de tiempo. |
| Comprimir `./dist` o `./www` en ZIP y JSON | [`bundle create`](./bundle-create.md) | SHA-256, versión, canal y metadatos propios. |
| Firmar con clave privada | [`bundle sign`](./bundle-sign.md) | RSA-SHA256 y archivo `.sig`. |
| Verificar con clave pública | [`bundle verify`](./bundle-verify.md) | Termina con `1` si no coincide. |
| Subir y publicar en el backend alojado | [`deploy`](./deploy.md) | Porcentaje de distribución y espera opcional al procesamiento. |
| Servir bundles locales para inspección | [`server start`](./server-start.md) | **No** implementa el backend de consulta v5 para dispositivos. |
| Leer una vez las estadísticas de un backend que sirve `/api/stats` | [`monitor`](./monitor.md) | Una lectura y termina. |
| Generar un servidor de actualizaciones Express para su propio host HTTPS | [`backend create`](./backend-create.md) | Una aplicación, una clave de dispositivo y bundles en disco. |

## Instalación y ayuda

```bash
# Recomendada: use la dependencia local
npx native-update <command>

# Instalar el plugin en el proyecto
yarn add native-update
yarn native-update <command>

# Instalación global opcional
npm install -g native-update
native-update <command>

# Versión y ayuda
npx native-update --version
npx native-update --help
npx native-update bundle create --help
npx native-update keys generate --help
```

`-V` y `--version` también muestran la versión del paquete.

## Secuencia habitual

```bash
# Una vez: configuración y claves
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# En cada versión: compilar, empaquetar, firmar y verificar
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

Después, use [`deploy`](./deploy.md) para el backend alojado o suba ZIP y `.sig` mediante su propio backend. El SDK del dispositivo actúa después de publicar la versión.

## Salida y archivos

Los comandos terminan con `0` si concluyen correctamente y con `1` ante argumentos inválidos, archivos ausentes, JSON erróneo, firma distinta o servidor inaccesible. Los errores controlados se explican en `stderr`. Un stack trace de Node en producción indica un fallo que merece informe.

La salida usa indicadores como `🔨` para crear, `🔏` para firmar, `🔍` para verificar, `🔑` para claves, `🚀` para iniciar y `📊` para monitorizar. Un resultado correcto termina en `✅`; un fallo, en `❌` escrito en `stderr`. `server start` sigue activo hasta `Ctrl+C`; `monitor` lee una vez y termina.

| Artefacto | Ubicación predeterminada | Cambio posible |
|---|---|---|
| Configuración | `./native-update.config.js` | No configurable. |
| Ejemplo con `--example` | `./native-update-example.js` | No configurable. |
| Claves de firma | `./keys/` | `keys generate --output <dir>`. |
| ZIP y JSON | `./update-bundles/` | `bundle create --output <dir>`. |
| ZIP firmado y `.sig` | Junto al ZIP de entrada | `bundle sign --output <path>`. |
| Servidor de actualizaciones propio | `./native-update-backend/` | `backend create express --output <dir>`. |

Puede mover estos archivos. Al SDK solo le importa la URL desde la que el servidor entrega el bundle, no la ruta donde se creó.

## Límites del CLI

`deploy` sube al backend alojado y crea una versión; `bundle create`, `sign` y `verify` operan localmente. El CLI no invoca métodos del SDK del dispositivo como `NativeUpdate.checkForUpdate()`. Tampoco modifica `AndroidManifest.xml` ni `Info.plist`; `init` solo escribe la configuración JavaScript. Consulte las [guías de plataforma](/platforms/android). `backend create` no crea un servicio para varias aplicaciones: su servidor responde la consulta de una sola aplicación, con una clave de dispositivo y un solo proceso; las cuentas, los porcentajes de despliegue y los parches delta corresponden al servicio alojado.

## Preguntas frecuentes

**¿Necesito instalarlo globalmente?** No. La instalación global no añade funciones y puede provocar que dos proyectos usen versiones distintas.

**¿Puedo ejecutar dos comandos a la vez?** Los de lectura, como `bundle verify` y `monitor`, sí. Evite ejecutar a la vez dos comandos que escriben en el mismo directorio (`bundle create`, `keys generate`): los nombres basados en la marca de tiempo podrían coincidir en el mismo milisegundo.

**¿Llama a servidores sin que yo se lo pida?** No tiene telemetría ni consultas automáticas de actualización. Solo hacen solicitudes de red los comandos que elija: `deploy` sube a la API configurada y `monitor --server <url>` lee esa URL una sola vez. `bundle create` no usa la red.

**¿Qué versión de Node necesito?** Node 24.16 o posterior. El CLI usa ESM y `fetch`.

**¿Dónde está el código?** El CLI está en `cli/` del paquete [`native-update`](https://www.npmjs.com/package/native-update). Cada comando vive en `cli/commands/*.js` y el despachador basado en `commander` en `cli/index.js`.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
