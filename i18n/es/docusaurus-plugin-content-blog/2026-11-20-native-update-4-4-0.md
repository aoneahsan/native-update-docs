---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Notas de Native Update 4.4.0: parches de código Dart para aplicaciones Flutter desde la CLI, ofrecidos solo al motor para el que se compilaron."
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0 se publicó en npm el 20 de noviembre de 2026. Sus versiones de corrección, hasta la 4.4.7, están más abajo. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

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
