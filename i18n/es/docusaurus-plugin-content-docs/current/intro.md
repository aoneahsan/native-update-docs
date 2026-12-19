---
sidebar_position: 1
title: Introducción
description: native-update es un plugin de Capacitor para paquetes web OTA, consultas de versiones de tienda, reseñas nativas y comprobaciones en segundo plano.
keywords: [capacitor, native-update, OTA, actualizaciones en vivo, actualizaciones de aplicaciones, reseñas, alternativa a code-push]
last_update:
  date: 2026-12-20
  author: Equipo de Native Update
---

# Introducción

**`native-update` es un plugin de Capacitor para actualizar paquetes web por OTA, consultar versiones de tienda, solicitar reseñas nativas y comprobar actualizaciones en segundo plano.** OTA puede entregar recursos web compatibles sin reconstruir el binario nativo; un cambio de código nativo exige otra publicación en la tienda. El SDK utiliza el servicio alojado de Native Update o un servidor propio compatible con el contrato HTTP documentado.

El paquete está en npm como [`native-update`](https://www.npmjs.com/package/native-update) y lo crea y mantiene el equipo de Native Update. Desde la versión 4.1.2 se distribuye bajo la licencia propietaria Native Update License; las versiones anteriores conservan la licencia con la que se publicaron.

¿No usa Capacitor? La misma cuenta, los mismos planes y el mismo panel sirven al [SDK de React Native](/frameworks/react-native), al [SDK de Flutter](/frameworks/flutter) y a los SDK nativos de [Android](/frameworks/native-android) e [iOS](/frameworks/native-ios). Cada guía indica qué actualiza en cada plataforma.

## Qué hace

| Función | Qué reemplaza | Resumen |
|---|---|---|
| **Actualizaciones OTA** | CodePush, EAS Update o cap-go.com | Envía paquetes JavaScript y recursos a aplicaciones instaladas, con canales, firmas y reversión. |
| **Actualizaciones de tienda desde la aplicación** | Comprobaciones propias contra `itunes.apple.com` y `play.google.com` | Integra Google Play In-App Updates y la comprobación de versión de App Store para iOS en una API. |
| **Solicitudes de reseña** | Integraciones propias de `SKStoreReviewController` y Play Core | Muestra el formulario nativo de reseña en el momento elegido, con límites de frecuencia predeterminados. |
| **Actualizaciones en segundo plano** | Programación propia con WorkManager y BGTaskScheduler | Comprueba actualizaciones según la batería y la red, con avisos opcionales. |

Las cuatro funciones comparten configuración, eventos y registro de errores.

## Para quién es

- **Equipos con aplicaciones Capacitor** que quieren actualizaciones OTA similares a CodePush en Capacitor 9, sin depender de Microsoft AppCenter, que ya está obsoleto.
- **Aplicaciones Capacitor hechas con React, Vue, Angular o JavaScript sin framework**. El SDK funciona con cualquiera; los ejemplos son específicos de cada framework.
- **Equipos que quieren operar su propio servidor de actualizaciones**. El contrato HTTP está documentado y la CLI genera un pequeño servidor Express que lo implementa.
- **Equipos que prefieren un servicio alojado**. El mismo SDK se conecta al [servicio Native Update](https://nativeupdate.aoneahsan.com) con un cambio de configuración.

## Qué no es

Estos son sus límites:

- **No es un reemplazo directo de CodePush.** El contrato HTTP es distinto. Consulta la [guía de migración](./how-to/migrate-from-codepush.md).
- **No es el sistema completo por sí solo.** El SDK necesita un servidor: el servicio alojado de Native Update o uno propio que implemente el contrato documentado.
- **No instala versiones binarias nativas.** Aquí, actualizar la aplicación significa pedirle al sistema operativo que la actualice mediante App Store o Play Store. No descarga ni instala un APK por cuenta del usuario.
- **No reemplaza la revisión de App Store o Play Store.** OTA sirve para recursos web compatibles con el binario existente. Los cambios nativos necesitan publicación en la tienda. Revise las [normas de App Store](https://developer.apple.com/app-store/review/guidelines/) y las [políticas de Google Play](https://play.google.com/about/developer-content-policy/) vigentes para su caso.

## Arquitectura en 60 segundos

```mermaid
flowchart LR
    A[Su aplicación Capacitor] -- comprueba --> B[Servidor de actualizaciones]
    B -- URL del paquete --> A
    A -- descarga y verifica la firma --> A
    A -- recarga la vista web --> A
    C[CLI: empaquetar, firmar, publicar] --> B
    D[Panel] --> B
```

1. La CLI toma la compilación web (`dist/`, `build/`, etc.), quita archivos de desarrollo, firma el paquete con su clave privada y lo sube.
2. Su aplicación llama a `NativeUpdate.checkForUpdate()` al abrirse o reanudarse para comprobar si hay un paquete disponible. Los trabajadores nativos también pueden consultar la disponibilidad según la programación del sistema operativo, pero no ejecutan el flujo JavaScript de su aplicación mientras está cerrada.
3. Para instalar un paquete disponible, llame a `checkForUpdate()`, después a `downloadUpdate()` y por último a `applyUpdate()`. El plugin lo descarga por HTTPS y verifica la suma de comprobación y la firma en el dispositivo con su clave pública antes de aplicarlo.

## Siguiente paso

- **¿Es su primera vez?** Empiece por [Instalación](./getting-started/installation.md) y siga con [Inicio rápido](./getting-started/quick-start.md).
- **¿Ya está instalado?** Consulte la referencia de [Actualizaciones OTA](./reference/sdk/live-update/overview.md), [Actualizaciones de tienda](./reference/sdk/app-update/overview.md), [Reseñas](./reference/sdk/app-review/overview.md) y [Actualizaciones en segundo plano](./reference/sdk/background-update/overview.md).
- **¿Está eligiendo servidor?** Lea la [visión general del backend](./backend/overview.md).

---

## Preguntas frecuentes

### ¿Es `native-update` una alternativa a CodePush?

Sí. CodePush usaba el mismo concepto de descargar, verificar y activar un paquete JavaScript. `native-update` ofrece ese flujo para Capacitor 9 con un contrato HTTP documentado.

### ¿Funciona con Capacitor 7 o 6?

La versión principal actual (`v5.x`) requiere Capacitor 9. La dependencia de `@capacitor/core` en el `package.json` del plugin es `^9.0.0`. La versión 5 no admite versiones anteriores de Capacitor; use una versión principal compatible de Native Update hasta que pueda actualizar la capa nativa de su aplicación. Para Capacitor 8, use `native-update@^4.4.7` (etiqueta de npm `capacitor8`).

native-update 4.x (Capacitor 8) recibe solo correcciones de seguridad hasta el 14 de febrero de 2027. Después no habrá más versiones; use native-update 5 con Capacitor 9.

### ¿Cuánto cuesta?

Puede instalar y usar el paquete npm en las aplicaciones que crea bajo la Native Update License. El servicio alojado en [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) tiene un plan Free y planes de pago indicados en su página de precios. También puede apuntar el plugin a su servidor si implementa el contrato documentado; solo necesita cambiar la configuración.

### ¿Apple y Google aceptan aplicaciones que lo usan?

Apple o Google deciden si aprueban cada aplicación y cada versión. Este SDK está diseñado para actualizar recursos web compatibles dentro de la aplicación existente, pero su uso no garantiza aprobación. Los cambios de código o capacidades nativas necesitan otra publicación. Revise las [normas de App Store](https://developer.apple.com/app-store/review/guidelines/) y las [políticas de Google Play](https://play.google.com/about/developer-content-policy/) para su caso.

### ¿Puedo firmar los paquetes?

Sí. La versión 5 exige actualizaciones firmadas de forma predeterminada. La CLI incluye `keys generate`, `bundle sign` y `bundle verify`. Los componentes que firman y verifican usan RSA-SHA256 (RSASSA-PKCS1-v1_5 con SHA-256) y admiten claves RSA de 2048 y 4096 bits. La verificación en el dispositivo ocurre antes de cargar el paquete.

### ¿Cómo revierto una actualización defectuosa?

`NativeUpdate.reset()` devuelve el dispositivo al paquete incluido en la versión binaria de App Store o Play Store. Marcar un paquete como inactivo en el panel o mediante la API impide nuevas descargas, pero no restablece los dispositivos que ya lo instalaron. Estos necesitan un `reset()` local o una versión correctiva; la reversión tras fallos de inicio también puede recuperar el último paquete que funcionaba.

### ¿Dónde está el código fuente?

Native Update es un producto SaaS, no un proyecto de código abierto. El paquete publicado, incluido su código compilado y sus definiciones de tipos, está en [npm](https://www.npmjs.com/package/native-update). El código fuente del producto es privado. Este sitio es la referencia pública.

---

<div className="nu-author-card">
<strong>Acerca de Native Update</strong>

Native Update y esta documentación los crea y mantiene el equipo de Native Update. ¿Tiene una pregunta o falta algo en estas páginas? Escríbanos desde la <a href="https://nativeupdate.aoneahsan.com/contact">página de contacto</a>.
</div>
