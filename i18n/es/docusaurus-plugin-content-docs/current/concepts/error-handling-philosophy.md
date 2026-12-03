---
sidebar_position: 6
title: Cómo tratar los errores
description: Gestiona los fallos de actualización sin aplicar paquetes no verificados ni bloquear el inicio normal de la aplicación.
keywords: [native-update errores, firma OTA, Capacitor OTA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Cómo tratar los errores

Una consulta de actualizaciones puede fallar sin inutilizar la aplicación instalada. Durante el inicio normal, trata OTA como una operación opcional: mantén el paquete actual en ejecución, muestra un mensaje útil si la persona pidió la consulta y registra los detalles necesarios para investigar.

## Rechaza los paquetes que no sean de confianza

Cuando se exige una firma, el SDK comprueba la integridad y la firma del paquete descargado antes de aplicarlo. Una suma de comprobación incorrecta o una firma que no coincida con la clave pública indicada al inicializar debe detener la actualización. No desactive la verificación para forzar la publicación. Corrige el paquete firmado, la clave configurada o la selección del servidor y vuelve a probar en un canal de prueba.

La URL del servidor de actualizaciones debe usar HTTPS. El servidor local de inspección de la CLI no implementa el contrato v5 de actualizaciones para dispositivos y no sustituye a un servidor de pruebas.

## Gestiona cada paso asíncrono

En plataformas nativas, `sync()` solo consulta si hay una actualización: no descarga, prepara ni aplica un paquete. Un flujo completo comprueba la disponibilidad, descarga, aplica el paquete seleccionado y llama a `notifyAppReady()` después de que la nueva aplicación se haya renderizado. Gestiona los fallos de cada paso. Si falla la consulta, la aplicación actual debe seguir disponible. Si falla la descarga o la firma, el paquete actual debe permanecer activo. Comprueba la versión instalada antes de anunciar que se actualizó.

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // Sigue mostrando la aplicación instalada.
}
```

`reportUpdateFailure` y `showAvailableUpdate` representan las funciones de interfaz e informes de su aplicación. No muestre detalles que puedan contener URL o identificadores en una interfaz pública. Usa los códigos de error documentados cuando el método los proporcione; las respuestas nativas y web no tienen necesariamente la misma estructura. Comprueba que existe la propiedad `code` antes de utilizarla.

## Las consultas en segundo plano son aproximadas

Android WorkManager e iOS BGTaskScheduler deciden cuándo ejecutar las consultas programadas. Los trabajadores nativos actuales comprueban la disponibilidad y pueden publicar un aviso de actualización disponible; no descargan ni instalan paquetes. Cuando la aplicación está cerrada puede no haber un puente JavaScript activo, así que no dependa de un listener JS como único registro del resultado. Vuelve a consultar al abrir o reanudar la aplicación si necesita información actual.

## Confirma el paquete que está en ejecución

Llama a `notifyAppReady()` únicamente después de que la aplicación se haya renderizado correctamente desde un paquete recién aplicado. Si no consigue arrancar, el mecanismo nativo de reversión puede regresar a un paquete anterior verificado. Prueba ese comportamiento con una versión binaria y un canal de prueba antes de depender de él en producción. Una verificación de firma satisfactoria en la CLI no demuestra que la instalación ni la reversión funcionen en el dispositivo.

## Más información

- [Métodos de Live Update](/reference/sdk/live-update/methods)
- [Códigos de error de seguridad](/reference/sdk/security/error-codes)
- [Prueba de paquetes antes de publicar](/how-to/test-bundles-locally)

## Mantenimiento

El [equipo de Native Update](/about) mantiene esta página.
