---
slug: native-update-4-1-0
title: Native Update 4.1.0
description: "Notas de Native Update 4.1.0: ahora se puede subir un paquete firmado localmente con su firma; deploy encuentra el archivo .sig adyacente."
tags: [release]
date: 2026-09-05
mdx:
  format: md
---

Native Update 4.1.0 se publicó en npm el 5 de septiembre de 2026. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [4.1.0] - 2026-09-05

### Corrección

- **Ahora se puede subir un paquete firmado localmente (ISSUE-08).** Ya existía `builds.signature`; el modelo lo exponía y `/v1/updates/check` lo servía. Sin embargo, la validación de subida no aceptaba una firma y ninguna ruta de almacenamiento la tomaba de la solicitud. Por eso `native-update bundle sign` creaba un archivo `.sig` independiente que no llegaba al servidor. Todos los paquetes terminaban con `signature: null`, y una aplicación con `requireSignature: true` rechazaba la descarga **en el dispositivo**, igual que si no hubiera llegado ninguna actualización. `POST /apps/{app}/builds` ahora acepta una `signature` opcional tanto desde el panel como desde la API pública, la guarda y la sirve en la comprobación de actualizaciones.

### Añadido

- `native-update deploy --signature <file>` y la **detección automática del archivo `.sig` adyacente** que escribe `bundle sign`. El flujo documentado de firma local funciona de principio a fin sin añadir otra opción obligatoria.
- `bundle sign` registra `bundleSha256` en el archivo `.sig`, y `deploy` **rechaza** una firma cuya suma de comprobación no corresponda al paquete que se va a enviar. El servidor no puede detectar esa discrepancia porque no tiene la clave pública con la que verificarla. Sin esta protección, un `.sig` antiguo publicaría una versión que todos los dispositivos rechazarían.

### Notas

- Una firma aportada por el cliente **tiene prioridad sobre la firma del servidor** y nunca se sustituye sin avisar. Firmar un paquete del cliente con la clave del servidor produciría una versión que falla en los dispositivos mientras las comprobaciones del servidor parecen correctas.
- El servidor **no verifica** una firma aportada por el cliente: nunca conserva esa clave pública. La verificación ocurre en el dispositivo con la clave incluida en el binario, y rechaza la actualización si falla.
