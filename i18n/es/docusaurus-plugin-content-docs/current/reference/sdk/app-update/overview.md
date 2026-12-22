---
sidebar_position: 1
title: App Update — Descripción general
description: App Update reúne las actualizaciones dentro de Google Play y la consulta de versiones de App Store para instalar binarios nuevos.
keywords: [native-update app update, capacitor in-app updates, play in-app updates, ios app store version check, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Descripción general

**La API App Update de `native-update` ofrece una interfaz para Play In-App Updates y para consultar la versión de App Store en iOS.** Android puede iniciar la instalación dentro de la aplicación; iOS abre App Store. Una corrección de código nativo requiere un binario nuevo en la tienda: Live Update no puede enviarla.

Consulte la referencia de [métodos](./methods.md), [tipos](./types.md), [eventos](./events.md) y [configuración](./config.md) para cada llamada y campo.

## Cuándo usar App Update

| Necesidad | ¿Corresponde? | Método |
|---|---|---|
| Corregir un fallo crítico de código nativo | Sí | `performImmediateUpdate()` si Android lo permite; en iOS, abrir App Store. |
| Descargar una actualización no crítica mientras se usa la aplicación | Sí, solo Android | `startFlexibleUpdate()`. |
| Abrir la ficha de la tienda | Sí, en todas las plataformas | `openAppStore()`. |
| Cambiar solo JavaScript o activos web | No | Use [Live Update](../live-update/overview.md). |
| Distribuir el archivo de actualización binaria por su cuenta | No | App Update inicia flujos gestionados por la tienda. |

## Comportamiento por plataforma

| Método | Android (Play Core) | iOS (App Store) | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | Devuelve versión disponible, prioridad y flujos permitidos. | Consulta la versión de App Store para el bundle ID. | No informa de una actualización binaria de tienda. |
| `performImmediateUpdate()` | Inicia el flujo bloqueante de Play. | No disponible; `PLATFORM_NOT_SUPPORTED`. | No disponible. |
| `startFlexibleUpdate()` | Descarga en segundo plano y luego solicita instalar. | No disponible; `PLATFORM_NOT_SUPPORTED`. | No disponible. |
| `completeFlexibleUpdate()` | Instala la descarga flexible y reinicia. | No disponible. | No disponible. |
| `openAppStore()` | Abre Play con `packageName`. | Abre App Store con `appStoreId`. | Abre la página web de la tienda en una pestaña. |

Para una corrección nativa importante:

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  await NativeUpdate.openAppStore();
}
```

## Prioridad de Play

Play asigna a cada versión una prioridad entre 0 y 5. El SDK la devuelve en `AppUpdateInfo.updatePriority`; su aplicación decide cómo presentarla.

| Prioridad | Caso habitual | Interfaz sugerida |
|---|---|---|
| 0 | Sin urgencia | Esperar sin mostrar aviso. |
| 1–2 | Mejoras y correcciones menores | Aviso discreto que puede cerrarse. |
| 3 | Correcciones importantes | Solicitud que puede posponerse una vez. |
| 4 | Correcciones críticas | Solicitud sin aplazamiento, con actualización flexible. |
| 5 | Seguridad o integridad de datos | `performImmediateUpdate()` para bloquear hasta actualizar. |

Configure la prioridad durante la publicación en Play Console o mediante la [API de Play Developer](https://developers.google.com/android-publisher/api-ref/edits/tracks#resource). iOS no ofrece un equivalente. Puede decidir allí según `clientVersionStalenessDays` y una versión mínima guardada por su propio backend.

## Secuencia

```mermaid
sequenceDiagram
    participant App as Su aplicación Capacitor
    participant SDK as SDK native-update
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: consulta a Play Core / iTunes
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, actualización inmediata permitida
        App->>SDK: performImmediateUpdate()
        SDK->>Store: abre la actualización a pantalla completa
        Store-->>App: Play gestiona la instalación
    else No crítica (Android, flexible)
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: descarga en segundo plano
        SDK-->>App: eventos appUpdateProgress
        Store-->>SDK: evento appUpdateReady
        App->>SDK: completeFlexibleUpdate()
    else iOS o alternativa
        App->>SDK: openAppStore()
        SDK->>Store: enlace directo a la tienda
    end
```

## Requisitos del flujo

Configure `appStoreId` y `packageName` para que `openAppStore()` funcione en ambas plataformas. Defina también de dónde procede la versión mínima: prioridad de Play para Android o una configuración de su servidor para todas las plataformas. El plugin no aporta por sí mismo un servicio de bloqueo por versión mínima. Diseñe primero la alternativa `openAppStore()`, porque los flujos inmediatos y flexibles solo existen en Android.

## Preguntas frecuentes

### ¿Por qué iOS no tiene actualización inmediata o flexible?

El plugin puede consultar la versión de App Store y abrir su ficha, pero iOS no ofrece una API para instalar binarios como Play In-App Updates.

### ¿En qué se diferencian los flujos Android?

**Inmediato** ocupa la pantalla e impide usar la aplicación hasta aceptar o cancelar; cancelar cierra la aplicación. Corresponde a correcciones críticas. **Flexible** descarga mientras se sigue usando la aplicación y, al terminar, permite pedir un reinicio breve mediante `completeFlexibleUpdate()`.

### ¿Cómo detecto que falta Play Store?

`getAppUpdateInfo()` devuelve `updateAvailable: false` y ambos indicadores `flexibleUpdateAllowed` e `immediateUpdateAllowed` en `false` en dispositivos sin Play. Compruebe esos valores antes de iniciar un flujo.

### ¿Funciona en tvOS, watchOS o wearOS?

No. El plugin está dirigido a teléfonos y tabletas con iOS, iPadOS o Android.

### ¿Cómo lo pruebo fuera de producción?

Use una compilación de prueba distribuida por Play, una versión superior disponible y un dispositivo real. Pruebe por separado el enlace de iOS a App Store. Una respuesta simulada de metadatos no demuestra que la instalación nativa funcione.

### ¿Consume el límite de solicitudes de reseñas de Apple?

No. App Update y App Review son funciones independientes. Consulte [App Review](../app-review/overview.md).

---

<div className="nu-author-card">
Referencia del equipo de Native Update. Fuente: <code>src/definitions.ts</code> del plugin. ¿Encuentra alguna discrepancia? <a href="https://nativeupdate.aoneahsan.com/contact">Escríbanos</a>.
</div>
