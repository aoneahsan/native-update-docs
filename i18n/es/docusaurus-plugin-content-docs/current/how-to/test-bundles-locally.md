---
sidebar_position: 6
title: Probar paquetes OTA antes de publicarlos
description: Verifica la firma localmente, inspecciona los metadatos y prueba la consulta, descarga y aplicación en un canal de prueba.
keywords: [native-update pruebas, bundle verify, canal OTA de prueba, Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Probar paquetes OTA antes de publicarlos

Usa la CLI para comprobar la firma localmente. Después, usa un canal de prueba alojado y una aplicación instalada para comprobar el flujo del dispositivo. `native-update server start` es un servidor de inspección: su respuesta `/api/latest` **no** sigue el contrato `/v1/updates/check` del SDK. Apuntar `serverUrl` a él no prueba la instalación OTA.

## 1. Verifica el ZIP firmado

Crea y firma un paquete a partir de la compilación web. Verifícalo con la clave pública configurada en la versión binaria de la aplicación:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

La verificación comprueba la firma del archivo con esa clave pública. No demuestra que el JavaScript funcione, que el servidor seleccione el paquete correcto ni que un dispositivo pueda instalarlo.

## 2. Inspecciona un directorio local de paquetes

Si necesita revisar la lista de archivos y las rutas de metadatos de la CLI, ejecuta:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

Consulta `GET /health`, `GET /api/bundles`, `GET /api/latest?channel=test` y `GET /bundles/<filename>` con un cliente HTTP local. Este servidor no implementa la consulta autenticada de actualizaciones v5 ni la descarga firmada y vinculada al dispositivo. Mantenlo en localhost; no lo use como servidor de actualizaciones para dispositivos.

## 3. Prueba el flujo real en un dispositivo

Publica el paquete firmado en un **canal de prueba** del servicio alojado u otro servidor que implemente el [contrato API actual](/backend/api-contract). Instala una versión de prueba configurada con ese canal, la URL HTTPS del servidor, el identificador de aplicación, la clave API y la clave pública de firma.

En el dispositivo, ejecuta los métodos de primer plano en este orden:

1. `checkForUpdate()` y comprueba si el paquete de prueba está disponible.
2. `downloadUpdate()` para el paquete ofrecido y verifica el resultado descargado.
3. `applyUpdate()` con el identificador del paquete descargado.
4. Cuando la aplicación se haya renderizado desde el nuevo paquete, llama a `notifyAppReady()` desde el punto normal de preparación de la aplicación.

En plataformas nativas, `sync()` solo consulta la disponibilidad. No descarga, prepara, aplica ni confirma un paquete. Prueba tanto una actualización correcta como un paquete rechazado por una firma incorrecta. No publique el paquete rechazado en canales de producción.

En Android, revisa `adb logcat` y la interfaz de la aplicación. En iOS, revisa los registros del dispositivo en Xcode. Confirma la versión que se está ejecutando después de aplicar o reiniciar y consulta el registro de instalación del servidor cuando esté disponible. Para demostrar la aplicación y la reversión nativas hacen falta pruebas en un dispositivo: ni la CLI ni una vista previa web son suficientes.

## Más información

- [CLI `server start`](/reference/cli/server-start)
- [Su primera actualización OTA](/tutorials/first-ota-update)
- [Métodos de Live Update](/reference/sdk/live-update/methods)

## Mantenimiento

El [equipo de Native Update](/about) mantiene esta guía.
