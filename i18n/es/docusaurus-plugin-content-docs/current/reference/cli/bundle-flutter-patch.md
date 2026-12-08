---
sidebar_position: 6
title: bundle flutter-patch — crear una actualización de código Dart desde un APK
description: Extrae de un APK de Flutter el código Dart compilado y la huella del motor necesaria para distribuirlo a instalaciones Android independientes de Google Play.
keywords: [native-update flutter-patch, actualización OTA de Flutter, dart_aot, parche de libapp.so]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# `bundle flutter-patch`: crear una actualización de código desde un APK

**`native-update bundle flutter-patch <apk>` lee un APK de publicación de Flutter y crea un ZIP con el código Dart compilado (`lib/<abi>/libapp.so` para cada arquitectura del APK) y un archivo `.runtime-keys` que identifica el motor Flutter compatible.** Publica el ZIP con `--payload-type dart_aot`. Solo lo aceptan las aplicaciones que usan [`native_update` 1.1.0 o posterior con actualizaciones de código activas](../../frameworks/flutter.md). No se aplica a instalaciones procedentes de Google Play.

El comando trabaja con archivos locales y no realiza peticiones de red.

## Sintaxis

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| Opción | Valor predeterminado | Detalle |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | Archivo ZIP de salida; `<file>.runtime-keys` se escribe a su lado. |
| `--assets <dir>` | — | Incluye también los archivos de esta carpeta, que la aplicación lee con `NativeUpdate.file()`. |

## Ejemplo

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` encuentra `patch.zip.runtime-keys` automáticamente. Sin `--signature`, el servidor firma el parche con la clave almacenada para la aplicación. Si usa su propia clave, ejecuta antes [`bundle sign`](./bundle-sign.md).

## Huella del motor

`.runtime-keys` contiene el SHA-256 de `libflutter.so` dentro del APK. El dispositivo envía la huella del motor que está ejecutando y el servidor solo ofrece el parche cuando coincide. Cualquier otra instalación recibe `RUNTIME_MISMATCH` y conserva el código que tiene. Crea el parche con la misma versión de Flutter que utilizó el APK de sus usuarios. Después de actualizar Flutter, distribuye un APK nuevo antes de publicar un parche compilado con esa versión.
