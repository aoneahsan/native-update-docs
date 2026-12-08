---
sidebar_position: 3
title: Cuándo aplicar una actualización
description: Compara la instalación inmediata y la instalación en el siguiente inicio de los paquetes de Native Update, y conoce el alcance de las comprobaciones en segundo plano.
keywords: [native-update, momento de actualización, capacitor OTA, applyUpdate, downloadUpdate]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Cuándo aplicar una actualización

Native Update separa la comprobación, la descarga y la aplicación de un paquete. En Android e iOS, `sync()` comprueba si hay una versión disponible; no la descarga ni la aplica. Su aplicación elige cuándo instalarla después de que `checkForUpdate()` indique que hay una actualización.

## Dos formas de instalar

| Forma | Llamadas del SDK cuando hay una actualización | Qué ve la persona |
|---|---|---|
| Aplicar ahora | `downloadUpdate()` y después `applyUpdate(bundle.bundleId)` | La WebView se recarga con el nuevo paquete. Se pierde el estado que solo estaba en memoria. |
| Aplicar en el siguiente inicio | `downloadUpdate()` y después `set({ ...bundle, applyOn: 'next-start' })` | La sesión actual continúa; el nuevo paquete se carga en el siguiente inicio en frío. |

Para la mayoría de las aplicaciones, esperar al siguiente inicio interrumpe menos. Muestra el progreso de la descarga y explica cuándo se activará la nueva versión. Para una acción «Actualizar ahora» iniciada por la persona o una corrección urgente, aplica el paquete tras descargarlo y verificarlo. Guarda antes cualquier trabajo que se perdería con la recarga.

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Para activar el paquete durante la sesión actual, sustituye `set()` por `await NativeUpdate.applyUpdate(bundle.bundleId)` después de avisar de la recarga.

## Alcance de `updateStrategy`

El tipo de configuración incluye `updateStrategy`. Algunos ejemplos antiguos sugieren valores como `on-app-resume` o `manual`, pero no establecen una política de instalación automática común para las implementaciones actuales de `sync()` en Android e iOS. No dependa de `updateStrategy` para descargar, preparar o aplicar una versión. Usa las llamadas explícitas anteriores y prueba el momento elegido en su aplicación.

## Comprobaciones en segundo plano

`enableBackgroundUpdates()` programa comprobaciones dentro de los límites del sistema operativo. Los procesos actuales de Android e iOS informan de la disponibilidad; no descargan paquetes Live Update por adelantado aunque se configure `autoInstall`. Sigue siendo útil comprobar al iniciar o reanudar la aplicación y decidir entonces si descargar y aplicar la versión.

## Una secuencia práctica

1. Llama a `checkForUpdate()` al iniciar o reanudar la aplicación.
2. Si hay una versión, muestra el aviso o el progreso adecuado.
3. Descárgala con `downloadUpdate()`.
4. Usa `set({ ...bundle, applyOn: 'next-start' })` para cambiar después, o `applyUpdate()` para una recarga inmediata que la persona espera.
5. Llama a `notifyAppReady()` cuando la aplicación actualizada se haya mostrado correctamente. Así, la reversión tras fallos de inicio puede distinguir una ejecución sana de un cierre inesperado.

Consulta [Cómo funcionan las actualizaciones OTA](./how-ota-updates-work.md), los [métodos de Live Update](/reference/sdk/live-update/methods) y la [introducción a Background Update](/reference/sdk/background-update/overview) para conocer el ciclo completo.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
