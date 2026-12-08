---
sidebar_position: 3
title: Preparar paquetes OTA en CI
description: Compila, firma y verifica un paquete OTA en CI; publícalo después mediante un paso de lanzamiento autorizado.
keywords: [native-update CI, GitHub Actions OTA, firma de paquetes Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Preparar paquetes OTA en CI

Un trabajo de CI puede compilar, firmar y verificar un paquete web sin publicarlo en cada commit. Mantén explícito el paso de lanzamiento: una compilación correcta no demuestra que el paquete funcione en un dispositivo. Antes de lanzar una actualización OTA en producción, comprueba el paquete en un canal de prueba.

Esta guía utiliza términos de GitHub Actions. Los mismos pasos sirven en otros sistemas de CI. No guarde la clave privada de firma, el token de gestión ni la clave API de la aplicación en el repositorio o en los registros de compilación.

## Credenciales y funciones

| Credencial | Quién la usa | Para qué sirve |
|---|---|---|
| Clave privada de firma | Trabajo de firma de confianza | Firma el ZIP. Nunca se incluye en la aplicación. |
| Clave pública de firma | Aplicación y trabajo de verificación | Verifica el ZIP y se entrega a la aplicación al inicializar. |
| `NATIVE_UPDATE_TOKEN` | Trabajo de lanzamiento | Token de gestión para `native-update deploy`. |
| Clave API de la aplicación | Aplicación instalada | Autoriza `/v1/updates/check`; no permite publicar paquetes. |

Guarda la clave privada y el token de gestión en el almacén de secretos de CI. Limita su acceso al trabajo de lanzamiento. La clave pública utilizada por `bundle verify` debe coincidir con la incorporada en la versión de la aplicación a la que se destina el paquete. Rotar la clave exige una nueva versión binaria; consulta [Rotar claves de firma](./rotate-signing-keys.md).

## Compila y verifica

Usa los mismos comandos de la CLI localmente y en CI. La salida de su compilación web puede ser `dist/`, `build/` o `www/`; sustituye el directorio del ejemplo por el real.

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

Conserva el ZIP firmado como artefacto de compilación con acceso restringido. La verificación detecta claves que no coinciden o cambios en el archivo; no prueba cómo se comporta la aplicación al ejecutarse.

## Publica en un canal de prueba

Cuando el paquete firmado supere las comprobaciones locales, un trabajo de lanzamiento con `NATIVE_UPDATE_TOKEN` puede cargarlo:

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Instala una versión de prueba de la aplicación que confíe en la clave pública de firma. En un dispositivo, ejecuta `checkForUpdate()`, `downloadUpdate()` y `applyUpdate()` explícitamente; llama a `notifyAppReady()` cuando se renderice el paquete nuevo. Confirma la versión instalada y el registro de instalación del servidor. Un trabajo de CI correcto o una consulta con `sync()` no demuestran que la instalación funcione.

## Lanzamiento a producción

Usa una aprobación explícita para el lanzamiento y un token de gestión de producción con ámbito separado. Compila o promociona únicamente el paquete que superó la prueba en el dispositivo. Comprueba el identificador de la aplicación, el canal, la versión, la versión nativa mínima, la clave de firma y el porcentaje de despliegue antes de ejecutar `deploy` para producción. Si detecta un paquete defectuoso, detén las nuevas entregas mediante los controles del servidor alojado; los dispositivos que ya lo instalaron necesitan una reversión local o una versión correctiva.

No use la clave API de la aplicación como credencial de gestión ni envíe el ZIP al antiguo endpoint de ejemplo `/api/v1/bundles/upload`. El comando actual `deploy` utiliza su API de gestión y `NATIVE_UPDATE_TOKEN`.

## Más información

- [CLI deploy](/reference/cli/deploy)
- [Prueba de paquetes durante el desarrollo](./test-bundles-locally.md)
- [Revertir un paquete defectuoso](./roll-back-bundle.md)

## Mantenimiento

El [equipo de Native Update](/about) mantiene esta guía.
