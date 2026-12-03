---
sidebar_position: 4
title: bundle create — Crear un bundle OTA
description: native-update bundle create empaqueta una compilación web en un ZIP versionado y genera metadatos JSON con checksum SHA-256.
keywords: [native-update bundle create, ota bundle zip, capacitor live update package, native-update sha256, ota bundle metadata]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — Empaquetar una compilación web

**`native-update bundle create <webDir>` comprime una compilación web, como `./dist` o `./www`, en un ZIP versionado y crea un JSON contiguo con su checksum SHA-256.** Es el primer paso de cada versión: compilar, empaquetar, firmar y subir. El comando trabaja solo con archivos locales; la carga se hace después mediante el panel o el proceso de su backend.

## Sintaxis

```bash
npx native-update bundle create <webDir> [options]

# Alias:
npx native-update bundle create-bundle <webDir> [options]
```

`<webDir>` es obligatorio. Debe existir, ser un directorio y contener `index.html` en su raíz. El comando rechaza una raíz de proyecto, para evitar incluir código fuente o secretos.

| Opción | Predeterminado | Función |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | Directorio de salida para ZIP y JSON, creado si falta. |
| `-v, --version <version>` | `version` del `package.json` más cercano; si no existe, la fecha `YYYY.MM.DD` | Versión del bundle; prefiera SemVer. |
| `-c, --channel <channel>` | `production` | Canal, por ejemplo, `production`, `staging`, `beta` o `canary`. |
| `-m, --metadata <json>` | `{}` | JSON de metadatos adicionales, combinado con los campos del bundle. |
| `-h, --help` | — | Muestra la ayuda. |

## Ejemplos

```bash
# Compilación predeterminada
npx native-update bundle create ./www

# Versión y canal explícitos
npx native-update bundle create ./dist --version 1.2.0 --channel staging

# Notas de versión adicionales
npx native-update bundle create ./www --metadata '{"releaseNotes":"Bug fixes","sha":"abc123"}'

# Versión tomada de package.json
yarn build
npx native-update bundle create ./dist --channel production
```

La salida predeterminada escribe `./update-bundles/bundle-<version>-<epoch>.zip` y el JSON del mismo nombre base. Puede añadir claves propias con `--metadata`, pero el CLI sobrescribe las reservadas: `version`, `channel`, `created`, `platform`, `checksum`, `size` y `filename`.

Si omite `--version`, el CLI lee `package.json`; si no encuentra una versión, usa una fecha como `2026.05.11`.

## Contenido del bundle

El ZIP contiene todos los archivos de `<webDir>` desde la raíz del archivo; así, `<webDir>/index.html` queda como `index.html`. El empaquetado usa el nivel máximo de compresión. El JSON adyacente tiene esta forma, además de sus claves `--metadata`:

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` es el SHA-256 hexadecimal del ZIP. El SDK lo usa durante la descarga para detectar cambios y reconocer un bundle que ya está en disco.

## Comprobación de seguridad

El comando se niega a empaquetar un directorio que tenga en su raíz `node_modules`, `.git`, `.env`, `.env.local` o `.env.production`. Esos archivos podrían exponer código o secretos. Si aparece el error, probablemente indicó la raíz del proyecto: pase la salida real de la compilación, como `./dist` o `./www`. La restricción no es configurable.

## Errores comunes

| Error | Motivo | Solución |
|---|---|---|
| `<webDir> is not a directory` | No existe o es un archivo. | Indique la salida de la compilación. |
| `No index.html found in <webDir>` | Falta `index.html` en la raíz. | Revise la configuración del empaquetador web. |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | Se indicó una raíz de proyecto. | Use `./dist` o `./www`, nunca `.`. |
| `Invalid JSON in --metadata` | El argumento no es JSON válido. | Use comillas dobles para claves y valores y escape las comillas necesarias en el shell. |
| `Failed to create bundle: EACCES` | Permisos insuficientes. | Corrija los permisos o indique una salida escribible. |

Ante estos errores termina con `1`; si crea el bundle correctamente, con `0`. La salida muestra la ruta, tamaño, checksum y archivo de metadatos, y propone firmarlo con `bundle sign` antes de subirlo.

## Notas de operación

- El CLI calcula SHA-256 por flujo con `crypto.createHash`; no necesita cargar un ZIP de más de 100 MB completo en memoria.
- El ID sigue `bundle-<version>-<epoch_ms>`. La marca de milisegundos permite crear la misma versión más de una vez.
- Dos ejecuciones sobre el mismo árbol pueden producir checksums diferentes por la marca `created` y el orden de `archiver`. Trate cada bundle como inmutable desde su creación.
- El CLI no comprueba si ya publicó esa versión. Su backend debe rechazar duplicados de `version` y `channel`; el servicio alojado lo hace.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
