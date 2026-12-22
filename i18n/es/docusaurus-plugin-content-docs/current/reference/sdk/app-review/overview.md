---
sidebar_position: 1
title: App Review — Descripción general
description: La API App Review solicita reseñas de Google Play y Apple con límites locales y visualización controlada por cada plataforma.
keywords: [native-update app review, capacitor in-app review, SKStoreReviewController, play in-app review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Descripción general

**La API App Review de `native-update` solicita Google Play In-App Review en Android o `SKStoreReviewController` en iOS.** Primero comprueba los límites locales del plugin; cada tienda decide si realmente muestra la hoja. Elija un momento adecuado de su aplicación sin condicionar la solicitud a la valoración o el sentimiento de la persona.

Esta página explica el funcionamiento. Consulte la referencia de [métodos](./methods.md) para `requestReview()` y `canRequestReview()`, y la de [configuración](./config.md) para cada campo de `AppReviewConfig`.

## Cuándo usar App Review

| Quiere… | ¿Corresponde usar App Review? | Nota |
|---|---|---|
| Pedir una valoración sin salir de la aplicación | Sí | La hoja es nativa; no abre el navegador. |
| Llevar a la persona a escribir una reseña en la tienda | A veces | Configure `webReviewUrl` como alternativa si la hoja nativa no está disponible. |
| Pedir cinco estrellas al abrir la aplicación | No | Solicite una opinión sincera, no una puntuación determinada. También se aplican los límites locales de edad de instalación y aperturas. |
| Pedir una reseña después de cada actualización | No | El plugin o la plataforma pueden suprimir solicitudes repetidas. |
| Pedirla tras completar una tarea | Sí | Use un hito neutral válido para todos; no filtre por una encuesta o valoración positiva previa. |

## Comportamiento por plataforma

| Aspecto | Android (Play In-App Review) | iOS (`SKStoreReviewController`) |
|---|---|---|
| Interfaz nativa | Hoja sobre la aplicación | Hoja modal en la aplicación |
| Límite de la plataforma | Google decide si muestra la hoja; la API no expone un contador de cuota. | iOS decide si la muestra; el plugin también impone un límite local de solicitudes. |
| Saber si se mostró | No; la API de Play no lo indica | Tampoco; Apple no expone esa señal |
| Prueba de desarrollo | Compilación de prueba distribuida por Play en un dispositivo real | Compilación de desarrollo en un dispositivo real; iOS decide si muestra la hoja |
| Alternativa web | Abrir `webReviewUrl` en una pestaña nueva | Abrir `webReviewUrl` en una pestaña nueva |

El campo `shown` del resultado nativo, con `displayed` como alias de compatibilidad, indica que terminó la solicitud a la plataforma. **No confirma que la persona haya visto la hoja.**

## Límite de solicitudes

El plugin nativo registra sus solicitudes y permite hasta tres en una ventana de 365 días. La plataforma puede suprimirlas por separado; sus API no dicen si apareció la hoja. Este contador mide **solicitudes**, no visualizaciones confirmadas.

Llame a `requestReview()` tras un hito neutral, como completar una tarea. Aplique la misma condición a todas las personas, independientemente de sus comentarios o valoraciones.

## Límites adicionales del plugin

Puede cambiar estos valores en la [configuración](./config.md):

| Límite | Valor predeterminado | Motivo |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | Da tiempo a conocer la aplicación. |
| `minimumDaysSinceLastPrompt` | `90` | Separa las solicitudes aunque iOS haya ignorado una anterior. |
| `minimumLaunchCount` | `3` | Evita pedir una reseña tras una sola apertura. |

[`canRequestReview()`](./methods.md#canrequestreview) devuelve `allowed: false` y `canRequest: false` cuando falla una condición del plugin. Compruébelo antes de solicitar la reseña.

## Secuencia de la solicitud

```mermaid
sequenceDiagram
    participant App as Su aplicación Capacitor
    participant SDK as SDK native-update
    participant Plat as Play / iOS
    Note over App: La persona completa un paso neutro
    App->>SDK: canRequestReview()
    alt Se cumplen todas las condiciones
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: abre la ventana nativa
        Plat-->>SDK: solo "OK" (sin indicar si se mostró)
        SDK-->>App: { shown: true, displayed: true }
    else Límite de frecuencia activo
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

Cada flujo necesita un hito neutral, nunca un filtro por opinión, una consulta previa a `canRequestReview()` y una URL `webReviewUrl` para los casos sin hoja nativa: web, dispositivos sin Play Services o aplicaciones en modo quiosco.

## Preguntas frecuentes

### ¿Cómo lo pruebo durante el desarrollo?

En Android, use una compilación de prueba distribuida por Play en un dispositivo real. En iOS, use una compilación de desarrollo en un dispositivo real. Que la llamada termine correctamente no prueba que apareciera la hoja. `debugMode: true` desactiva los límites del plugin durante el desarrollo, pero no los de la plataforma.

### ¿Por qué no aparece la hoja en mi dispositivo?

Compruebe si han pasado siete días desde la instalación, si el plugin alcanzó su límite local, si la plataforma suprime la hoja, si faltan los servicios de Play o si el dispositivo desactivó las reseñas integradas. El plugin puede devolver `shown: true` sin que aparezca la hoja.

### ¿Puedo mostrar antes mi propia interfaz de valoración?

Puede recoger comentarios por separado, pero no use una valoración, un pulgar arriba ni una respuesta de sentimiento para decidir quién recibe la solicitud nativa. Aplique la misma regla neutral a todos.

### ¿La valoración llega a la ficha de la tienda?

La hoja nativa es la interfaz de la tienda para enviar una valoración o reseña a la ficha de la aplicación.

### ¿Qué relación tiene con App Update?

Son funciones independientes. App Review pide valorar la versión actual; App Update pide instalar una versión binaria más reciente. No comparten estado.

### ¿Puedo traducir la hoja nativa?

La plataforma traduce su propia interfaz según el idioma principal del dispositivo. No necesita proporcionar esas cadenas.

---

<div className="nu-author-card">
Referencia del equipo de Native Update. Fuente: <code>src/definitions.ts</code> en el repositorio del plugin.
</div>
