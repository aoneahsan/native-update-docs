---
sidebar_position: 2
title: Qué incluye la licencia de marca blanca
description: El panel y el servidor de actualizaciones, el plugin y la CLI que usan sus clientes, y quién opera cada parte.
keywords: [panel OTA de marca blanca, servidor de actualizaciones propio, licencia del plugin native-update]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Qué incluye la licencia de marca blanca

La licencia cubre los grupos que elija en la [página de precios](https://nativeupdate.aoneahsan.com/white-label/pricing). Actualmente hay dos.

## Panel y servidor de actualizaciones

La parte alojada de Native Update funciona con su nombre:

- **Sus dominios:** el panel y la API de actualizaciones responden en dominios que elija, como `releases.your-company.com` y `updates.your-company.com`, ambos con HTTPS.
- **Su nombre y sus colores:** su logotipo, nombre de producto y colores aparecen en el panel, la pantalla de acceso y los correos que envía.
- **Las cuentas de sus clientes:** pueden iniciar sesión, crear aplicaciones, subir bundles firmados, distribuirlos por porcentajes, detectar arranques fallidos y detener la entrega a nuevos dispositivos cuando haga falta. Los dispositivos que ya ejecutan una versión la conservan hasta una actualización corregida o un restablecimiento local. Sus aplicaciones y versiones permanecen en su instalación.
- **Alojamiento y versiones:** nosotros alojamos el servidor, aplicamos las nuevas versiones de Native Update y lo supervisamos.

## Plugin y CLI

Esta parte vive dentro de las aplicaciones de sus clientes:

- Instalan el mismo paquete `native-update` de npm y lo configuran para su servidor:

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- La CLI publica sus versiones en su servidor desde CI mediante `--server` o `NATIVE_UPDATE_SERVER`:

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- Seguimos publicando el paquete con su nombre actual. Una licencia no lo renombra ni publica una copia.

Las actualizaciones OTA pueden cambiar la capa web; los cambios de código nativo todavía requieren pasar por la tienda. Esta regla también se aplica bajo su marca.

## Qué queda fuera

- El código fuente. Solo se entrega con la [compra del código](https://nativeupdate.aoneahsan.com/white-label/buyout).
- Los cambios exclusivos para usted. Son [trabajo a medida](https://nativeupdate.aoneahsan.com/white-label/custom-work) y se presupuestan aparte.
- Los costes que usted elija, como su dominio o los servicios de pago que añada.
