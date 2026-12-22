---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Notas de Native Update 5.2.3, con las de 5.2.0 a 5.2.2: actualizaciones en iOS rehechas, Swift Package Manager, un bundle por plataforma y proyectos de ejemplo."
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0 se publicó en npm el 18 de diciembre de 2026 y la 5.2.3 llegó el 22 de diciembre. Si usa una 5.2 anterior, instale la 5.2.3: reúne todas las correcciones de esta página. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [5.2.3] - 2026-12-22

### Añadido

- **Proyectos de ejemplo listos para ejecutar.** Una aplicación Capacitor y el servidor Express que le entrega las actualizaciones son públicos en [native-update-examples](https://github.com/aoneahsan/native-update-examples). El enlace al repositorio en npm ahora lleva allí.
- La sección de licencia del README indica qué cubre el plan gratuito: todas las funciones, 30 aplicaciones y 5,000 usuarios activos al mes.

### Cambiado

- Compilado con Rollup 5. Los puntos de entrada y la API del paquete son los mismos que en 5.2.2.

## [5.2.2] - 2026-12-22

### Corregido

- **Web: `checkForUpdate()` ya no lanza un error en la primera visita.** Un navegador que aún no tiene nada instalado recibe una respuesta en lugar de un error.
- **Una URL de descarga que el plugin rechaza se notifica como rechazada,** con su propio código de error, y no como un fallo de red.
- **Swift Package Manager vuelve a instalar el plugin.** En 5.2.0 y 5.2.1, `Package.swift` apuntaba a la carpeta de nuestra aplicación de ejemplo; ahora vuelve a apuntar al plugin.

### Añadido

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy).** Una sola aplicación de Native Update puede tener ahora un paquete distinto para cada plataforma, algo que necesitan los paquetes Hermes de React Native. El valor predeterminado sigue siendo `all`.

### Seguridad

- El servicio que hay detrás del plugin recibió una serie de correcciones el 2026-12-20: se rechazan las direcciones de webhook IPv6 tunelizadas, eliminar la cuenta y descargar almacenes de claves exigen un inicio de sesión reciente, y otra cuenta ya no puede averiguar qué identificadores de aplicación existen. No hay que cambiar nada en su aplicación.

## [5.2.1] - 2026-12-19

### Corregido

- **iOS: las consultas en segundo plano funcionan después de que iOS reinicia la aplicación.** La configuración, la URL del servidor y la clave se guardan en el dispositivo, así que una consulta ya no necesita que antes se ejecute el código web. Agregue `NativeUpdateBackgroundTask.register()` a su AppDelegate.
- **iOS y Android: una versión que se revirtió no se vuelve a ofrecer a ese dispositivo.** Una compilación corregida se ofrece como siempre.
- **iOS: el modo en segundo plano es `fetch`.** Las guías anteriores nombraban un modo que Apple no tiene. Revise su `Info.plist`.

## [5.2.0] - 2026-12-18

### Añadido

- **Las actualizaciones en vivo de iOS se rehicieron y se comprobaron** en el simulador de iPhone 17 (iOS 26). Siguen las mismas reglas que en Android. Un paquete firmado se aplica y sobrevive a un arranque en frío, y el paquete activo se sirve antes de que cargue la primera página, así que los archivos integrados nunca aparecen por un instante. Dos arranques en frío sin confirmar provocan la reversión, un fallo de integridad revierte de inmediato, una nueva compilación de App Store retira los paquetes anteriores y `notifyAppReady()` elimina todo salvo el paquete activo y su destino de reversión. Los paquetes pasan a Application Support, fuera de las copias de seguridad; los de la versión 5.1.0 y anteriores se migran en el primer inicio.
- **[Swift Package Manager](/platforms/ios).** El paquete incluye un `Package.swift`, que `npx cap add ios` usa en Capacitor 9. CocoaPods (`NativeUpdate.podspec`) sigue funcionando.
- **Manifiesto de privacidad.** El plugin de iOS declara su uso de UserDefaults y de las marcas de tiempo de archivos (`PrivacyInfo.xcprivacy`), como exige App Store Connect.
- **SDK nativo para iOS.** `NativeUpdateSDK` 1.4.0, un paquete Swift publicado desde su propio repositorio público ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)), lleva las actualizaciones firmadas de recursos, los parches delta y la versión mínima a las aplicaciones nativas en Swift (`sdk/ios/README.md`). React Native (`native-update-react-native` 1.4.0) ya funciona en iOS con el mismo núcleo Swift.

### Cambios

- En iOS, `configure()` con los mismos ajustes después de aplicar una actualización se resuelve en lugar de rechazarse, como en Android, de modo que se ejecuta el código de arranque del paquete nuevo. Una configuración distinta se sigue rechazando hasta llamar a `reset()`.
- En iOS, `requestReview()` usa `AppStore.requestReview(in:)` y responde `shown`/`displayed` y `allowed`/`canRequest`, las mismas claves que en Android.
- En iOS, `getAppUpdateInfo()` responde `updateAvailable: false` cuando la aplicación no figura en la tienda del país del dispositivo, en lugar de fallar. `openAppStore()` acepta solo un id numérico de App Store y abre `apps.apple.com` directamente.
- Las consultas en segundo plano de iOS se registran solo cuando el `Info.plist` de la aplicación permite el id de la tarea, así que una entrada ausente ya no cierra la aplicación al iniciar.

### Corregido

- Los errores de iOS llegan ahora a JavaScript con el `code` y el `message` correctos. Antes estaban intercambiados en las llamadas de actualización de App Store.
- En iOS, `getLatest()` se rechaza con `NETWORK_ERROR` cuando no se puede llegar al servidor, como en Android (ISSUE-14).
