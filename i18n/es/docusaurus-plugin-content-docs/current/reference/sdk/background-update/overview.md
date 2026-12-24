---
sidebar_position: 1
title: Background Update — Descripción general
description: Background Update programa consultas de disponibilidad mientras la aplicación Capacitor está en segundo plano o cerrada, con notificaciones opcionales.
keywords: [native-update background update, capacitor background updates, WorkManager, BGTaskScheduler, silent updates, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Descripción general

**La API Background Update de `native-update` consulta si hay actualizaciones mientras su aplicación Capacitor está en segundo plano o cerrada.** Usa `WorkManager` en Android y `BGTaskScheduler` en iOS. Si lo configura, puede publicar una notificación cuando encuentra una actualización. Combina las consultas de [Live Update](../live-update/overview.md) y [App Update](../app-update/overview.md) en una tarea sujeta a las restricciones de red, batería y programación del sistema operativo.

Consulte [métodos](./methods.md) para las ocho llamadas, [configuración](./config.md) para `BackgroundUpdateConfig` y `NotificationPreferences`, y [eventos](./events.md) para `backgroundUpdateProgress` y `backgroundUpdateNotification`.

## Cuándo usarlo

| Necesidad | ¿Corresponde? | Nota |
|---|---|---|
| Consultar con cierta frecuencia aunque la aplicación esté cerrada | Sí | `WorkManager` y `BGTaskScheduler` programan la tarea. |
| Consultar por Wi-Fi antes de abrir la aplicación | Solo Android | `requireWifi: true` exige una red no medida para la consulta. Descargue y aplique en primer plano. iOS no impone esa opción. |
| Avisar con una notificación nativa | Sí | Configure `notificationPreferences`; en Android 13 o posterior solicite `POST_NOTIFICATIONS`. |
| Consultar cada 30 segundos | No | Android impone un mínimo efectivo de unos 15 minutos; iOS puede esperar horas. |
| Garantizar una actualización a una hora concreta | No | La programación depende del sistema. Consulte también en primer plano con [`checkForUpdate()`](../live-update/methods.md#checkforupdate) al abrir la aplicación. |

## Comportamiento por plataforma

| Aspecto | Android | iOS | Web |
|---|---|---|---|
| Mecanismo | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | El plugin web exportado no programa consultas; `scheduleBackgroundCheck()` rechaza la llamada. |
| Intervalo efectivo mínimo | 15 minutos | Lo decide iOS, sin frecuencia garantizada | Sin intervalo garantizado en segundo plano |
| Restricción Wi-Fi | `NetworkType.UNMETERED` con `requireWifi: true` | El programador actual no aplica `requireWifi` | No puede detectar de forma fiable si la conexión es medida |
| Batería | Restricción `requiresBatteryNotLow` | Ventanas de ejecución que elige iOS | No corresponde |
| Cierre forzado | Detiene el trabajo hasta la siguiente apertura | Pausa las tareas hasta la siguiente apertura | No hay tarea cerrada |
| Permiso de notificación | `POST_NOTIFICATIONS` en Android 13+ | Permiso de notificaciones de iOS | API Notification del navegador |

Trate `checkInterval` como una **solicitud de programación**, no como una garantía. Ambos sistemas pueden aplazar la tarea si el dispositivo tiene restricciones.

## Qué hace la tarea

Cuando el sistema inicia la tarea, el SDK comprueba las condiciones de red y batería, consulta la disponibilidad de los tipos incluidos en `updateTypes`, registra la hora de la consulta y, si encuentra una actualización, emite el resultado o publica la notificación configurada. **Los workers nativos actuales solo consultan: no descargan ni aplican bundles.** La aplicación decide cuándo hacerlo en primer plano.

```mermaid
flowchart TD
    A[El sistema inicia la tarea programada] --> B{¿Hay red?}
    B -- No --> Z[Se omite y se vuelve a programar]
    B -- Sí --> C{¿Batería suficiente?}
    C -- No --> Z
    C -- Sí --> D[Busca actualizaciones<br/>según updateTypes]
    D --> E{¿Hay actualización?}
    E -- No --> F[Actualiza lastCheckTime y termina]
    E -- Sí --> G[Emite el resultado<br/>y la notificación, si está configurada]
    G --> H[La aplicación decide cuándo descargar<br/>y aplicar en primer plano]
```

- En Android, `requireWifi` usa `NetworkType.UNMETERED`. El programador actual de iOS no impone esta opción.
- `minimumBatteryLevel` se acepta en la configuración, pero los workers nativos actuales no comparan el porcentaje de batería con ese valor.
- `respectBatteryOptimization` controla la restricción `requiresBatteryNotLow` de Android. `false` quita esa restricción; no solicita una exención de optimización de batería.

## Flujo necesario

1. Llame a `enableBackgroundUpdates()` al iniciar la aplicación. El SDK conserva la configuración y basta con habilitarla una vez por `appId`.
2. Indique `checkInterval` en **milisegundos** y acepte que la ejecución real puede ocurrir más tarde. Incluso `900_000` (15 minutos) puede retrasarse en Android, y iOS puede esperar horas.
3. Al abrir o reanudar la aplicación, llame a [`checkForUpdate()`](../live-update/methods.md#checkforupdate). Si corresponde, descargue y aplique el bundle explícitamente. Esto cubre los dispositivos cuya tarea en segundo plano no se ejecutó.
4. Antes de depender de las notificaciones, solicite permiso con [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions). Si se deniega, mantenga la consulta sin notificación.

## Ejemplo

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

Las cadenas de la notificación del ejemplo están en inglés para mostrar la estructura. En su aplicación, proporciónelas en el idioma elegido por cada persona.

## Preguntas frecuentes

### ¿Con qué frecuencia se ejecuta?

Ninguna plataforma garantiza un intervalo fijo. Android puede retrasar `WorkManager` por Doze, la batería, la red o el uso de la aplicación. iOS elige ventanas oportunas y puede omitir ejecuciones. Vuelva a consultar cuando se abra la aplicación.

### ¿Puedo iniciar una consulta inmediata?

[`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) solicita una consulta. Android pone una tarea única en cola y responde antes de conocer el resultado; iOS espera el resultado. Para un botón de «Buscar actualizaciones» que necesite respuesta inmediata en ambas plataformas, llame a [`checkForUpdate()`](../live-update/methods.md#checkforupdate).

### ¿Necesito permiso de notificaciones?

Solo si desea publicar notificaciones. La consulta funciona sin ese permiso. Android 13 o posterior exige solicitar `POST_NOTIFICATIONS` durante la ejecución; en versiones anteriores se concede al instalar. iOS solicita permiso durante la ejecución.

### ¿Consumirá mucha batería?

Los sistemas limitan las tareas en segundo plano. Android puede exigir Wi-Fi y, por defecto, que la batería no esté baja. Los workers actuales comprueban disponibilidad; no descargan bundles en segundo plano.

### ¿Qué pasa si la persona fuerza el cierre?

iOS pausa la programación hasta que vuelva a abrir la aplicación. La acción **Forzar detención** de Android también impide ejecutar trabajos de `WorkManager` hasta la siguiente apertura. Quitarla de la lista de aplicaciones recientes es diferente y no necesariamente detiene `WorkManager`.

### ¿Puedo ejecutar otras tareas?

Esta API solo consulta los tipos de actualización incluidos en `updateTypes`. Para trabajo general en segundo plano, use un plugin de Capacitor adecuado, como `@capacitor/background-task` o `@capacitor-community/background-fetch`, y llame a la consulta desde su propia tarea.

---

<div className="nu-author-card">
Referencia del equipo de Native Update. Fuente: <code>src/definitions.ts</code> del plugin. ¿Encuentra alguna discrepancia? <a href="https://nativeupdate.aoneahsan.com/contact">Escríbanos</a>.
</div>
