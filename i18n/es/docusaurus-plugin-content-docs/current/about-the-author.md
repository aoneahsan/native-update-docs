---
sidebar_position: 99
slug: /about
title: Acerca de Native Update
description: Native Update entrega actualizaciones firmadas para aplicaciones Capacitor, React Native, Flutter y Android nativo. Cómo contactar al equipo y cómo se licencian los SDK.
keywords: [Native Update, actualizaciones OTA para Capacitor, actualizaciones para React Native, Flutter, licencia Native Update]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Acerca de Native Update

Native Update entrega actualizaciones firmadas a las aplicaciones compatibles sin esperar la revisión de la tienda por cada cambio. El servicio alojado ofrece un panel, una API y una CLI para subir paquetes y publicarlos por canal y porcentaje. Las aplicaciones los reciben mediante el [plugin de Capacitor](https://www.npmjs.com/package/native-update), el [SDK de React Native](/frameworks/react-native), el [SDK de Flutter](/frameworks/flutter) o el SDK de Android nativo. El plugin de Capacitor funciona en Android e iOS; los otros tres SDK funcionan hoy en Android.

Las actualizaciones en vivo pueden incluir paquetes web o JavaScript, recursos compatibles y código Dart de Flutter en aplicaciones Android instaladas fuera de la tienda cuando se cumplen los requisitos. Los cambios del código nativo compilado siguen necesitando un binario nuevo.

El equipo de Native Update crea y mantiene el servicio, los SDK y esta documentación.

## Contacto

| Necesita | Enlace |
|---|---|
| Hacer una pregunta, informar de un error o señalar algo que falta en la documentación | [Página de contacto](https://nativeupdate.aoneahsan.com/contact) |
| Consultar planes y precios | [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) |
| Ver el paquete | [npmjs.com/package/native-update](https://www.npmjs.com/package/native-update) |

## Licencia

Desde la versión 4.1.2, el paquete `native-update` se distribuye bajo la licencia propietaria Native Update License, incluida como `LICENSE`. Puede instalarlo y usarlo sin coste en las aplicaciones que construye, tanto con el servicio Native Update como con su propio servidor si implementa el [contrato de actualizaciones documentado](/backend/api-contract). Las versiones anteriores a 4.1.2 conservan la licencia bajo la que se publicaron. El uso del servicio alojado, el panel, la API y la CLI se rige por las [Condiciones del servicio](https://nativeupdate.aoneahsan.com/terms).

Native Update no es de código abierto. El código fuente del producto es privado; esta documentación es su referencia pública.
