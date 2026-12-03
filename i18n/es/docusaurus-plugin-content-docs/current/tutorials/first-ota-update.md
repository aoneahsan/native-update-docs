---
sidebar_position: 1
title: Su primera actualización OTA
description: Publica un paquete web firmado en un canal de prueba; después, compruébalo, descárgalo, aplícalo y confírmalo en un dispositivo Capacitor 9.
keywords: [native-update tutorial, Capacitor 9 OTA, primera actualización]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Su primera actualización OTA

Este tutorial publica un cambio web mediante OTA en una versión de prueba de la aplicación. Necesita una aplicación Capacitor 9 que funcione, un dispositivo Android o iOS de prueba y una cuenta en el [servicio alojado de Native Update](https://nativeupdate.aoneahsan.com). El servidor de actualizaciones debe usar HTTPS. Mantén esta primera prueba en un canal separado para comprobar todo el recorrido antes de publicarlo para los usuarios.

## 1. Prepara la aplicación y la clave de firma

Instala el plugin y sincroniza el proyecto nativo:

```bash
yarn add native-update
npx cap sync
```

Genera un par de claves RSA fuera del repositorio. La clave privada firma los paquetes; la aplicación solo recibe la pública:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Crea una aplicación en el panel del servicio alojado y copia el UUID `app_id` que emite el servidor y su **clave API de aplicación** para las consultas de los dispositivos. El identificador nativo de `capacitor.config.ts` es distinto. Crea por separado un **token de gestión** para publicar mediante la CLI y entrégalo a esta como `NATIVE_UPDATE_TOKEN` desde el entorno o un gestor de secretos. No incluyas ningún token en un ejemplo de documentación ni guardes la clave privada en Git.

## 2. Inicializa el SDK al arrancar

Pasa los campos planos de `PluginInitConfig`. La URL del servidor alojado incluye `/api`; el SDK añade `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Proporciona el texto PEM de `VITE_NATIVE_UPDATE_PUBLIC_KEY` durante la compilación. La clave API pertenece a esta aplicación y debe restringirse a sus orígenes o identidades permitidas en el panel. Consulta [Restringir una clave API](/how-to/restrict-api-keys).

Llama a `notifyAppReady()` después de que la aplicación se haya renderizado correctamente. Un paquete recién aplicado debe confirmar que arrancó bien; varios arranques fallidos sin confirmación pueden provocar una reversión.

## 3. Compila, firma, verifica y publica

Compila la aplicación web y ejecuta la CLI desde el proyecto:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

El token de gestión autoriza `deploy`; la clave API de la aplicación autoriza las consultas del dispositivo. Verificar la firma localmente demuestra que la clave corresponde al archivo, pero todavía hace falta probarlo en un dispositivo.

## 4. Prueba el recorrido en el dispositivo

Instala la versión de prueba con el canal `test`. En un momento apropiado de la interfaz, ejecuta explícitamente:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

Cuando el paquete nuevo se haya renderizado correctamente por primera vez, llama a `NativeUpdate.notifyAppReady()`. Comprueba la versión visible de la aplicación y el registro de instalación del panel. En Android revisa `adb logcat`; en iOS, los registros del dispositivo en Xcode. En plataformas nativas, `sync()` solo comprueba la disponibilidad: no sustituye a las llamadas de descarga y aplicación.

Si no se ofrece ninguna actualización, comprueba el identificador de la aplicación, el canal, las restricciones de la clave API, el requisito de versión nativa y que la versión del paquete sea más reciente que la instalada. Si falla la verificación, comprueba que la clave pública de la versión binaria corresponda a la privada utilizada en `bundle sign`. Mantén el canal de prueba separado de producción mientras resuelve el problema.

## Siguientes pasos

- [Inicio rápido](/getting-started/quick-start) para listeners y momentos de aplicación.
- [Probar paquetes antes de publicarlos](/how-to/test-bundles-locally) para pruebas de rechazo y reversión.
- [Métodos de Live Update](/reference/sdk/live-update/methods) para las firmas de métodos.

## Mantenimiento

El [equipo de Native Update](/about) mantiene este tutorial.
