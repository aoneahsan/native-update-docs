---
sidebar_position: 6
title: bundle verify — Verificar un bundle firmado
description: native-update bundle verify comprueba la firma RSA-SHA256 del ZIP con su clave pública y termina con código 1 si no coincide.
keywords: [native-update bundle verify, ota signature verification, capacitor bundle integrity, native-update ci safety net]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — Verificar un bundle firmado

**`native-update bundle verify <bundlePath> --key <public-key>` vuelve a verificar la firma RSA-SHA256 de un bundle como lo hace el SDK del dispositivo.** Úselo como comprobación de CI antes de subirlo. Si la firma es inválida, el dispositivo rechazará el bundle. El comando solo lee archivos locales; no se conecta a la red.

## Sintaxis

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias:
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

`<bundlePath>` es obligatorio y señala el ZIP. El archivo `.sig` se busca automáticamente junto a él, con el mismo nombre base. `-k, --key <path>` también es obligatorio: indica la clave **pública** PEM en formato SPKI generada por `keys generate`. `-h, --help` muestra la ayuda.

| Bundle | Firma esperada |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

Si falta el archivo de firma, el comando termina con código `1` y `No signature file found at <path>`. No hay opción para cambiar la búsqueda: cambie el nombre del archivo para que coincida.

## Ejemplo

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

Una firma válida muestra `Bundle signature is VALID` y termina con código `0`; una inválida muestra `Bundle signature is INVALID` y termina con `1`.

### Comprobación en CI

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/private.pem
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1

# Después: subir el bundle
```

Esto detecta una pareja de claves privada y pública distinta, un ZIP modificado entre la firma y la carga, o un `.sig` ausente o asociado a otro bundle.

## Errores comunes

| Error | Motivo | Solución |
|---|---|---|
| `No signature file found at <path>` | Falta el `.sig` junto al ZIP. | Ejecute `bundle sign` o cambie el nombre para que coincida. |
| `Failed to verify bundle: ENOENT` | La ruta del ZIP es incorrecta. | Use la ruta exacta indicada por `bundle create` o `bundle sign`. |
| Error PEM `no start line` | `--key` no apunta a una clave pública PEM. | Indique el `public-*.pem` correspondiente. |
| `Failed to verify bundle: <other>` | Fallo de archivos u OpenSSL. | Lea el mensaje y revise rutas y permisos. |
| `Bundle signature is INVALID` | La firma no corresponde a los bytes del ZIP bajo esa clave. | Firme de nuevo con la clave privada correcta o investigue si el ZIP cambió. |

## Cómo verifica

El comando lee los bytes sin procesar de `<bundlePath>`, analiza el JSON del `.sig` y extrae `signature` en base64. Lee la clave pública PEM, aplica `crypto.createVerify('RSA-SHA256')` a los bytes del ZIP y llama a `.verify(publicKey, signature, 'base64')`. Devuelve `0` si coincide y `1` si no.

El SDK del dispositivo hace la misma comprobación con la clave pública incluida en la aplicación. Un resultado local válido confirma el bundle bajo la clave indicada; compruebe que esa **misma clave** se publicó en el binario.

## Límites

- Las claves pública y privada deben formar pareja. Compruebe los nombres `private-X.pem` y `public-X.pem`.
- El comando carga todo el ZIP en memoria, sin verificación parcial o por flujo. Para un bundle de más de 100 MB, tenga en cuenta la memoria de la máquina de compilación.
- La firma cubre el ZIP completo; no admite firmas separadas por fragmentos. Si necesita esa función para bundles grandes, comunique el caso al equipo.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
