---
sidebar_position: 2
title: Planes, límites y entrega de actualizaciones
description: Qué ocurre cuando una cuenta del servicio alojado supera el límite de aplicaciones o dispositivos activos y cuándo se pausa la entrega.
keywords: [planes de native-update, límite de dispositivos activos, entrega OTA pausada]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Planes, límites y entrega de actualizaciones

El servicio alojado de Native Update tiene tres planes. Free incluye todas las funciones con hasta 30 aplicaciones y 5.000 dispositivos activos al mes; Pro y Team amplían los límites. Consulta los precios y límites actuales en la [página de precios](https://nativeupdate.aoneahsan.com/pricing). Un dispositivo activo al mes es un dispositivo distinto que comprobó si había actualizaciones durante ese mes natural.

Esta página solo trata del servicio alojado. Un servidor que opere por su cuenta no envía estas respuestas.

## Si una cuenta supera su límite

Una vez al día, el servicio compara el uso de cada cuenta con los límites de aplicaciones y dispositivos activos de su plan.

**Desde el primer día por encima del límite:**

- Se rechazan las subidas, promociones y ampliaciones de una distribución con HTTP `402` y el código `PLAN_LIMIT`. Puede reducir o pausar una distribución.
- Los dispositivos siguen usando la versión instalada y recibiendo cualquier distribución que ya estuviera en curso.
- Recibe un correo y la página de facturación muestra la fecha en que se pausará la entrega.

**Después de siete días por encima del límite**, se pausa la entrega de actualizaciones. Se informa a los dispositivos de que existe una versión nueva, pero no se sirve el paquete hasta que cambie de plan o vuelva a estar dentro del límite. Las aplicaciones siguen funcionando con el paquete instalado. La entrega se reanuda en la siguiente comprobación cuando la cuenta vuelve a cumplir los límites.

Cuando termina un plan de pago, la cuenta vuelve a Free. No se elimina nada. Si supera entonces los límites de Free, se aplican los mismos pasos.

## Qué ven los usuarios de su aplicación

Desde la versión 4.2.0 del plugin, `checkForUpdate()` y `getLatest()` indican la pausa para que puedas explicar por qué todavía no llegó la actualización:

```ts
const result = await NativeUpdate.checkForUpdate();

if (result.held) {
  // Hay una versión nueva, pero la entrega está pausada en la cuenta del desarrollador.
  showBanner(result.heldMessage);
}
```

Mientras la actualización está retenida, `available` permanece en `false` y no se descarga ningún paquete. Las versiones anteriores del plugin interpretan la misma respuesta como «no hay actualización». El formato de la respuesta está en el [contrato de la API](./api-contract.md).
