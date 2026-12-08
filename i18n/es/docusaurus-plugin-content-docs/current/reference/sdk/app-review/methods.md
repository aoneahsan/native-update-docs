---
sidebar_position: 2
title: App Review — Métodos
description: Referencia de requestReview y canRequestReview, con los tipos de resultado y un flujo de uso completo.
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update app review methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Métodos

Dos métodos y dos tipos de resultado. Las firmas proceden de `src/definitions.ts`.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

Comprueba sin mostrar una hoja si se cumplen **todos** los límites del plugin descritos en [configuración](./config.md). No llama a la plataforma y, por tanto, no puede conocer el límite silencioso de Apple de tres solicitudes mostradas en 365 días. Devuelve [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

Si `canRequest` es `false`, `reason` puede ser `'minimumDaysSinceInstall'` (demasiado pronto desde la instalación), `'minimumDaysSinceLastPrompt'` (demasiado pronto desde la última solicitud), `'minimumLaunchCount'` (muy pocas aperturas) o `'platformNotSupported'` (la plataforma no ofrece una hoja nativa, por ejemplo, web de escritorio).

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

Solicita la hoja nativa mediante `SKStoreReviewController.requestReview` en iOS o `ReviewManager.launchReviewFlow` en Android. La plataforma decide si la persona ve la hoja; ninguna de esas API expone esa información.

Devuelve [`ReviewResult`](#reviewresult). En plataformas nativas, `shown` indica que terminó la llamada a la plataforma; `displayed` es un alias de compatibilidad. Ninguno confirma que la hoja haya aparecido. La llamada puede rechazar con `REVIEW_NOT_SUPPORTED` si falta la función nativa o con `CONDITIONS_NOT_MET` si un límite del plugin bloqueó la solicitud.

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### Dónde llamarlo

Hágalo después de un hito neutral, como completar una tarea, con la misma regla para todas las personas. No filtre por una valoración o respuesta favorable. Compruebe primero `allowed` o su alias `canRequest`:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// Tras completar una tarea, independientemente de la valoración:
void maybeAskForReview().catch(() => {}); // la reseña no bloquea la tarea
```

No espere una solicitud de reseña dentro de una operación crítica. Capture sus errores para que una solicitud fallida no interrumpa la tarea completada.

## Tipos de resultado

### `ReviewResult` {#reviewresult}

| Campo | Tipo | Obligatorio | Significado |
|---|---|---|---|
| `displayed` | `boolean` | Sí | Aproximación: `true` cuando la llamada terminó sin error. **No prueba** que la persona haya visto la hoja. |
| `shown` | `boolean` | Nativo | Campo transmitido por la implementación nativa con el mismo significado; úselo primero si existe. |
| `error` | `string` | No | Error legible si falló la llamada. |
| `reason` | `string` | No | Motivo de `displayed: false`, del mismo conjunto que `CanRequestReviewResult.reason`. |

### `CanRequestReviewResult` {#canrequestreviewresult}

| Campo | Tipo | Obligatorio | Significado |
|---|---|---|---|
| `canRequest` | `boolean` | Sí | `true` si todos los límites del plugin permiten llamar a `requestReview()`. |
| `allowed` | `boolean` | Nativo | Campo nativo para la misma condición; úselo primero si existe. |
| `reason` | `string` | No | Identifica la condición que falla si `canRequest` es `false`. |

## Errores comunes

| Código | Caso | Acción |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Faltan los servicios de Play, StoreKit o `webReviewUrl` en web | Abra `webReviewUrl` en el navegador. |
| `CONDITIONS_NOT_MET` | Un límite del plugin bloqueó la llamada | Omita la solicitud y respete el límite. |
| `QUOTA_EXCEEDED` | Algunas plataformas exponen el agotamiento de su cuota interna | Omita la solicitud; la cuota se restablece más adelante. |

Consulte la [lista completa de códigos](../security/error-codes.md).

---

<div className="nu-author-card">
Referencia de métodos comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
