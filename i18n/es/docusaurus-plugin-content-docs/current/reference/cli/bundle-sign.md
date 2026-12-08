---
sidebar_position: 5
title: bundle sign — Firmar un bundle OTA
description: native-update bundle sign firma el ZIP con RSA-SHA256 y crea un archivo JSON .sig local. El CLI sube la firma con el bundle; el dispositivo verifica los metadatos de actualización.
keywords: [native-update bundle sign, rsa sha256 ota signing, capacitor bundle signature, native-update sig sidecar]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# `bundle sign` — Firmar un bundle con su clave privada

**`native-update bundle sign <bundlePath> --key <private-key>` firma los bytes del ZIP con RSA-SHA256 y escribe el resultado en un archivo JSON `.sig` contiguo.** Es el segundo paso de una versión, después de `bundle create`. Si la aplicación exige verificación, el SDK comprueba la firma que llega en los metadatos de actualización con la clave pública que ella proporciona. El comando solo usa archivos locales y no se conecta a la red.

## Sintaxis

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias:
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

`<bundlePath>` es la ruta obligatoria del ZIP creado con `bundle create`.

| Opción | Obligatoria | Predeterminado | Función |
|---|---|---|---|
| `-k, --key <path>` | Sí | Ninguno | Clave **privada** PEM en formato PKCS#8, como la generada con `keys generate`. |
| `-o, --output <path>` | No | Nombre del bundle terminado en `.signed.zip` | Ruta del ZIP firmado; el `.sig` queda junto a él. |
| `-h, --help` | No | — | Muestra la ayuda. |

## Ejemplos

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

Crea `bundle-1.2.0-1715450096000.signed.zip`, una copia idéntica del ZIP de entrada, y `bundle-1.2.0-1715450096000.signed.sig` con la firma.

```bash
# Nombre y directorio alternativos
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

En este caso se escriben `./releases/bundle-v1.2.0.zip` y `./releases/bundle-v1.2.0.sig`.

```bash
# Firma en CI, tras obtener la clave privada desde un almacenamiento seguro
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## Archivo de firma

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

`signature` codifica en base64 una firma RSA-SHA256 de los **bytes sin procesar del ZIP**. El checksum permite al CLI detectar una firma obsoleta antes de subir el ZIP. El dispositivo obtiene la firma de los metadatos de la comprobación de actualización y verifica el ZIP con la clave pública configurada por la aplicación; no lee el archivo `.sig`.

## Errores comunes

| Error | Motivo | Solución |
|---|---|---|
| `ENOENT` para `<bundlePath>` | No existe el ZIP. | Ejecute primero `bundle create` y use su ruta de salida exacta. |
| `ENOENT` para `<keyPath>` | No existe la clave indicada. | Genérela con `keys generate` o corrija la ruta. |
| Error PEM `no start line` | El archivo no es una clave privada PKCS#8 PEM. | Use la clave privada producida por `keys generate`. |
| Error ASN.1 `nested asn1 error` | La clave está truncada o dañada. | Restáurela desde su almacenamiento seguro. |
| Otro error de `Failed to sign bundle` | Permisos, disco lleno u otro fallo del sistema. | Atienda el mensaje concreto. |

Ante estos errores termina con `1`; si firma correctamente, con `0`. El mensaje de éxito indica las rutas absolutas del ZIP y `.sig`. El comando `deploy` lee la firma del archivo contiguo.

## Incluya la firma en los metadatos del bundle

Mantenga `.sig` junto al ZIP firmado al ejecutar `native-update deploy`, o pase su ruta con `--signature`. El CLI sube el **valor de la firma** y el servicio alojado lo guarda en el registro del build y lo devuelve en los metadatos de actualización. Un backend propio debe devolver la firma del mismo modo; no necesita servir un `.sig` independiente. Si se exige verificación y faltan metadatos válidos, el SDK rechaza el bundle.

Después de firmar, ejecute [`bundle verify`](./bundle-verify.md) con la clave **pública** correspondiente:

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
```

## Límites

En v5.x solo se admite `RSA-SHA256` con claves RSA de 2048 o 4096 bits. El CLI, backend y verificadores de web, Android e iOS rechazan claves EC. El ZIP firmado conserva exactamente los bytes de entrada: la firma es el único artefacto nuevo. Firmar dos veces los mismos bytes con la misma clave produce la misma firma RSA-SHA256.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
