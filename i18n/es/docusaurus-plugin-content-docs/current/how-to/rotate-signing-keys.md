---
sidebar_position: 2
title: Rotar las claves de firma de los paquetes
description: Planifica la rotación teniendo en cuenta la única clave pública que confía cada versión instalada.
keywords: [native-update rotación de claves, firma OTA, RSA Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Rotar las claves de firma de los paquetes

Cada versión instalada de la aplicación confía en una sola clave pública RSA: la que se pasa como `publicKey` a `NativeUpdate.initialize()`. El SDK no acepta una lista de claves públicas ni obtiene una nueva clave de confianza del servidor. Cada paquete lleva una firma. **Cambiar la clave de firma requiere publicar una nueva versión binaria de la aplicación.**

## Rotación planificada

1. Genera un nuevo par de claves fuera del repositorio:

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. Sigue sirviendo paquetes firmados con la clave privada anterior a los dispositivos que aún ejecutan la versión binaria anterior. Prepara una nueva versión con la clave pública nueva y publícala en la tienda.
3. Cuando la nueva versión esté disponible, firma con la clave privada nueva los paquetes destinados a ella. Mantén las poblaciones antigua y nueva en canales o grupos de versión separados para que cada una reciba solo paquetes que pueda verificar. Comprueba las reglas de selección del servidor con dispositivos de ambas versiones antes de publicar.
4. Protege la clave anterior mientras siga habiendo versiones antiguas que reciban paquetes OTA. Retírala solo cuando esos dispositivos ya no reciban actualizaciones OTA. Una versión antigua no puede verificar un paquete firmado con la clave nueva; primero necesita actualizar la aplicación desde la tienda.

No publique un paquete firmado con la clave nueva en un canal que todavía usan versiones antiguas. El SDK lo rechazará por un error de firma. `min_native_version` puede ayudar a separar las versiones aptas, pero comprueba la selección real de canal y versión en un entorno de prueba.

## Clave privada comprometida

Detén de inmediato la entrega OTA del canal o la aplicación afectados desde el servidor. Generar otra clave no revoca la confianza de los dispositivos ya instalados: todavía conservan la clave pública anterior. Protege el almacenamiento de paquetes y las credenciales de carga, prepara una nueva versión binaria con la clave pública nueva y reanuda OTA solo después de probar esa versión y la selección del servidor. Las versiones antiguas necesitarán una actualización binaria para recuperar el servicio OTA.

No suponga que revocar una clave en el panel cambia la confianza del dispositivo: no puede modificar la clave pública incluida en una versión ya instalada. Usa los controles del servidor alojado para dejar de servir los paquetes afectados y comprueba la respuesta del endpoint de consulta y el comportamiento de un dispositivo real. Conserva un registro de la clave que confía cada versión binaria.

## Comprueba ambas poblaciones

Firma un paquete de prueba para cada versión con su clave privada correspondiente y verifícalo localmente:

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

Después usa un canal de prueba y un dispositivo con esa versión para consultar, descargar y aplicar el paquete. Confirma que a una versión antigua nunca se le ofrece un paquete firmado con la clave nueva. Consulta [Probar paquetes durante el desarrollo](./test-bundles-locally.md) y [Resumen de seguridad](/reference/sdk/security/overview).

## Mantenimiento

El [equipo de Native Update](/about) mantiene esta guía.
