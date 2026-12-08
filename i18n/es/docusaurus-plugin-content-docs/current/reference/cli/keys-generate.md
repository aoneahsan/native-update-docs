---
sidebar_position: 3
title: keys generate — Generar claves de firma
description: native-update keys generate crea un par RSA-2048 o RSA-4096 para firmar bundles OTA; la clave privada se protege y la pública se incluye en la aplicación.
keywords: [native-update keys generate, ota bundle signing keys, rsa 4096 capacitor, native-update private key]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — Generar claves de firma

**`native-update keys generate` escribe un par nuevo de claves RSA para firmar bundles OTA.** Su proceso de compilación usa la clave privada con [`bundle sign`](./bundle-sign.md). La aplicación incluye la pública y verifica con ella cada bundle descargado antes de aplicarlo. Genere el par al configurar el proyecto o cuando tenga que rotarlo.

## Sintaxis y opciones

```bash
npx native-update keys generate [options]
```

| Opción | Predeterminado | Función |
|---|---|---|
| `-o, --output <dir>` | `./keys` | Directorio de salida, creado si falta. |
| `-t, --type <type>` | `rsa` | Algoritmo; solo acepta `rsa`. |
| `-s, --size <size>` | `2048` | Tamaño RSA: `2048` o `4096`. |
| `-h, --help` | — | Muestra la ayuda. |

## Archivos generados

Ambos nombres llevan una marca Unix en milisegundos para evitar sobrescribir pares anteriores.

| Archivo | Formato | Permisos | Uso |
|---|---|---|---|
| `private-<timestamp>.pem` | PKCS#8 PEM | `chmod 600` | **Secreto.** Firma bundles con `bundle sign --key`; nunca se incluye en el repositorio. |
| `public-<timestamp>.pem` | SPKI PEM | Predeterminados | Se incluye en `native-update.config.js` y en el binario de la aplicación. |

El CLI aplica `chmod 0o600` a la clave privada. En Windows, esa llamada no protege el archivo: use ACL de NTFS o un gestor de secretos.

## Tamaño de la clave

| Elección | Uso | Consecuencia |
|---|---|---|
| `rsa --size 4096` | Recomendación para producción. | Firma de unos 512 bytes; firma más lenta que RSA-2048. |
| `rsa --size 2048` | Valor predeterminado del CLI, apto para la mayoría de aplicaciones. | Algo más rápido; menor margen frente a futuros avances criptográficos. |

Si no tiene un motivo para usar 2048, elija 4096. Su firma añade unos 256 bytes respecto a RSA-2048, poco frente a un bundle de varios megabytes.

## Ejemplos

```bash
# Par RSA de 2048 bits en ./keys
npx native-update keys generate

# Par RSA de 4096 bits
npx native-update keys generate --type rsa --size 4096

# Directorio fuera del repositorio
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

La generación de 4096 bits puede tardar unos segundos. El CLI imprime las rutas y los pasos de seguridad. Mantenga la clave privada fuera del repositorio y pase su ruta a `bundle sign --key`.

## Instalar la clave pública

Incluya el contenido de `public-<timestamp>.pem` en la configuración de la aplicación:

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… paste the contents of public-<timestamp>.pem here …
-----END PUBLIC KEY-----`,
};
```

Si generó las claves dentro de `./keys`, ignore el archivo privado:

```bash
echo "keys/private-*.pem" >> .gitignore
```

En producción, guarde la clave privada en un gestor de secretos, una variable exclusiva de CI o un archivo cifrado que solo se descifre antes de firmar. No la incluya en el binario.

## Errores comunes

| Error | Motivo | Solución |
|---|---|---|
| `RSA key size must be 2048 or 4096` | Tamaño no admitido, por ejemplo, 1024. | Use 2048 o 4096; RSA-1024 está por debajo de los niveles actuales de seguridad. |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | Se indicó `--type ec` u otro algoritmo. | Use `--type rsa`. |
| `Failed to generate keys: EACCES` | No puede escribir en el directorio. | Elija un directorio con permiso o corrija sus permisos. |

El comando termina con `1` ante esos errores y con `0` si concluye correctamente.

## Rotación

No rote las claves por calendario sin un plan. Los dispositivos tienen la clave pública actual dentro del binario; una nueva clave privada invalidaría los bundles que reciben. Rote si se filtró la clave privada, tratándolo como un incidente: genere otro par y publique un nuevo binario con la nueva clave pública. Las instalaciones antiguas no podrán recibir bundles firmados con la clave nueva hasta actualizar desde la tienda.

También puede necesitar una rotación por cambio de algoritmo. Aplique la misma secuencia: nuevo binario primero. Aceptar varias claves públicas sería otra estrategia, pero no presuponga que su versión del SDK lo permite; comunique esa necesidad al equipo.

## Lo que no hace el comando

No sube la clave pública a ningún servicio; debe instalarla en `native-update.config.js`. No comprueba el par tras generarlo; puede ejecutar `bundle sign` y `bundle verify` con un bundle pequeño. Tampoco cifra la clave privada con contraseña: el PKCS#8 se guarda sin esa protección y debe protegerse en el sistema de archivos.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
