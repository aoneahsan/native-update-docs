---
title: Historial de cambios
description: Historial de versiones del plugin native-update.
sidebar_position: 10
mdx:
  format: md
---

Los cambios importantes de este proyecto se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) y el proyecto aplica [Versionado semántico](https://semver.org/spec/v2.0.0.html).

Las entradas marcadas como «borrador de desarrollo» nunca se publicaron en npm. Las fechas de las versiones publicadas siguen el registro de npm; se corrigieron las de 1.0.6, 1.0.7 y 1.4.0.

## [Sin publicar]

- Las aplicaciones de escritorio y las extensiones de navegador tienen su propio paquete, [`native-update-client`](https://www.npmjs.com/package/native-update-client) (primera versión: 1.0.0, 2026-12-31). `native-update/update-floor` sigue igual.

## [5.3.0] - 2026-12-31

### Añadido

- **`opensLeft` en el estado de la versión mínima:** cuántas veces más se abre la aplicación antes de bloquearse, listo para mostrar. Es `null` en el modo observe, que nunca bloquea, y en las extensiones. `startsLeft` no cambia; su último inicio es el que bloquea, así que las aplicaciones que lo mostraban prometían una apertura de más.
- **`extensionUpdateNow` y `tauriUpdateNow` aceptan su propia página de la tienda o de descarga** como tercer argumento. Se abre cuando el servidor no tiene un enlace a la tienda.
- **`native-update floor check-policy [folder]`** comprueba que la etiqueta Content-Security-Policy de la aplicación compilada permita consultar la versión mínima en el servidor.

### Corregido

- Update Now no hacía nada en una extensión si el servidor no tenía un enlace a la tienda, y el modo block podía dejar a la gente sin salida. Pase la página de su extensión como tercer argumento.

## [5.2.5] - 2026-12-25

### Cambios

- **Native Update tiene su propio dominio.** El panel está en `nativeupdate.com`, la documentación en `docs.nativeupdate.com` y la API en `https://api.nativeupdate.com/api`. La CLI usa la nueva dirección de la API de forma predeterminada.
- Las aplicaciones que la gente ya tiene no necesitan nada: la dirección anterior de la API, `nativeupdatebe.aoneahsan.com`, sigue respondiendo a todas las llamadas. Ponga la nueva en `serverUrl` en su próxima versión.
- Si la CLI apunta a la dirección anterior, escribe una línea en stderr con la nueva. Su salida en stdout es la misma.

## [5.2.4] - 2026-12-22

### Cambiado

- Solo interno: los archivos de código más grandes se han dividido en otros más pequeños. La API pública, los eventos, los códigos de error y el comportamiento nativo no cambian.
- Android: AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 y Gson 2.15.0. Su aplicación no necesita una versión nueva del SDK ni de Gradle.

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

- **`native-update deploy --platform android|ios|all`.** Una sola aplicación de Native Update puede tener ahora un paquete distinto para cada plataforma, algo que necesitan los paquetes Hermes de React Native. El valor predeterminado sigue siendo `all`.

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
- **Swift Package Manager.** El paquete incluye un `Package.swift`, que `npx cap add ios` usa en Capacitor 9. CocoaPods (`NativeUpdate.podspec`) sigue funcionando.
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

## [5.1.0] - 2026-12-14

### Añadido

- La versión mínima (capa 3 del flujo de actualización): la versión más antigua que cada plataforma de una aplicación todavía acepta, definida en el servidor por aplicación y plataforma (Android, iOS, escritorio, extensión). `checkUpdateFloor({ trigger })` la lee después del primer pintado en cada arranque en frío y al volver a la aplicación, solo con conexión y nunca con un temporizador. Por debajo de la versión mínima, el plugin ejecuta la actualización inmediata de Play dentro de la aplicación (Android) y una consulta y aplicación OTA por la vía verificada habitual, espera hasta 10 minutos en la primera ejecución y después informa un `notice` con los inicios restantes. Cuando la actualización pasa a ser obligatoria, el modo `observe` mantiene el aviso y el modo `block` informa `block`, que la aplicación muestra a pantalla completa con una única acción, «Actualizar ahora». Una aplicación web siempre recibe `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` y el evento `updateFloorChanged`. `updateFloorNow()` abre la página de la aplicación en la tienda (la app de Play o App Store cuando el enlace es de ellas).
- Cuando la actualización pasa a ser obligatoria, el dispositivo envía un informe de dispositivo atascado: sus últimos 50 intentos de actualizarse con códigos de resultado y tiempos, el plugin, el sistema operativo y el modelo, el tipo de red, las versiones instalada y mínima, y un id de instalación aleatorio. Después de actualizarse envía una señal de recuperación. Ninguno de los dos lleva datos personales.
- `native-update/update-floor`: el mismo cliente sin Capacitor, para una ventana de Tauri o una extensión de navegador, con `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` y `tauriUpdateStep` (las extensiones cuentan días, 7 de forma predeterminada, en lugar de inicios). La función pura `decideFloor()` se exporta para otros entornos.
- `native-update floor get <app>` y `native-update floor set <app> --platform <platform>` leen y cambian la versión mínima de una aplicación mediante la API de administración. Los ajustes que se omiten conservan su valor; una versión mínima nueva recibe su código de versión sugerido.
- La versión mínima necesita la versión del backend que sirve `/v1/update-floor`. Con un servidor anterior, cada consulta responde `allow`, así que nada cambia para una aplicación hasta que se define una versión mínima.

### Obsoleto

- native-update 4.x (Capacitor 8) recibe correcciones de seguridad solo hasta el 14 de febrero de 2027. Después no habrá más versiones; use native-update 5 con Capacitor 9.

## [5.0.4] - 2026-12-08

### Cambios

- `native-update jobs status --wait` y `deploy --wait` escuchan el trabajo en lugar de consultarlo con un temporizador. La respuesta del servicio alojado sobre el trabajo incluye un bloque `live` (Supabase Realtime, el canal propio de la cuenta); la CLI se une a él mediante el WebSocket integrado de Node, vuelve a leer el trabajo al unirse y con cada señal, y se detiene al llegar al límite de diez minutos, como antes. Si el servidor no envía ese bloque o el equipo no puede alcanzar el socket, la CLI hace lecturas espaciadas que empiezan en 2 s y se duplican hasta 30 s.
- Los enlaces del README y de la guía de integración con IA hacia la documentación terminan en barra, que es la dirección que sirve el sitio de documentación, así que ninguno pasa por una redirección.
- `native-update monitor` lee una sola vez el `/api/stats` de un servidor propio y termina; ya no vuelve a leerlo cada cinco segundos. Un servidor sin esa ruta recibe un mensaje que remite al panel.
- El servidor de referencia de `example-apps/node-express` escucha en `127.0.0.1` salvo que `HOST` indique otra cosa (antes escuchaba en todas las interfaces mientras su registro decía loopback), compara las claves en tiempo constante y responde 401 `MISSING_API_KEY` cuando falta la clave, 401 `API_KEY_INVALID` cuando la clave es otra y 400 `MISSING_DEVICE_ID` cuando falta `X-Device-ID`. Las ofertas de actualización incluyen `payloadType: web_bundle`. Una subida rechazada o un cuerpo mal formado recibe su propio estado y mensaje en lugar de un `Invalid upload` genérico, y un archivo de bundle que falta en el disco responde 404.

### Corregido

- `native-update backend create express` genera un servidor que arranca y responde a la consulta de actualizaciones del plugin. Hasta la versión 5.0.3, el `server.js` generado importaba archivos que el comando nunca escribía, por lo que `node server.js` se detenía con `ERR_MODULE_NOT_FOUND`, y sus rutas devolvían datos inventados. Ahora el comando escribe el servidor de referencia de `example-apps/node-express` con su `package.json`, `.env.example`, `.gitignore` y README; `yarn test` falla cuando las dos copias difieren (ISSUE-33).

### Eliminado

- `backend create firebase` y `backend create vercel`: ninguna de las dos plantillas respondía a la consulta de actualizaciones del plugin. Ahora ambas se detienen con el código de salida 1 y remiten a `backend create express` o al servicio alojado. `--with-monitoring` y `--with-admin` muestran un aviso y no cambian nada; añadían rutas que devolvían cifras inventadas.

- `dist/esm/web.js` y su archivo de tipos: una copia sin uso de la implementación web que nada importaba. La implementación web registrada no cambia.

## [5.0.3] - 2026-12-03

### Corregido

- Las aplicaciones Android pueden establecer `nativeUpdateNotificationsEnabled=false` para compilar OTA en primer plano, actualizaciones de la aplicación y reseñas sin el código de notificaciones ni sus permisos de manifiesto. Las llamadas de actualización en segundo plano indican que necesitan compatibilidad con notificaciones. El modo predeterminado conserva las notificaciones en segundo plano.

## [5.0.2] - 2026-12-03

### Corregido

- La CLI usa un escritor ZIP en streaming para crear paquetes, desplegar directorios y generar parches de Flutter; se eliminó la cadena de dependencias vulnerable de `archiver`. Los archivos conservan los directorios vacíos y los nombres Unicode, y rechazan los enlaces simbólicos.

## [5.0.1] - 2026-12-03

### Corregido

- Android lee `plugins.NativeUpdate` de la configuración de Capacitor incluida en la aplicación. Una llamada posterior a `initialize()` sustituye los campos correspondientes. Si la configuración nativa está incompleta, el plugin espera la llamada de JavaScript.
- Las actualizaciones flexibles de Play emiten `appUpdateReady` al terminar la descarga. El plugin solo instala la actualización cuando la aplicación llama a `completeFlexibleUpdate()` después de que la persona decida reiniciar. Esa llamada comprueba que Play tenga una actualización descargada e informa de los fallos.
- La referencia distingue los códigos de error emitidos de seis valores reservados por compatibilidad. También se ajustaron la licencia, el historial del paquete y los ejemplos al código publicado.

## [5.0.0] - 2026-12-01

### Cambios

- Se exige Capacitor 9 como dependencia par y se compila con sus plugins oficiales actuales. La API JavaScript pública, el formato OTA firmado, el protocolo de CLI y el contrato del servidor siguen iguales.
- Android pasa a AGP 9.4.1, Gradle 9.8.2, SDK de compilación 37 y SDK mínimo 26. AGP proporciona Kotlin; AndroidX Core usa `androidx.core:core` 1.19.1. Se mantienen las reglas R8 para consumidores.
- iOS exige versión mínima 16 y la dependencia CocoaPods de Capacitor queda limitada a la versión principal 9.
- El mismo plugin se publica como `native-update-capacitor` 5.0.0. Consulte `docs/MIGRATION.md` para actualizar la aplicación anfitriona.

## [4.4.7] - 2026-12-04

### Corregido

- Las dependencias peer de los plugins de Capacitor 8 se mantienen ahora en la línea 8.x. Una instalación limpia con npm de la CLI 4.4.x ya no elige plugins de Capacitor 9 ni falla antes de que el comando arranque (ISSUE-31).

## [4.4.6] - 2026-11-21

### Cambios

- El README incorpora una tabla «Disponible en» con npm, web, dashboard y documentación, y enlaza «Obtener Native Update». Los enlaces de la guía de integración coinciden. No cambia el código; `SDK_VERSION` pasa a 4.4.6.

## [4.4.5] - 2026-11-20

### Añadido

- `set()` admite `applyOn: 'next-start'`: prepara el paquete para el siguiente inicio en frío sin interrumpir una tarea mediante recarga. `notifyAppReady()` del mismo proceso ya no confirma un paquete que todavía no se ha ejecutado; su primer inicio sí lo confirma y dos inicios sin confirmación aún lo revierten. El valor predeterminado sigue siendo `'now'`. Se comprobó en Android con Growthify el 20-11-2026: preparación en el primer inicio sin recarga y ejecución y confirmación en el segundo.
- En iOS, `next-start` deja intacta la WebView abierta. Aún se debe comprobar en un Mac la restauración del paquete aplicado durante un inicio en frío.

## [4.4.4] - 2026-11-20

### Corregido

- **`deploy --ota-tag` y `ota-tag` leen el `versionName` correcto** (ISSUE-20). Antes, la CLI tomaba el primer `versionName "…"` del archivo Gradle, incluso en comentarios o mensajes de error, y calculaba mal `--min-native` y la etiqueta. Ahora solo considera una instrucción `versionName` al comienzo de una línea fuera de comentarios, resuelve `versionName appVersionName` mediante `appVersionName = "3.30.0"` y acepta únicamente `x.y.z`.

## [4.4.3] - 2026-11-20

### Cambios

- Android registra `NativeUpdate: Built <bundle> from a <n>-byte patch` cuando reconstruye desde un parche `NUDELTA/1`. Se verificó en un teléfono con el servidor real: parches de 33 y 77 KB para un paquete de 326 KB. Si no aparece la línea, se descargó el ZIP completo.
- El ejemplo React Capacitor llama a `notifyAppReady()` después de `configure()`; antes, los paquetes se revertían tras dos inicios.

## [4.4.2] - 2026-11-20

### Cambios

- **`deploy --ota-tag` y `ota-tag` eligen la versión de la etiqueta.** Si `package.json` no supera el `versionName` nativo, la etiqueta parte del siguiente parche de ese `versionName`. Una web 1.1.11 con binario 1.3.0 publica `1.3.1-nu1`, la versión que deberá llevar la siguiente publicación de tienda. La 4.4.1 rechazaba ese caso. Un `--version` explícito todavía se rechaza si no supera la versión nativa.

### Servidor (marca `2026.11.20.3`)

- La subida acepta etiquetas OTA como `1.16.1-nu2`, hasta 50 caracteres. Antes de esta marca, las subidas de 4.4.1 con `--ota-tag` recibían 422. El encabezado del canal se ordena mediante `version_compare`, de modo que una versión de tienda queda por encima de sus etiquetas. El formulario del dashboard también las admite.

## [4.4.1] - 2026-11-20

Las etiquetas OTA permiten publicar una corrección web como `<version>-nu<N>`, por ejemplo `1.16.1-nu2`. La aplicación puede indicar que esa compilación llegó por OTA y aún debe incorporarse a una versión de tienda.

### Añadido

- `deploy --ota-tag nu` publica `<versión de package.json>-nu<N>`. N cuenta los paquetes OTA de esa versión en el canal y vuelve a 1 al cambiar la versión. `--min-native` toma por defecto el `versionName` de Gradle para impedir que el paquete llegue a binarios sin los plugins necesarios. Se rechazan versiones que no superen la nativa, con indicación de aumentar el parche: un dispositivo 1.16.0 no recibe `1.16.0-nu1`, que se ordena por debajo de 1.16.0.
- `deploy --dry-run` muestra versión, canal y versión nativa mínima sin subir nada.
- `ota-tag` imprime solo la siguiente etiqueta para procesos que firman localmente y deben usar la misma versión en `bundle create`.
- Se exporta `compareVersions`, la comparación de versiones única del plugin para aplicaciones consumidoras.

### Corregido

- Un único orden de versiones se usa en JavaScript y Android. Antes, JavaScript ordenaba las etiquetas como texto: `1.16.1-nu10` quedaba por debajo de `-nu9`; otras funciones dividían `1-nu1` por puntos y lo interpretaban como cero. Android ignoraba la etiqueta y podía eliminar un `-nu2` pendiente por creerlo no más reciente que `-nu1`. PHP `version_compare` ya los ordenaba correctamente.

## [4.4.0] - 2026-11-20

Actualizaciones de código Dart para Flutter. El plugin Capacitor no cambia; esta versión incorpora la CLI y el protocolo para el SDK Flutter 1.1.0 (`native_update` en pub.dev).

### Añadido

- `bundle flutter-patch <release.apk>` convierte un APK de producción en un parche de código Dart (`lib/<abi>/libapp.so`) y escribe el motor compatible junto a él (`.runtime-keys`, SHA-256 del `libflutter.so` del APK).
- `deploy --payload-type dart_aot` sube el parche; `--runtime-keys` sustituye la lista de motores, que por defecto se lee del archivo hermano `.runtime-keys`.

### Servidor (marca `2026.11.20.1`)

- Una versión puede ser `dart_aot`. Solo se ofrece a una aplicación Flutter que solicite código y use uno de sus motores. Otro motor recibe `RUNTIME_MISMATCH`; ningún otro SDK recibe ese tipo.

### Comprobado en un teléfono con el servidor real

- El parche carga en el siguiente inicio en frío. Dos inicios sin confirmación lo revierten y ya no se ofrece (`ROLLED_BACK`). Se rechazan una clave de motor equivocada y una firma falsificada. Instalar otro APK aparta el parche, incluso si conserva los campos de versión.

## [4.3.0] - 2026-11-19

El protocolo identifica qué SDK consulta, como base para SDK nativos Android, Flutter y React Native que comparten licencia y backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Añadido

- Cada comprobación envía `X-Client-Sdk: capacitor` y `X-Sdk-Version` en web, Android e iOS. El servidor solo ofrece paquetes que pueda ejecutar ese cliente.
- `payloadType` se añade a la respuesta; Capacitor solo recibe `web_bundle`.
- `deploy --payload-type <web_bundle|assets>` usa `web_bundle` por defecto. La API de gestión añade `payload_type` (OpenAPI 1.2.0).

### Servidor

- Las versiones llevan `payload_type`. Capacitor o React Native no reciben `assets`; Android nativo, Flutter o iOS nativo no reciben `web_bundle` (`PAYLOAD_NOT_SUPPORTED`). Un cliente antiguo sin la cabecera se trata como Capacitor y continúa recibiendo sus paquetes web. El registro del dispositivo conserva el SDK y su versión.

## [4.2.4] - 2026-11-19

Correcciones nativas Android detectadas y comprobadas en un teléfono físico. Exigen un nuevo binario de tienda o instalación directa; un paquete OTA no puede llevarlas.

### Corregido

- Un `configure({ config })` plano sin `maxBundleSize` impedía iniciar OTA porque los campos opcionales se leían con métodos JSON que fallaban al faltar una clave. Ahora se leen de forma segura (ISSUE-14).
- Una comprobación fallida se presentaba como «sin actualización». Ahora registra el motivo y `checkForUpdate()` rechaza con `NETWORK_ERROR`, igual que en web.
- `applyUpdate()` no encontraba el paquete descargado porque Android devolvía `list()` como texto. Vuelve a ser una matriz, y evita descargarlo dos veces (ISSUE-15).
- El `configure()` del propio paquete aplicado se rechazaba por bloqueo. Una configuración repetida e idéntica se acepta; cambiarla aún exige `reset()` (ISSUE-16).
- Se perdía el paquete aplicado en cada inicio en frío. Ahora se guarda la ruta donde Capacitor la restaura y se retira un paquete de un binario nativo anterior tras actualizar desde la tienda (ISSUE-17).
- Los paquetes antiguos permanecían indefinidamente. Después de un inicio sano se conservan el activo, el destino de reversión y una descarga preparada más reciente; `delete({ keepVersions })` nunca borra el activo ni el de reversión (ISSUE-18).
- Los resultados de reseña usan `displayed` y `canRequest` en Android e iOS; `shown` y `allowed` se conservan por una versión menor (ISSUE-11).

## [4.2.3] - 2026-11-16

### Cambios

- La CLI usa `commander` 15 sin cambiar comandos ni opciones. Los paquetes se recompilaron con Rollup 4.68 y Node 26.13.1 LTS; dependencias actualizadas. El paquete y CLI siguen necesitando Node 24.16 o posterior.

## [4.2.2] - 2026-11-04

### Corregido

- Se evitó el error `Capacitor plugin "App" already registered`: los paquetes incorporaban copias internas de `@capacitor/app` y `@capacitor/device`. Ahora todos los `@capacitor/*` son externos y esos dos son dependencias pares opcionales. No cambia la API.

### Cambios

- CLI con `ora` 10, cuyo mínimo Node 22 ya queda por debajo del paquete. Dependencias estables actualizadas.

## [4.2.1] - 2026-10-30

### Corregido

- Las versiones Android con R8 incluyen reglas para consumidores mediante `consumerProguardFiles`. Con `minifyEnabled true`, la aplicación no necesita reglas propias. Antes, una aplicación sin Google Play Services fallaba por `com.google.android.gms.common.annotation.NoNullnessRewrite`, usado por la biblioteca de reseñas Play Core. Elimine cualquier `-dontwarn` añadido para ello. No cambia la API.

## [4.2.0] - 2026-10-26

### Añadido

- Bloqueo de entrega por plan: `checkForUpdate()` y `getLatest()` devuelven `held: true`, la versión retenida y `heldMessage` si el servicio alojado tiene una versión nueva, pero la cuenta del desarrollador lleva más tiempo del período de gracia por encima del límite de su plan. `available` sigue en `false`; no se descarga nada. Se admite en web, Android e iOS. Los servidores que omiten el campo siguen funcionando.

## [4.1.2] - 2026-10-26

### Cambios

- Desde esta versión rige la Native Update License (`LICENSE`): instalación y uso gratuitos en aplicaciones propias con cuenta Native Update o servidor propio compatible, sin redistribución independiente del paquete. Versiones anteriores conservan su licencia MIT. Native Update es un servicio alojado y no un proyecto de código abierto.
- README y guía de integración dejan de describir un backend Laravel instalable. Las opciones admitidas son el servicio alojado o su propio servidor que implemente el contrato. No cambia código ni API.

## [4.1.1] - 2026-10-21

### Cambios

- Se actualizaron dependencias compatibles de Capacitor 8, CLI, compilación, lint y pruebas sin cambiar la API pública. TypeScript permanece en la línea 6.0 segura para los proyectos.
- Se actualizaron Chalk y Express de la CLI. Se comprobaron entradas ESM y CommonJS y la ayuda de la CLI desde el paquete candidato.

## [4.1.0] - 2026-09-05

### Corregido

- La firma local ya puede subirse (ISSUE-08). Existía `builds.signature` y la comprobación la devolvía, pero ninguna ruta de subida la aceptaba: `bundle sign` producía un `.sig` que nunca llegaba al servidor, todas las versiones tenían `signature: null` y los dispositivos con `requireSignature: true` las rechazaban. Ahora `POST /apps/{app}/builds` acepta `signature` en dashboard y API pública, la almacena y la transmite al dispositivo.

### Añadido

- `deploy --signature <file>` y detección automática del `.sig` junto al ZIP permiten el proceso completo de firma local.
- `bundle sign` registra `bundleSha256` en `.sig`; `deploy` rechaza una firma cuya suma no corresponda al ZIP enviado. El servidor no tiene la clave pública del cliente para comprobarlo y una firma obsoleta produciría una versión rechazada por todos los dispositivos.

### Notas

- Una firma aportada por el cliente prevalece sobre la firma del servidor; sustituirla provocaría fallos en el dispositivo.
- El servidor deliberadamente no verifica la firma del cliente: no posee esa clave pública. El dispositivo la verifica contra la clave incluida en el binario y rechaza la discrepancia.

## [4.0.2] - 2026-08-06

### Corregido

- La comprobación deja de ofrecer paquetes activos con versión igual o anterior a la del dispositivo; la función pública TypeScript aplica la misma regla como defensa adicional.
- `current()` informa el `versionName` del binario Android mientras están activos los recursos web originales, evitando que una instalación nueva parezca 1.0.0 y reciba una versión inferior.

### Despliegue del backend necesario

- Despliegue la protección contra rebajas y compruebe que `/api/version` devuelva `2026.08.06.2`.

## [4.0.1] - 2026-08-05

### Corregido

- El paquete publicado excluye el estado anidado de instalación Yarn y declara explícitamente los metadatos normalizados `bin` y repositorio. El código en ejecución no cambia respecto a 4.0.0.

## [4.0.0] - 2026-08-05

### Añadido

- Entrega delta real. El backend crea parches deterministas `NUDELTA/1` de copia y datos literales a partir de las últimas tres versiones activas compatibles. Solo guarda parches menores al 85 % del ZIP completo. Web, Android e iOS verifican suma del parche, suma de origen, límites de operaciones, tamaño y suma final; cualquier fallo recurre al paquete completo firmado.
- Controles GitHub Actions para plugin, web, backend Laravel, Android, iOS, CLI, ejemplos, dependencias, artefactos y ausencia de mapas de fuentes.
- Pruebas TypeScript de delta y pruebas Laravel de reconstrucción y descargas firmadas; 426 pruebas de backend con 1253 aserciones y 83 pruebas del plugin Android.

### Cambios

- Exige Capacitor 8, Node 24.16+, Java 21, Android API 26+, compile/target SDK 36 y Gradle 8.14.5; dependencias compatibles actualizadas en todo el monorepositorio.
- El protocolo y las verificaciones usan `RSA-SHA256` (RSASSA-PKCS1-v1_5 con SHA-256), acorde con el firmante del backend. Se eliminaron afirmaciones incorrectas sobre RSA-PSS y ECDSA.
- La configuración queda bloqueada tras inicializar. `setUpdateUrl()` sigue como método obsoleto sin efecto; un cambio exige `reset()` y otra llamada a `initialize()` o `configure()`.
- Android guarda configuración sensible con una clave AES-256-GCM de Android Keystore no exportable en vez de `EncryptedSharedPreferences`; iOS usa entradas Keychain exclusivas del dispositivo.
- Revelar secretos recuperables de claves API y tokens exige POST, límite de frecuencia, auditoría y cabeceras `no-store`. La sustitución de keystore valida ZIP y sube el objeto privado nuevo antes de borrar el anterior.

### Corregido

- Desajustes en argumentos y resultados del puente nativo, métodos iOS omitidos, inicializaciones resueltas dos veces, auxiliares de segundo plano que no funcionaban, respuestas falsas del worker, seguimiento de cancelaciones, borrado de ZIP firmados al arrancar y comprobaciones inconsistentes de HTTPS, hosts y rutas.
- Los cambios de plan de suscripción PayPal llaman a la operación de revisión admitida por el proveedor.
- Ejemplos y fragmentos de marketing usan el nombre real del paquete, configuración v4, manifiesto firmado, descarga con delta y API Capacitor 8.

### Despliegue del backend necesario

- Aplique `2026_08_05_000001_create_delta_patches_table.php`, reconstruya cachés Laravel, reinicie PHP-FPM si OPcache lo exige y compruebe que `/api/version` devuelva `2026.08.05.1`.

## [3.4.2] - 2026-07-25

### Corregido

- Las compilaciones Android de producción fallaban en todas las aplicaciones consumidoras: `android/build.gradle` usaba `getDefaultProguardFile('proguard-android.txt')`, rechazado por el Android Gradle Plugin actual porque incluye `-dontoptimize`. Gradle lo evaluaba en configuración, por lo que `processReleaseManifest` y `bundleRelease` fallaban aunque `minifyEnabled false`. Ahora usa `proguard-android-optimize.txt`. Ya no hacen falta parches Yarn locales para esto.

### Cambios

- El archivo `Readme.md` pasó a `README.md` y adoptó la estructura canónica del paquete. Antes faltaban anclas en 24 secciones, índice y enlaces absolutos; algunos enlaces relativos fallaban en npm. Se añadieron limitaciones, historial y palabras clave y se probaron los enlaces.
- Se añadió `funding` y se acortó `description` para corresponder a la promesa de una línea del README.
- Se eliminó `.npmignore`, inoperante ante la lista permitida `files` y contradictorio con la publicación de `CHANGELOG.md`. Los paquetes antes y después contenían los mismos 136 archivos.

## [3.4.1] - 2026-07-25

### Corregido

- `require('native-update')` devolvía `{}` a consumidores CommonJS, mientras ESM ofrecía 28 exportaciones. Con `"type": "module"`, Node interpretaba el archivo CommonJS `dist/plugin.cjs.js` como ESM. Ahora se emite `dist/plugin.cjs` y se ajustan `main` y `exports["."].require`. Los mismos bytes con `.cjs` ofrecen 28 exportaciones y con `.cjs.js`, ninguna. `dist/plugin.esm.js` sigue intacto.
- `repository` señalaba la documentación y no un repositorio Git; ahora apunta a `git+https://github.com/aoneahsan/native-update.git` con tipo `git`.
- `cli/CLAUDE.md` y `cli/AGENTS.md` se incluían en el paquete por la entrada `"cli/"`. Se excluyeron con `!**/CLAUDE.md` y `!**/AGENTS.md`; el paquete bajó de 138 a 136 archivos sin perder artefactos reales. No cambió la ejecución ESM.

## [3.4.0] - 2026-07-23

### Añadido

- La API pública de gestión cubre el ciclo completo de aplicaciones: crear, editar y eliminar; listar, crear, rotar, revelar, restringir, revocar, marcar como obsoletas y borrar claves API; ver clave pública y huella, crear y rotar la clave de firma sin exponer la privada; y guardar una copia privada ZIP del keystore de hasta 10 MB, descargable solo mediante API. CI puede aprovisionar y administrar una aplicación sin dashboard. OpenAPI 1.1.0 está en <https://docs.nativeupdate.com/openapi/public-api.json>; Markdown sin front matter en `/raw/*.md`, listado por `/raw/manifest.json`.
- El alcance `all_apps` permite que un token cubra todas las aplicaciones propias, incluso las futuras. Crear una aplicación con token de alcance específico la incorpora automáticamente. `GET /token` informa `all_apps`.
- Se añadieron permisos de borrado optativos `apps.delete` y `keys.delete`, además de `builds.delete`, desactivados por defecto. Sin el permiso corresponde `403 TOKEN_PERMISSION_DENIED`. Los propios tokens siguen siendo exclusivos del dashboard.
- `mandatory` se admite al subir o editar; `BUILD_NOT_READY` impide activar una versión antes de terminar la subida; `enabled` pausa o reanuda el despliegue junto al porcentaje, donde 0 detiene.
- La CLI incorporó `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` y `apps keystore upload|info|download|delete`, autenticados con `NATIVE_UPDATE_TOKEN`.

### Backend

- Requiere despliegue de controladores y rutas nuevas, migraciones de keystore y `all_apps`, y volver a ejecutar el seeder de permisos para `apps.delete` y `keys.delete`. Pasaron 423 pruebas PHPUnit.

## [3.3.1] - 2026-07-16

### Cambios

- El README documenta la API pública de gestión y los comandos CLI de publicación añadidos en 3.3.0.

### Corregido

- En el dashboard, el formulario de tokens insertaba un `<Badge>` de bloque dentro de `<p>`, produciendo DOM incorrecto aunque typecheck, lint y build pasaran. Se detectó al ejecutar la página.

## [3.3.0] - 2026-07-16

### Añadido

- La API pública de gestión en `https://api.nativeupdate.com/api/public/v1` permite listar aplicaciones, subir y publicar paquetes, promover entre canales, ajustar la distribución y borrar desde CI o clientes autorizados. Especificación: <https://docs.nativeupdate.com/openapi/public-api.json>.
- Tokens de acceso `nu_pat_…` creados en **Access Tokens**: alcance por aplicaciones, recursos fuera de alcance devuelven 404 para no revelar aplicaciones ajenas; permiso `manage` para lectura y publicación, `builds.delete` optativo; secretos recuperables o rotables, con invalidación inmediata del anterior. Se distinguen de las claves `nu_app_…` del dispositivo. La API pública no ofrece CORS: un token sin restricción de origen debe permanecer en CI, nunca en el navegador.
- La subida `POST /apps/{app}/builds` devuelve `202` y `{job_id, status_url}`. Los dispositivos no reciben la versión hasta `GET /jobs/{jobId}` con estado `completed`; un fallo informa `error`, no publica y envía correo al propietario.
- CLI: `deploy <webDirOrZip> --app <app> [--wait]` empaqueta si hace falta, sube y opcionalmente espera hasta que esté publicada, saliendo con error si falla. También `token info`, `apps list`, `builds list|promote|rollout|status|delete` y `jobs status`. Se recomienda `NATIVE_UPDATE_TOKEN` frente a `--token`, que puede filtrarse a registros; `NATIVE_UPDATE_SERVER` permite backend propio.

### Cambios

- La lógica de subida (duplicados, orden monótono, almacenamiento directo o en cola y promoción sin copiar bytes) se compartió en `BuildUploadService`, evitando diferencias entre dashboard y API sin cambiar el comportamiento del primero.

### Backend

- Requiere dos migraciones (`access_tokens` y `access_token_app`, `api_jobs`) y volver a ejecutar `RolesPermissionsSeeder` para `access-tokens.manage`.

## [3.2.0] - 2026-07-14

### Añadido

- Las claves `nu_app_…` pueden incluirse en la aplicación y restringirse en **Apps → API Keys → Restrictions**, sin proxy propio. Web admite orígenes exactos o comodín `https://*.example.com`, verificados contra `Origin`; la API de dispositivos permite CORS, pero la restricción por clave controla el acceso. Android usa nombre de paquete y huella SHA-256/SHA-1 del certificado; iOS, identificador de paquete. Sin restricciones, la clave sigue válida desde cualquier lugar. Un cliente no permitido recibe `403 API_KEY_RESTRICTED` sin revelar la lista.
- `LiveUpdate.getAppIdentity()` devuelve identidad Android (applicationId y huellas), iOS (bundle ID) o web (`{ platform: 'web' }`). Úselo para añadir `X-Android-*` o `X-Ios-*` en peticiones propias; el plugin lo hace automáticamente en consultas nativas.

### Notas

- Las restricciones nativas exigen native-update 3.2.0 o posterior; los binarios anteriores carecen de cabeceras y serán bloqueados. Las restricciones web funcionan con cualquier versión. Las cabeceras nativas las declara el cliente y detienen reutilización casual y abuso de cuota, no a quien las reproduzca deliberadamente; el navegador impone `Origin` en web.

## [3.1.5] - 2026-07-14

### Cambios

- `repository` de npm apuntó a la documentación pública en lugar del repositorio privado, que devolvía 404 al público. Solo metadatos; sin cambio de código, API o ejecución.

## [3.1.4] - 2026-07-14

### Corregido

- `bundle create --version <v>` ya funciona. La opción raíz `-V, --version` de Commander absorbía el argumento tras el subcomando e imprimía la versión de la CLI. `enablePositionalOptions()` en programa y comandos principales dirige las opciones al subcomando correcto. `-v` y la versión raíz no cambian.
- `bundle create` deja de fallar al importar `archiver` v8, que es ESM y solo tiene exportaciones con nombre. Se usa `ZipArchive` y `new ZipArchive({ zlib: { level: 9 } })`; el flujo `.pipe()`, `.directory()`, `.finalize()` no cambia.

## [3.1.3] - 2026-07-14

### Corregido

- Las comprobaciones nativas Android/iOS ahora usan el contrato real. Antes llamaban a `{serverUrl}/check` sin autenticación y respondían «actualizado» para siempre. Ahora usan `/v1/updates/check?channel=…` con `X-API-Key`, `X-Device-ID` estable por instalación, `X-Current-Version` activa, `X-Platform` y `X-App-Version`, y analizan `version`, `downloadUrl`, `checksum`, `signature`, `size`, `mandatory` y `releaseNotes`.
- `initialize(PluginInitConfig)` plano ahora configura las capas nativas. Antes solo aceptaban `{ config: {...} }`; ahora se normalizan ambas formas y `UpdateConfig` anidado.
- `LiveUpdateConfig.apiKey` permite que `configure({ liveUpdate })` transmita la clave al gestor y a Android/iOS.
- `getLatest()` web dejó de ser un stub `{available:false}` y consulta `/v1/updates/check`.
- `@capacitor/filesystem` y `@capacitor/preferences` pasaron a dependencias pares: la web los importaba estáticamente y las aplicaciones consumidoras no recibían aviso de instalación.
- `INVALID_API_KEY_FORMAT` indica cómo crear una clave `nu_app_…` en el dashboard.

### Añadido

- Gestión de claves API en backend y dashboard: crear hasta tres activas, rotar invalidando la anterior, borrar y revelar en cualquier momento. Se guardan cifradas junto al hash de búsqueda; las anteriores a esta versión solo pueden rotarse. Auditoría en base de datos y límites: crear 1/h, rotar 1/h por clave y máximos de 10/30 días y 20/180 días por acción, con `429` y tiempo de espera. ConfigPage genera ejemplos con el bundle ID, la clave y la URL reales.

### Cambios

- La regla canónica de `serverUrl` es `https://api.nativeupdate.com/api`; el plugin añade `/v1/updates/check`. Se corrigieron ejemplos `…/api/updates` y un host antiguo de MIGRATION.md.
- El ejemplo Node/Express implementa autenticación `X-API-Key`, nombres de campos, sumas SHA-256 al subir y comparación SemVer; antes representaba un contrato ficticio.
- La documentación canónica pasó a [docs.nativeupdate.com](https://docs.nativeupdate.com), Docusaurus en GitHub Pages. Los enlaces anteriores `/docs/*` redirigen a las páginas correspondientes.
- El paquete npm contiene un conjunto de documentos seleccionados y pasó de 321 a 134 archivos; la planificación interna ya no se publica.
- Se consolidaron las guías duplicadas y se corrigieron configuración anidada, `SyncResult.status`, `canRequestReview().canRequest`, eventos, ruta `/v1/updates/check` y host del backend.
- El ejemplo React Capacitor eliminó opciones inoperantes y un bloque obsoleto de Firebase, retirado del SDK en 3.0.0.

## [3.1.2] - 2026-07-14

### Corregido

- El README de npm eliminó afirmaciones falsas sobre Yarn workspaces y tres ejemplos con Firebase: existen dos aplicaciones de ejemplo y se usa `portal:`. Sustituyó el apartado de scaffolding por el contenido real del paquete, cambió `startImmediateUpdate` por `performImmediateUpdate`, corrigió `SyncResult.status` y `getLatest()`, y actualizó Capacitor 8 y el host del backend.
- AI-INTEGRATION-GUIDE.md se alineó con `UpdateConfig` anidado, el enum de `SyncResult.status`, `download({url, version, checksum})`, `canRequestReview().canRequest`, eventos, `/v1/updates/check`, ausencia de `bundle upload` y las bibliotecas Play ya incluidas.
- El visor de documentos web deja de interpretar el HTML de la SPA como Markdown. Rechaza respuestas HTML de rutas inexistentes y usa el archivo real; el enlace «Ver Markdown sin procesar» apunta a un `.md` existente.

### Cambios

- `package.json` raíz es la única fuente de versión. La CLI ya lo leía; la web ahora lo incorpora en `__APP_VERSION__`, JSON-LD, `humans.txt` y `llms-full.txt` al compilar; `cli/package.json` no declara otra versión.
- Las copias `website/package-docs` se sincronizan desde la raíz en cada compilación mediante `yarn sync:package-docs`, sin publicar documentos internos nuevos.

## [3.1.1] - 2026-07-13

### Corregido

- `src/core/update-check.ts` centraliza el contrato `/v1/updates/check` para `plugin.ts`, el gestor de versiones y el planificador de segundo plano. Antes, los últimos consultaban rutas inexistentes (`/check`, `/updates/latest`).

### Cambios

- Las rutas `/app-version` del módulo nativo de tienda se documentan como extensiones para backends propios, no como rutas alojadas. La API pública no cambia.

## [3.1.0] - 2026-07-02

### Añadido

- `package.json` define exportaciones condicionales `types`, `import` y `require` con acceso `./dist/*` y `./cli/*`, manteniendo importaciones profundas y campos `main`, `module`, `types`, `unpkg`.
- `website/.env.production` fija la URL de producción; `.env` de desarrollo puede apuntar a localhost.
- Un índice compuesto `builds(app_id, channel, status, created_at)` elimina ordenación adicional de la consulta de versiones.

### Cambios

- Las dos escrituras por petición de comprobación (actividad y análisis) se realizan tras responder; la búsqueda de la última versión se almacena 45 segundos y se invalida ante eventos del modelo. El reparto porcentual sigue calculándose por dispositivo.
- `analytics:cleanup` también poda `analytics_events` en lotes de 5000, evitando crecimiento ilimitado.
- `validateUpdate()` web reutiliza los bytes descargados y no vuelve a descargarlos para calcular el hash.
- La animación de la página inicial carga de forma diferida, retirando unos 44 KB de Framer Motion del primer renderizado.
- Firebase Hosting se consolidó en la raíz con caché inmutable para recursos con hash y revalidación de HTML.
- CORS deja de admitir credenciales, innecesarias para autenticación por token Bearer.

### Eliminado

- Nueve variables Firebase antiguas, diez líneas de depuración comentadas en `src/web.ts` y dos archivos de pruebas de plantilla.

### Corregido

- Documentos corregidos: backend Laravel 13, pruebas PHPUnit y host `api.nativeupdate.com`.

## [3.0.1] - 2026-05-11

### Añadido

- Se publicó un sitio Docusaurus con 58 páginas: referencia SDK (23), CLI (9), backend (5), plataformas (3), tutoriales (2), guías prácticas (6), conceptos (6), primeros pasos (2), presentación y descripción. El repositorio hermano `native-update-docs/` se desplegó entonces en Firebase Hosting como `docs.nativeupdate.com`. Incluyó `robots.txt` con más de 30 bots permitidos, `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt`, índices y sitemap, y tres bloques JSON-LD por página.
- `docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md` añadió diez apartados de revisión: dependencias, autenticación, autorización, CORS/CSRF, integridad, archivos, datos, operación, móviles, nueve rutas de ataque y revisión final.
- `docs/PERFORMANCE.md` y `tools/bench/` añadieron micropruebas Vitest de SHA-256 y RSA-SHA256, objetivos de calibración y proceso de investigación.
- El flujo de ejemplo de GitHub Actions compilaba y firmaba un paquete OTA de `example-apps/react-capacitor`, lo adjuntaba a cada GitHub Release y se ejecutaba semanalmente para detectar desviaciones.
- El ejemplo React Capacitor añadió tarjetas de App Update, App Review y Background Update, con `allowMeteredConnection` y `nextCheckTime`, junto al flujo Live Update existente.

### Corregido

- La web retiró una tarjeta de ejemplo Firebase eliminada en 3.0.0 cuyo enlace devolvía 404 y contradecía la arquitectura vigente.

### Documentación

- La revisión de preparación produjo `docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md` con tres seguimientos y siete superficies verificadas. `docs/MARKETING_WEBSITE_TRACKER.md` quedó marcado como sustituido. El README del ejemplo explicó por qué mantiene React 18 aunque el plugin no depende de la versión de React.

### Cerrado

- Terminó la revisión de preparación de diez lotes iniciada el 08-05-2026. El registro principal fue `docs/tracking/production-readiness-audit-tracker.json`; se estableció una pausa de siete días hasta el 18-05-2026.

## Borrador de desarrollo 3.0.0 (no publicado) — 2026-05-04

### Eliminado (incompatible)

- Se retiró el backend Firestore, incluidos `backendType: 'firestore'` y la configuración `firestore`. El plugin usa HTTP con el servicio alojado o un servidor compatible; las aplicaciones deben pasar a `serverUrl` y `apiKey`. Consulte [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md).
- Se eliminó `src/firestore/` con `FirestoreClient`, `ManifestReader`, reglas, índices, esquema y la exportación `FirestoreConfig`.
- Se retiró `example-apps/firebase-backend/`; `example-apps/node-express/` muestra el contrato HTTP `/v1/updates/check`.

### Cambios

- Los tipos de despliegue, dispositivo y comprobación pasaron a `src/types/rollout.ts` y se exportan desde la raíz. `FirestoreTimestamp` se sustituyó por `RolloutTimestamp` (`number | string | Date`) y `toEpochMs()`.
- El servicio de autenticación web eliminó su copia del perfil Firestore: el middleware Laravel `ValidateFirebaseToken` ya crea o actualiza al usuario desde las reclamaciones verificadas.

## [2.0.0] - 2026-04-18

### Nativo: Android e iOS

- En cada inicio en frío se vuelve a calcular la suma del paquete OTA activo y, si se configuró clave pública y hay firma, se verifica de nuevo. Una discrepancia revierte al paquete anterior comprobado y emite `updateStateChanged` con `status: 'ROLLBACK'`, cerrando una vía de manipulación en disco.
- Al activar un paquete se marca pendiente de confirmación. Cada inicio sin `notifyAppReady()` aumenta un contador y dos fallos provocan reversión automática, incluso si la aplicación falla antes de poder confirmar el arranque.
- Los metadatos almacenan la firma junto con la suma para repetir las verificaciones sin manifiesto ni otra descarga.
- La extracción ZIP en iOS rechaza enlaces simbólicos, rutas absolutas y entradas fuera del destino, y limita los datos descomprimidos a 500 MB. Esto impide salir del directorio o agotar el almacenamiento. Android no extraía entonces dentro del plugin.
- El almacenamiento seguro pasó a ser obligatorio: Android usaba `EncryptedSharedPreferences` respaldado por Keystore; iOS, Keychain. `secureStorage: false` se ignora. En web se eliminaban `apiKey`, claves públicas y campos sensibles de la configuración guardada en `localStorage`; la aplicación debía pasarlos en cada `initialize()`.
- Los tres puntos de encolado Android para tareas periódicas, únicas y acciones de aviso recibieron espera exponencial desde 30 segundos; el worker limitó cada ejecución a cinco reintentos y unos 15 minutos para evitar gasto de batería.
- iOS clasificó errores de `BGTaskScheduler.submit` (`notPermitted`, demasiadas tareas, no disponible) y canceló solicitudes previas antes de reprogramar. La aplicación debía declarar `com.aoneahsan.nativeupdate.background` en `BGTaskSchedulerPermittedIdentifiers` de su propio Info.plist.

### Seguridad (incompatible)

- La firma falla de forma cerrada: con `publicKey`, `requireSignature` o `enableSignatureValidation`, una firma ausente produce error en vez de pasar inadvertida.
- `verifyChecksum(data, '')` también produce error; cada manifiesto OTA necesita una suma SHA-256.
- Se guarda la versión máxima aplicada por canal en Preferences para impedir instalar una inferior incluso si se borró el estado activo.
- `setUpdateUrl()` se declaró obsoleto y sin efecto; la URL queda fijada en `initialize()` para impedir que una WebView comprometida redirija descargas. Un cambio de servidor exigía reinicializar.
- Se retiró `allowDowngrade` de `UpdateOptions`: una reversión debe ser un flujo separado, no una opción de producción.
- Se retiraron `enableEncryption`, `encryptionKey` y `encryptionSalt`: el cifrado solo existía en web y la opción daba una garantía falsa en Android/iOS. La integridad se basaba en firma, suma y HTTPS. Este registro histórico mencionaba RSA-PSS/ECDSA; versiones posteriores normalizaron RSA-SHA256.

### Backend (`native-update/backend`)

- La comparación de sumas de claves API usa `hash_equals`, resistente a diferencias de tiempo.
- La descarga comprueba de nuevo que `build->app_id` corresponda a la aplicación autenticada.
- Los identificadores de dispositivo se guardan como HMAC-SHA256 con `APP_KEY` en `analytics_events` y `device_activities`, evitando correlación directa desde la base de datos.
- La subida rechaza versiones inferiores o iguales al encabezado del canal salvo un flujo explícito de reversión.
- Se añadió `GET /api/health` público para supervisión y un límite adicional `throttle:600,15` a `/api/v1/*`.
- `.env.example` usó valores de producción: `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, `LOG_CHANNEL=daily`, `DB_CONNECTION=mysql`.
- Las URL firmadas de descarga incorporan suma y `app_id`; `BundleController::download` los contrasta con el registro y rechaza con 403 una URL reproducida para una versión archivada.
- La caducidad de URL pasó de cinco a 30 minutos, configurable mediante `NATIVE_UPDATE_DOWNLOAD_TTL_MIN`, para descargas móviles lentas.
- El backend transmite el ZIP mediante Laravel sin redirigir al objeto, conservando autenticación, límites y auditoría.
- `SigningKey::getPrivateKey()` memoriza la clave descifrada por petición; `rotate()` y `revoke()` vacían esa caché.

### Optimización

- `resumeDownload()` distingue HTTP 206 de 200: une el fragmento previo solo si la respuesta es parcial; antes podía duplicarlo y corromper el ZIP.
- `downloadWithRetry` añade variación aleatoria ±25 % a la espera exponencial, evitando reintentos simultáneos de muchos clientes tras un fallo común.
- Tras aplicar correctamente, la limpieza automática conserva tres paquetes: activo y dos recientes. `cleanupOldBundles: false` desactiva ese comportamiento.

### Pagos (incompatible)

- Se retiraron Stripe y Cashier; PayPal (`srmklive/paypal`) asumió el flujo de suscripción y el webhook pasó a `/api/webhooks/paypal`. `PayPalWebhookController` verificaba las transmisiones con `verifyWebHook` del proveedor.
- La migración `2026_04_18_000001_add_paypal_provider_to_subscriptions` añadió campos independientes del proveedor a `subscriptions`, `subscription_items` y `users`; los campos `stripe_*` permanecieron anulables durante una versión para facilitar una reversión.
- `.env.example` sustituyó `STRIPE_*` por `PAYPAL_MODE`, `PAYPAL_LIVE_CLIENT_ID`, `PAYPAL_LIVE_SECRET`, `PAYPAL_LIVE_APP_ID`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_ENTERPRISE` y `PAYPAL_WEBHOOK_ID`.
- El modelo `User` retiró el trait Cashier `Billable` y añadió `activeSubscription()`.

### Migración

- `allowDowngrade: true` en `UpdateOptions` ya no permite aplicar un paquete anterior; quite la opción y use una reversión específica.
- `enableEncryption`, `encryptionKey` y `encryptionSalt` se ignoran en `initialize()` y `configure()`; use firma y suma para integridad.
- `setUpdateUrl()` en ejecución muestra aviso de obsolescencia y no cambia nada; pase `serverUrl` a `initialize()`.

## [1.4.9] - 2026-03-11

### Añadido

- Lectura de manifiestos Firestore mediante `backendType: 'firestore'` y consulta segura en `apiKeys/{apiKey}/manifests/{channel}`.
- Guía concreta para un backend sin coste con web, Firestore y Google Drive.

### Cambios

- La publicación en el dashboard se alineó con subidas a Google Drive y manifiestos en Firestore; la configuración y documentación web recomendaron Firestore frente a `/api/updates`. Los tipos del paquete incorporaron su configuración para aplicaciones de producción.

### Corregido

- La publicación escribe el manifiesto completo en las rutas Firestore seguras y de compatibilidad. Las subidas a Google Drive conservan nombres correctos para ZIP y manifiestos generados.

## [1.4.5] - 2026-02-25

### Cambios

- Se actualizaron todas las dependencias a sus versiones más recientes.
- La verificación pasó 81 pruebas y cero avisos de lint.
- La compilación Android `assembleDebug` se comprobó correctamente.
- Se comprobaron las compilaciones web y Firebase Functions.
- Se confirmó la preparación para publicar.

### Mantenimiento

- Se actualizaron Capacitor 8.x, TypeScript 5.9.3, Vitest 4.0.18 y ESLint 9.39.2.
- Node mínimo: 24.13.0.

## [1.0.7] - 2025-08-15

### Corregido

- Se resolvieron fallos críticos de compilación Android: versión explícita 2.1.0 de Play App Update, resolución de `kotlinVersion` en Gradle y versiones explícitas de Google Play Services. Se añadió `variables.gradle` para organizar valores y evitar intervención manual de las aplicaciones consumidoras.

### Cambios

- El paquete pasó a 1.0.7 y `android/build.gradle` fijó las versiones de dependencias críticas para evitar problemas de resolución.

## [1.0.6] - 2025-08-15

### Corregido

- Se sustituyó la versión inexistente 18.2.0 de Play App Update por 2.1.0, se definió `kotlinVersion` en `buildscript.ext`, se añadió Kotlin stdlib y se reorganizó Gradle para que las variables tuvieran el alcance adecuado.

### Documentación

- Se ajustaron métodos, firmas y parámetros a TypeScript; eventos a los cuatro definidos (`downloadProgress`, `updateStateChanged`, `backgroundUpdateProgress`, `backgroundUpdateNotification`); se quitaron métodos inexistentes y se arreglaron enlaces.

### Configuración Android

- `kotlinVersion` 1.9.22, `playAppUpdateVersion` 2.1.0, `playReviewVersion` 2.0.1; las dependencias usan variables de versión adecuadas.

## [1.4.0] - 2026-01-19

### Añadido

- Implementación TypeScript completa con tipado estricto.
- Arquitectura modular del plugin.
- Sistema de gestión de errores.
- Marco de validación de seguridad.
- Gestión de paquetes.
- Gestor de descargas con reintentos.
- Gestión de versiones.
- Gestor de configuración.
- Sistema de registro con varios niveles.
- Gestión de caché.
- Soporte de actualizaciones en segundo plano.
- Sistema de inicialización del plugin.

### Cambios

- Se pasó de clases a una arquitectura funcional.
- Se mejoraron las interfaces y definiciones de tipos.
- Se reforzó la validación de entradas.
- Se aclararon los mensajes y códigos de error.

### Corregido

- Se eliminaron dependencias circulares.
- Se corrigieron errores de compilación TypeScript.
- Se excluyeron correctamente los archivos de pruebas en tsconfig.
- Se retiraron llamadas `console.log` en favor del Logger.

## Borrador de desarrollo 0.0.2 (no publicado)

### Añadido

- Documentación completa de las funciones.
- Utilidades de firma de paquetes y seguridad.
- Pipeline CI/CD con GitHub Actions.
- Implementación de ejemplo del servidor de actualizaciones.
- Modo estricto de TypeScript.
- Compatibilidad con la configuración plana de ESLint 9.

### Corregido

- Se corrigieron vulnerabilidades del proceso de actualización.
- Se corrigieron errores de compilación TypeScript.
- Se impidió el recorrido de rutas.

### Seguridad

- Se exigió HTTPS en las descargas de actualizaciones.
- Se añadió verificación de firma RSA.
- Se implementó la validación de sumas de comprobación.
- Se añadió fijación de certificados.

## Borrador de desarrollo 0.0.1 (no publicado)

### Añadido

- Primera versión del plugin Capacitor Native Update.
- Live/OTA: descarga y gestión de paquetes.
  - Estrategias inmediata, en segundo plano y manual.
  - Soporte de actualizaciones delta.
  - Reversión automática tras una actualización fallida.
  - Canales de producción, pruebas y desarrollo.
  - Cifrado de extremo a extremo y verificación de firma anunciados en esta versión inicial.
  - Sumas SHA-256/512 para comprobar la integridad.
- App Update: consulta de versiones en la tienda.
  - Flujos inmediato y flexible en Android.
  - Apertura directa de la ficha en la tienda.
  - Comparación de versiones y prioridad.
- App Review: solicitudes nativas de reseña.
  - Activadores configurables.
  - Límite de frecuencia para respetar las cuotas de plataforma.
- Seguridad: HTTPS predeterminado.
  - Fijación de certificados.
  - Verificación de firma mediante clave pública.
  - Validación y saneamiento de entradas.
  - Almacenamiento seguro con keystores de plataforma.
- Implementación iOS con Swift.
- Implementación Android con Kotlin.
- Implementación alternativa para web.
- Definiciones TypeScript completas.
- Aplicación de ejemplo de todas las funciones.
- Documentación de API, seguridad, migración y funciones.

### Seguridad

- Se exigió HTTPS por defecto en las actualizaciones.
- Se exigió suma de comprobación en todas las descargas de paquetes.
- Se impidió el recorrido de rutas.
- Se añadió almacenamiento seguro para configuración sensible.

### Problemas conocidos de aquella versión

- La configuración ESLint necesitaba adaptarse a v9.
- La fijación de certificados necesitaba configuración manual.
- Las actualizaciones delta necesitaban una implementación del servidor.
