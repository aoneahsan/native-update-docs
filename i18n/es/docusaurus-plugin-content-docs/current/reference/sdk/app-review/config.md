---
sidebar_position: 3
title: App Review — Configuración
description: Referencia de los campos de AppReviewConfig, incluidos los límites del plugin, los disparadores, el modo de depuración y la URL alternativa.
keywords: [AppReviewConfig, native-update review config, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Configuración

`AppReviewConfig` controla los límites del plugin, además de los límites que establece cada plataforma. Páselo como `appReview` al llamar a `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

## Tipo completo

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

## Campos

### `minimumDaysSinceInstall`

| Propiedad | Valor |
|---|---|
| Tipo | `number`, en días |
| Obligatorio | No |
| Predeterminado | `7` |

Tiempo mínimo entre la instalación y la primera solicitud de reseña. La [guía de interfaz de Apple](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews) recomienda no pedirla durante la primera semana. Puede reducir el valor si la aplicación tiene ciclos de uso breves o aumentarlo cuando se necesite más tiempo para conocerla.

```typescript
minimumDaysSinceInstall: 14   // esperar dos semanas
```

### `minimumDaysSinceLastPrompt`

| Propiedad | Valor |
|---|---|
| Tipo | `number`, en días |
| Obligatorio | No |
| Predeterminado | `90` |

Tiempo mínimo entre dos solicitudes del plugin. Los 90 días predeterminados no garantizan que el límite independiente de Apple permita mostrar la hoja.

### `minimumLaunchCount`

| Propiedad | Valor |
|---|---|
| Tipo | `number` |
| Obligatorio | No |
| Predeterminado | `3` |

Número mínimo de aperturas de la aplicación antes de solicitar una reseña. Evita pedirla a quien solo abrió la aplicación una vez.

### `customTriggers`

| Propiedad | Valor |
|---|---|
| Tipo | `string[]` |
| Obligatorio | No |
| Predeterminado | `[]` |

El tipo admite nombres de eventos, pero la implementación nativa actual **no los registra ni los aplica**. Condicione la llamada a `requestReview()` desde el código de su aplicación, después de una acción positiva completada.

```typescript
customTriggers: ['completed_workflow']
```

Guarde o registre el evento en su propia capa de datos. Añadir `customTriggers` no hace que [`canRequestReview()`](./methods.md#canrequestreview) espere a esos eventos.

### `debugMode`

| Propiedad | Valor |
|---|---|
| Tipo | `boolean` |
| Obligatorio | No |
| Predeterminado | `false` |

Con `true`, se omiten los límites del plugin. Siguen vigentes las cuotas propias de Apple y Google. Úselo solo en compilaciones de desarrollo:

```typescript
debugMode: import.meta.env.DEV
```

### `webReviewUrl`

| Propiedad | Valor |
|---|---|
| Tipo | `string` |
| Obligatorio | Recomendado para cubrir todas las plataformas |
| Predeterminado | Ninguno |

URL alternativa cuando no se dispone de la hoja nativa, por ejemplo, en web, un dispositivo sin los servicios de Play o un dispositivo en modo quiosco. Si [`requestReview()`](./methods.md#requestreview) no puede mostrar la hoja, el plugin abre esta URL en una pestaña o en Safari View Controller.

Use el enlace directo a la pantalla de reseñas de su aplicación:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

## Configuración de producción recomendada

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,
  minimumLaunchCount: 5,
  // Llame después de que la persona complete una tarea habitual.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## Configuración de desarrollo recomendada

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,
};
```

:::warning iOS controla la hoja de reseña
`debugMode: true` solo omite las condiciones del plugin. Las compilaciones de desarrollo pueden mostrar la hoja para pruebas; las solicitudes en TestFlight no tienen efecto. En producción, la plataforma decide si mostrarla. Una solicitud correcta no demuestra que la hoja haya aparecido.
:::

---

<div className="nu-author-card">
Configuración comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
